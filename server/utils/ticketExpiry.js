const Token = require('../models/Token');
const Department = require('../models/Department');
const AuditLog = require('../models/AuditLog');
const { enrichDepartmentTelemetry } = require('../routes/departmentRoutes');
const {
  ONLINE_TICKET_EXPIRY_MINUTES,
  computeOnlineTicketExpiry,
  getKathmanduDayKey,
  resolveBookedSchedule
} = require('./queueHelpers');

const EXPIRY_SWEEP_INTERVAL_MS = 60 * 1000;

function getAutoCrowdLevel(waiting) {
  if (waiting <= 2) return 'low';
  if (waiting <= 5) return 'moderate';
  if (waiting <= 9) return 'high';
  return 'veryhigh';
}

/**
 * Expire all ONLINE tickets that are still WAITING, not checked in,
 * and past their expiration window from the booked time (bookedAt).
 */
async function expireStaleOnlineTokens(io = null) {
  const now = new Date();
  const cutoff = new Date(now.getTime() - ONLINE_TICKET_EXPIRY_MINUTES * 60 * 1000);

  const candidates = await Token.find({
    source: 'ONLINE',
    status: 'WAITING',
    checkedIn: { $ne: true },
    $or: [
      { expiresAt: { $lte: now } },
      { expiresAt: null, bookedAt: { $lte: cutoff } },
      { expiresAt: { $exists: false }, bookedAt: { $lte: cutoff } },
      { expiresAt: null, bookedAt: null, suggestedArrivalAt: { $lte: cutoff } },
      { expiresAt: { $exists: false }, bookedAt: { $exists: false }, suggestedArrivalAt: { $lte: cutoff } },
      { expiresAt: null, bookedAt: null, suggestedArrivalAt: null, issuedAt: { $lte: cutoff } },
      { expiresAt: { $exists: false }, bookedAt: { $exists: false }, suggestedArrivalAt: { $exists: false }, issuedAt: { $lte: cutoff } }
    ]
  }).select('_id bookedAt preferredTimeSlot issuedAt expiresAt');

  if (!candidates.length) return [];

  const expiredTokens = [];
  const affectedDepartments = new Set();

  for (const candidate of candidates) {
    // Repair legacy tickets that had expiresAt calculated from issuedAt instead of bookedAt
    if (!candidate.bookedAt && candidate.issuedAt) {
      const resolved = resolveBookedSchedule(candidate.preferredTimeSlot, candidate.issuedAt);
      const repairedBookedAt = new Date(resolved.bookedAtMs);
      const repairedExpiresAt = computeOnlineTicketExpiry(repairedBookedAt);
      if (repairedExpiresAt.getTime() > now.getTime()) {
        await Token.updateOne(
          { _id: candidate._id, status: 'WAITING', checkedIn: { $ne: true } },
          {
            $set: {
              bookedAt: repairedBookedAt,
              bookedDayKey: getKathmanduDayKey(repairedBookedAt),
              expiresAt: repairedExpiresAt
            }
          }
        );
        continue;
      }
    }

    // Atomic update guards against concurrent check-in/cancel/call-next
    const updated = await Token.findOneAndUpdate(
      {
        _id: candidate._id,
        source: 'ONLINE',
        status: 'WAITING',
        checkedIn: { $ne: true }
      },
      {
        $set: {
          status: 'EXPIRED',
          expiredAt: now,
          completedAt: now
        }
      },
      { new: true }
    );

    if (!updated) continue;

    expiredTokens.push(updated);
    affectedDepartments.add(updated.departmentCode);

    const hoursLabel =
      ONLINE_TICKET_EXPIRY_MINUTES % 60 === 0
        ? `${ONLINE_TICKET_EXPIRY_MINUTES / 60}h`
        : `${ONLINE_TICKET_EXPIRY_MINUTES}m`;

    const log = await AuditLog.create({
      departmentCode: updated.departmentCode,
      counterNumber: updated.departmentCode === 'nid' ? 4 : 1,
      officerName: 'System Auto-Expiry',
      action: 'EXPIRE_TOKEN',
      tokenString: updated.tokenString,
      details: `[Expired] Online ticket ${updated.tokenString} expired ${hoursLabel} after booked time without check-in`,
      detailsNe: `[म्याद समाप्त] अनलाइन टोकन ${updated.tokenStringNe} उपस्थिति बिना बुक समयको ${hoursLabel} पछि म्याद समाप्त भयो`
    });

    if (io) {
      io.to('admin_global').emit('audit:new', log);
    }
  }

  for (const departmentCode of affectedDepartments) {
    const dept = await Department.findOne({ code: departmentCode });
    if (!dept) continue;

    const formatted = await enrichDepartmentTelemetry(dept);
    if (!dept.isCrowdManualOverride) {
      dept.crowdLevel = getAutoCrowdLevel(formatted.waiting);
      await dept.save();
      formatted.crowdLevel = dept.crowdLevel;
    }

    if (io) {
      io.to(dept.code).to('admin_global').emit('queue:telemetry_updated', formatted);
      io.to('admin_global').emit('queue:updated', { departmentCode: dept.code });
    }
  }

  return expiredTokens;
}

function startTicketExpiryScheduler(io = null) {
  const runSweep = async () => {
    try {
      const expired = await expireStaleOnlineTokens(io);
      if (expired.length > 0) {
        console.log(`[TicketExpiry] Auto-expired ${expired.length} online ticket(s).`);
      }
    } catch (err) {
      console.error('[TicketExpiry] Sweep error:', err.message);
    }
  };

  runSweep();
  const timer = setInterval(runSweep, EXPIRY_SWEEP_INTERVAL_MS);
  if (typeof timer.unref === 'function') timer.unref();
  return timer;
}

module.exports = {
  expireStaleOnlineTokens,
  startTicketExpiryScheduler
};
