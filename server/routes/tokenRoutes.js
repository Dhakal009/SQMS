const express = require('express');
const jwt = require('jsonwebtoken');
const Department = require('../models/Department');
const Token = require('../models/Token');
const Requirement = require('../models/Requirement');
const AuditLog = require('../models/AuditLog');
const { protect, requireDepartmentAccess, JWT_SECRET } = require('../middleware/auth');
const { enrichDepartmentTelemetry, formatTokenStr, toNeDigits } = require('./departmentRoutes');
const {
  computeOnlineTicketExpiry,
  getKathmanduDayKey,
  normalizeNepalPhone,
  generateBookingCode,
  computeTokenEta,
  countPeopleAhead,
  sanitizePublicToken
} = require('../utils/queueHelpers');
const { expireStaleOnlineTokens } = require('../utils/ticketExpiry');

const router = express.Router();

const getDeptFromReq = (req) =>
  req.body?.departmentCode || req.body?.department || req.user?.department || 'citizenship';

// Helper to auto-calculate crowd level from waiting count
function getAutoCrowdLevel(waiting) {
  if (waiting <= 2) return 'low';
  if (waiting <= 5) return 'moderate';
  if (waiting <= 9) return 'high';
  return 'veryhigh';
}

// Optional JWT extractor for dual citizen/officer routes (check-in & cancel)
function getOptionalOfficer(req) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return null;
  try {
    return jwt.verify(authHeader.slice(7), JWT_SECRET);
  } catch {
    return null;
  }
}

function verifyCitizenOrOfficer(req, tokenDoc) {
  const officer = getOptionalOfficer(req);
  if (officer) return { isOfficer: true, officer };

  const code = String(req.body?.bookingCode || '').trim().toUpperCase();
  const phone = normalizeNepalPhone(req.body?.citizenPhone || req.body?.phone);
  if (code && tokenDoc.bookingCode && code === tokenDoc.bookingCode.toUpperCase()) {
    return { isOfficer: false, officer: null };
  }
  if (phone && tokenDoc.citizenPhone && phone === tokenDoc.citizenPhone) {
    return { isOfficer: false, officer: null };
  }
  return null;
}

// POST /api/tokens/book-online - Citizen books a same-day online ticket with live wait & arrival time
router.post('/book-online', async (req, res) => {
  try {
    const departmentCode = req.body.departmentCode || req.body.department || 'citizenship';
    const category = req.body.category || (departmentCode === 'nid' ? 'nid' : 'bydescent');
    const citizenName = String(req.body.citizenName || '').trim();
    const citizenPhone = normalizeNepalPhone(req.body.citizenPhone || req.body.phone);
    const preferredTimeSlot = String(req.body.preferredTimeSlot || '').trim().slice(0, 40);
    const preferredPayment = String(req.body.paymentChoice || 'COUNTER').toUpperCase();

    if (!citizenName || citizenName.length < 2) {
      return res.status(400).json({ error: 'Please enter your full name (at least 2 characters).' });
    }
    if (!citizenPhone) {
      return res.status(400).json({ error: 'Please enter a valid 10-digit Nepal mobile number (e.g. 98XXXXXXXX).' });
    }

    const [deptCheck, reqDoc] = await Promise.all([
      Department.findOne({ code: departmentCode }),
      Requirement.findOne({ categoryKey: category })
    ]);

    if (!deptCheck) return res.status(404).json({ error: 'Department not found' });
    if (deptCheck.onlineBookingEnabled === false) {
      return res.status(403).json({
        error: 'Online ticket booking is currently paused for this division. Walk-in counter tokens are still available.'
      });
    }
    if (reqDoc?.isInformationalOnly) {
      return res.status(400).json({
        error: 'Honorary citizenship is a staff-managed government process and is not available for routine online queue booking.'
      });
    }
    if (departmentCode === 'nid' && category === 'nid') {
      return res.status(400).json({
        error: 'First-Time NID Enrollment requires completing the official DONIDCR Pre-Enrollment form (https://enrollment.donidcr.gov.np/PreEnrollment/), which already includes selecting your office booking date and time.'
      });
    }

    await expireStaleOnlineTokens(req.app.get('io'));

    const dayKey = getKathmanduDayKey();

    // Enforce 1 active ticket per phone per day
    const existingActive = await Token.findOne({
      dayKey,
      citizenPhone,
      status: { $in: ['WAITING', 'SERVING', 'RECALLED'] }
    }).sort({ createdAt: -1 });

    if (existingActive) {
      const existingDept = existingActive.departmentCode === departmentCode
        ? deptCheck
        : await Department.findOne({ code: existingActive.departmentCode });
      const ahead = existingActive.status === 'WAITING'
        ? await countPeopleAhead(existingActive.departmentCode, existingActive.tokenNumber, dayKey)
        : 0;
      const eta = computeTokenEta(existingActive, existingDept || deptCheck, ahead);
      return res.status(409).json({
        error: `You already have an active ticket (${existingActive.tokenString}) today. Please track or cancel it before booking another.`,
        existingToken: sanitizePublicToken(existingActive, eta)
      });
    }

    // Enforce Daily Online Quota Cap
    const quota = deptCheck.dailyOnlineQuota ?? 50;
    if (quota > 0) {
      const onlineToday = await Token.countDocuments({
        departmentCode,
        dayKey,
        source: 'ONLINE',
        status: { $nin: ['CANCELLED', 'EXPIRED'] }
      });
      if (onlineToday >= quota) {
        return res.status(409).json({
          error: `Today's online booking quota (${quota} tickets) is full for this division. Please visit the office for a walk-in token.`
        });
      }
    }

    // Atomically allocate next FIFO token number
    const dept = await Department.findOneAndUpdate(
      { code: departmentCode },
      { $inc: { latestIssuedToken: 1 } },
      { new: true }
    );

    const tokenNumber = dept.latestIssuedToken;
    const tokenString = formatTokenStr(dept.tokenPrefix, tokenNumber);
    const tokenStringNe = `${dept.tokenPrefixNe}-${toNeDigits(String(tokenNumber).padStart(3, '0'))}`;
    const bookingCode = generateBookingCode();

    const issuedAt = new Date();
    const peopleAhead = await countPeopleAhead(departmentCode, tokenNumber, dayKey);
    const eta = computeTokenEta(
      { status: 'WAITING', departmentCode, preferredTimeSlot },
      dept,
      peopleAhead,
      issuedAt
    );

    // Determine fee & payment status (respecting PDF fee separation)
    const feeNpr = Number(reqDoc?.feeNpr || 0);
    const feeType = reqDoc?.feeType || (feeNpr === 0 ? 'FREE' : 'SERVICE_FEE');
    const isPayable = feeNpr > 0 && feeType !== 'FREE' && feeType !== 'VERIFY';
    const paymentStatus = isPayable ? 'UNPAID' : 'FREE';
    const paymentMethod = isPayable ? (preferredPayment === 'ONLINE' ? 'NONE' : 'COUNTER') : 'NONE';

    const bookedAt = eta.bookedAt ? new Date(eta.bookedAt) : issuedAt;
    const bookedDayKey = eta.bookedDayKey || getKathmanduDayKey(bookedAt);
    // Ticket expiration is based on the booked time, not the booking submission time
    const expiresAt = computeOnlineTicketExpiry(bookedAt);

    const tokenDoc = await Token.create({
      departmentCode,
      tokenNumber,
      tokenString,
      tokenStringNe,
      category,
      status: 'WAITING',
      source: 'ONLINE',
      dayKey,
      bookedDayKey,
      bookedAt,
      bookingCode,
      preferredTimeSlot,
      citizenName,
      citizenPhone,
      checkedIn: false,
      issuedAt,
      expiresAt,
      estimatedWaitMinutesAtBooking: eta.estimatedWaitMinutes,
      suggestedArrivalAt: eta.suggestedArrivalAt ? new Date(eta.suggestedArrivalAt) : undefined,
      paymentStatus,
      payableAmountNpr: isPayable ? feeNpr : 0,
      paymentMethod
    });

    const formatted = await enrichDepartmentTelemetry(dept);
    if (!dept.isCrowdManualOverride) {
      dept.crowdLevel = getAutoCrowdLevel(formatted.waiting);
      await dept.save();
      formatted.crowdLevel = dept.crowdLevel;
    }

    const log = await AuditLog.create({
      departmentCode,
      counterNumber: dept.code === 'nid' ? 4 : 1,
      officerName: 'Online Portal',
      action: 'BOOK_ONLINE',
      tokenString,
      details: `[${dept.code === 'nid' ? 'National ID' : 'Citizenship'}] Online booking ${tokenString} (${bookingCode}) by ${citizenName}`,
      detailsNe: `[${dept.code === 'nid' ? 'राष्ट्रिय परिचयपत्र' : 'नागरिकता'}] अनलाइन टोकन बुक गरियो ${tokenStringNe} (${citizenName})`
    });

    const io = req.app.get('io');
    if (io) {
      io.to(dept.code).to('admin_global').emit('queue:telemetry_updated', formatted);
      io.to('admin_global').emit('queue:updated', { departmentCode: dept.code });
      io.to('admin_global').emit('audit:new', log);
    }

    res.status(201).json({
      token: sanitizePublicToken(tokenDoc, eta),
      queue: formatted
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/tokens/lookup?query=... - Lookup citizen's ticket & recalculate live wait/arrival time
router.get('/lookup', async (req, res) => {
  try {
    const rawQuery = String(req.query.query || '').trim();
    if (!rawQuery) return res.status(400).json({ error: 'Enter a booking code, token number, or mobile number.' });

    await expireStaleOnlineTokens(req.app.get('io'));

    const dayKey = getKathmanduDayKey();
    const upper = rawQuery.toUpperCase();
    const phone = normalizeNepalPhone(rawQuery);

    const orClauses = [{ bookingCode: upper }, { tokenString: upper }];
    if (phone) orClauses.push({ citizenPhone: phone });

    const tokenDoc = await Token.findOne({
      $and: [
        { $or: [{ dayKey }, { bookedDayKey: dayKey }] },
        { $or: orClauses }
      ]
    }).sort({ createdAt: -1 });
    if (!tokenDoc) {
      return res.status(404).json({ error: 'No ticket found for today matching that code, token, or mobile number.' });
    }

    const dept = await Department.findOne({ code: tokenDoc.departmentCode });
    const ahead = tokenDoc.status === 'WAITING'
      ? await countPeopleAhead(tokenDoc.departmentCode, tokenDoc.tokenNumber, tokenDoc.dayKey)
      : 0;
    const eta = computeTokenEta(tokenDoc, dept, ahead);

    // Backfill bookedAt and recalculate expiresAt for legacy online tickets booked before bookedAt existed
    if (tokenDoc.source === 'ONLINE' && tokenDoc.status === 'WAITING' && !tokenDoc.bookedAt && eta.bookedAt) {
      tokenDoc.bookedAt = new Date(eta.bookedAt);
      tokenDoc.bookedDayKey = eta.bookedDayKey || getKathmanduDayKey(tokenDoc.bookedAt);
      tokenDoc.expiresAt = computeOnlineTicketExpiry(tokenDoc.bookedAt);
      await tokenDoc.save();
    }

    res.json({
      token: sanitizePublicToken(tokenDoc, eta),
      queue: dept ? await enrichDepartmentTelemetry(dept) : null
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/tokens/:id/check-in - Citizen ("I've Arrived") or Officer marks online ticket arrived
router.post('/:id/check-in', async (req, res) => {
  try {
    await expireStaleOnlineTokens(req.app.get('io'));

    const tokenDoc = await Token.findById(req.params.id);
    if (!tokenDoc) return res.status(404).json({ error: 'Ticket not found' });

    const auth = verifyCitizenOrOfficer(req, tokenDoc);
    if (!auth) return res.status(403).json({ error: 'Verification required (booking code, phone, or officer login).' });

    if (['CANCELLED', 'COMPLETED', 'EXPIRED'].includes(tokenDoc.status)) {
      return res.status(400).json({ error: `Cannot check in a ${tokenDoc.status.toLowerCase()} ticket.` });
    }

    tokenDoc.checkedIn = true;
    tokenDoc.checkedInAt = tokenDoc.checkedInAt || new Date();
    await tokenDoc.save();

    const dept = await Department.findOne({ code: tokenDoc.departmentCode });
    const ahead = tokenDoc.status === 'WAITING'
      ? await countPeopleAhead(tokenDoc.departmentCode, tokenDoc.tokenNumber, tokenDoc.dayKey)
      : 0;
    const eta = computeTokenEta(tokenDoc, dept, ahead);

    // Backfill bookedAt and recalculate expiresAt for legacy online tickets booked before bookedAt existed
    if (tokenDoc.source === 'ONLINE' && tokenDoc.status === 'WAITING' && !tokenDoc.bookedAt && eta.bookedAt) {
      tokenDoc.bookedAt = new Date(eta.bookedAt);
      tokenDoc.bookedDayKey = eta.bookedDayKey || getKathmanduDayKey(tokenDoc.bookedAt);
      tokenDoc.expiresAt = computeOnlineTicketExpiry(tokenDoc.bookedAt);
      await tokenDoc.save();
    }

    const log = await AuditLog.create({
      departmentCode: tokenDoc.departmentCode,
      counterNumber: auth.officer?.desk || (tokenDoc.departmentCode === 'nid' ? 4 : 1),
      performedBy: auth.officer?.id,
      officerName: auth.isOfficer ? (auth.officer?.name?.en || auth.officer?.username || 'Officer') : 'Citizen Self Check-In',
      action: 'CHECK_IN',
      tokenString: tokenDoc.tokenString,
      details: `[Check-In] ${tokenDoc.tokenString} (${tokenDoc.citizenName || 'Citizen'}) marked as arrived at office`,
      detailsNe: `[उपस्थिति] ${tokenDoc.tokenStringNe} कार्यालयमा आइपुगेको चिन्हित`
    });

    const io = req.app.get('io');
    if (io) {
      io.to('admin_global').emit('queue:updated', { departmentCode: tokenDoc.departmentCode });
      io.to('admin_global').emit('audit:new', log);
    }

    res.json({ token: sanitizePublicToken(tokenDoc, eta) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/tokens/:id/cancel - Citizen self-cancel or Officer cancel for WAITING token
router.post('/:id/cancel', async (req, res) => {
  try {
    await expireStaleOnlineTokens(req.app.get('io'));

    const tokenDoc = await Token.findById(req.params.id);
    if (!tokenDoc) return res.status(404).json({ error: 'Ticket not found' });

    const auth = verifyCitizenOrOfficer(req, tokenDoc);
    if (!auth) return res.status(403).json({ error: 'Verification required (booking code, phone, or officer login).' });

    if (tokenDoc.status !== 'WAITING') {
      return res.status(400).json({ error: `Only WAITING tickets can be cancelled (current status: ${tokenDoc.status}).` });
    }

    tokenDoc.status = 'CANCELLED';
    tokenDoc.completedAt = new Date();
    await tokenDoc.save();

    const dept = await Department.findOne({ code: tokenDoc.departmentCode });
    const formatted = dept ? await enrichDepartmentTelemetry(dept) : null;
    if (dept && formatted && !dept.isCrowdManualOverride) {
      dept.crowdLevel = getAutoCrowdLevel(formatted.waiting);
      await dept.save();
      formatted.crowdLevel = dept.crowdLevel;
    }

    const log = await AuditLog.create({
      departmentCode: tokenDoc.departmentCode,
      counterNumber: auth.officer?.desk || (tokenDoc.departmentCode === 'nid' ? 4 : 1),
      performedBy: auth.officer?.id,
      officerName: auth.isOfficer ? (auth.officer?.name?.en || auth.officer?.username || 'Officer') : 'Citizen Self-Cancel',
      action: 'CANCEL_TOKEN',
      tokenString: tokenDoc.tokenString,
      details: `[Cancelled] ${tokenDoc.tokenString} (${tokenDoc.source}) cancelled`,
      detailsNe: `[रद्द] टोकन ${tokenDoc.tokenStringNe} रद्द गरियो`
    });

    const io = req.app.get('io');
    if (io && dept && formatted) {
      io.to(dept.code).to('admin_global').emit('queue:telemetry_updated', formatted);
      io.to('admin_global').emit('queue:updated', { departmentCode: dept.code });
      io.to('admin_global').emit('audit:new', log);
    }

    res.json({
      token: sanitizePublicToken(tokenDoc),
      queue: formatted
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/tokens/queue - Officer hybrid queue list (serving + waiting online/walk-in tokens)
router.get(
  '/queue',
  protect,
  requireDepartmentAccess((req) => req.query.department || req.user?.department || 'citizenship'),
  async (req, res) => {
    try {
      await expireStaleOnlineTokens(req.app.get('io'));

      const departmentCode = req.query.department || req.user?.department || 'citizenship';
      const dayKey = getKathmanduDayKey();
      const [dept, activeTokens] = await Promise.all([
        Department.findOne({ code: departmentCode }),
        Token.find({
          departmentCode,
          dayKey,
          status: { $in: ['WAITING', 'SERVING', 'RECALLED'] }
        })
          .sort({ tokenNumber: 1 })
          .limit(60)
          .lean()
      ]);

      if (!dept) return res.status(404).json({ error: 'Department not found' });

      const servingToken =
        activeTokens.find((t) => t.tokenNumber === dept.currentServingToken) ||
        activeTokens.find((t) => t.status === 'SERVING' || t.status === 'RECALLED') ||
        null;

      const waitingTokens = activeTokens
        .filter((t) => t.status === 'WAITING')
        .map((t, idx) => ({
          ...t,
          eta: computeTokenEta(t, dept, idx + (servingToken ? 1 : 0))
        }));

      const formatted = await enrichDepartmentTelemetry(dept);

      res.json({
        departmentCode,
        servingToken,
        waitingTokens,
        queue: formatted
      });
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  }
);

// POST /api/tokens/issue - Issue a new walk-in office token
router.post('/issue', async (req, res) => {
  try {
    const departmentCode = req.body.departmentCode || req.body.department || 'citizenship';
    const category = req.body.category || (departmentCode === 'nid' ? 'nid' : 'bydescent');
    const dayKey = getKathmanduDayKey();

    const dept = await Department.findOneAndUpdate(
      { code: departmentCode },
      { $inc: { latestIssuedToken: 1 } },
      { new: true }
    );
    if (!dept) return res.status(404).json({ error: 'Department not found' });

    const tokenString = formatTokenStr(dept.tokenPrefix, dept.latestIssuedToken);
    const tokenStringNe = `${dept.tokenPrefixNe}-${toNeDigits(String(dept.latestIssuedToken).padStart(3, '0'))}`;
    const now = new Date();

    const tokenDoc = await Token.create({
      departmentCode,
      tokenNumber: dept.latestIssuedToken,
      tokenString,
      tokenStringNe,
      category,
      status: 'WAITING',
      source: 'WALK_IN',
      dayKey,
      checkedIn: true,
      checkedInAt: now,
      paymentStatus: 'FREE',
      paymentMethod: 'NONE'
    });

    const formatted = await enrichDepartmentTelemetry(dept);
    if (!dept.isCrowdManualOverride) {
      dept.crowdLevel = getAutoCrowdLevel(formatted.waiting);
      await dept.save();
      formatted.crowdLevel = dept.crowdLevel;
    }

    const log = await AuditLog.create({
      departmentCode,
      counterNumber: dept.code === 'nid' ? 4 : 1,
      officerName: 'Counter Dispenser',
      action: 'ISSUE_TOKEN',
      tokenString,
      details: `[${dept.code === 'nid' ? 'National ID' : 'Citizenship'}] Issued walk-in token ${tokenString}`,
      detailsNe: `[${dept.code === 'nid' ? 'राष्ट्रिय परिचयपत्र' : 'नागरिकता'}] वाक-इन टोकन जारी गरियो ${tokenStringNe}`
    });

    const io = req.app.get('io');
    if (io) {
      io.to(dept.code).to('admin_global').emit('queue:telemetry_updated', formatted);
      io.to('admin_global').emit('queue:updated', { departmentCode: dept.code });
      io.to('admin_global').emit('audit:new', log);
    }

    res.status(201).json({ token: tokenDoc, queue: formatted });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/tokens/call-next - Call next active WAITING token (auto-skips CANCELLED & EXPIRED), trigger chime broadcast
router.post('/call-next', protect, requireDepartmentAccess(getDeptFromReq), async (req, res) => {
  try {
    await expireStaleOnlineTokens(req.app.get('io'));

    const departmentCode = getDeptFromReq(req);
    const requestedCounter = Number(req.body.counterNumber || req.body.counter || (departmentCode === 'nid' ? 4 : 1));
    const dayKey = getKathmanduDayKey();

    const dept = await Department.findOne({ code: departmentCode });
    if (!dept) return res.status(404).json({ error: 'Department not found' });

    // Pick lowest WAITING token ahead of currentServingToken (automatically skips CANCELLED tickets)
    const nextWaiting = await Token.findOne({
      departmentCode,
      dayKey,
      status: 'WAITING',
      tokenNumber: { $gt: dept.currentServingToken }
    }).sort({ tokenNumber: 1 });

    if (nextWaiting) {
      dept.currentServingToken = nextWaiting.tokenNumber;
    } else {
      dept.currentServingToken += 1;
    }

    if (dept.latestIssuedToken < dept.currentServingToken) {
      dept.latestIssuedToken = dept.currentServingToken;
    }

    const tokenString = formatTokenStr(dept.tokenPrefix, dept.currentServingToken);
    const tokenStringNe = `${dept.tokenPrefixNe}-${toNeDigits(String(dept.currentServingToken).padStart(3, '0'))}`;

    // Update active counter's currentToken and record lastCalledCounter / lastCalledRoom
    const activeCounter = dept.counters.find((c) => c.counterNumber === requestedCounter) || dept.counters[0];
    const resolvedCounterNum = activeCounter?.counterNumber ?? requestedCounter;
    const roomNumber = activeCounter?.roomNumber || (departmentCode === 'nid' ? '104' : '102');

    if (activeCounter) {
      activeCounter.currentToken = tokenString;
      activeCounter.tokensHandled = (activeCounter.tokensHandled || 0) + 1;
      dept.markModified('counters');
    }
    dept.lastCalledCounter = resolvedCounterNum;
    dept.lastCalledRoom = roomNumber;
    await dept.save();

    const now = new Date();
    // Mark previous SERVING or RECALLED tokens on this counter as COMPLETED
    await Token.updateMany(
      { departmentCode, status: { $in: ['SERVING', 'RECALLED'] }, counterServedAt: resolvedCounterNum },
      { $set: { status: 'COMPLETED', completedAt: now } }
    );

    const existingToken =
      nextWaiting ||
      (await Token.findOne({ departmentCode, tokenNumber: dept.currentServingToken }).sort({ createdAt: -1 }));
    const issuedAt = existingToken?.issuedAt || now;
    const waitTimeSeconds = Math.max(0, Math.round((now.getTime() - new Date(issuedAt).getTime()) / 1000));

    let servingDoc;
    if (existingToken) {
      existingToken.tokenString = tokenString;
      existingToken.tokenStringNe = tokenStringNe;
      existingToken.status = 'SERVING';
      existingToken.counterServedAt = resolvedCounterNum;
      existingToken.officerServedBy = req.user?.id;
      existingToken.calledAt = now;
      existingToken.waitTimeSeconds = waitTimeSeconds;
      servingDoc = await existingToken.save();
    } else {
      servingDoc = await Token.create({
        departmentCode,
        tokenNumber: dept.currentServingToken,
        tokenString,
        tokenStringNe,
        category: departmentCode === 'nid' ? 'nid' : 'bydescent',
        status: 'SERVING',
        source: 'WALK_IN',
        dayKey,
        checkedIn: true,
        counterServedAt: resolvedCounterNum,
        officerServedBy: req.user?.id,
        issuedAt,
        calledAt: now,
        waitTimeSeconds
      });
    }

    const formatted = await enrichDepartmentTelemetry(dept);
    if (!dept.isCrowdManualOverride) {
      dept.crowdLevel = getAutoCrowdLevel(formatted.waiting);
      await dept.save();
      formatted.crowdLevel = dept.crowdLevel;
    }

    const sourceTag = servingDoc?.source === 'ONLINE' ? 'Online' : 'Walk-In';
    const log = await AuditLog.create({
      departmentCode,
      counterNumber: resolvedCounterNum,
      performedBy: req.user?.id,
      officerName: req.user?.name?.en || req.user?.username || 'Officer',
      action: 'CALL_NEXT',
      tokenString,
      details: `[${departmentCode === 'nid' ? 'National ID' : 'Citizenship'}] Called next token ${tokenString} (${sourceTag})`,
      detailsNe: `[${departmentCode === 'nid' ? 'राष्ट्रिय परिचयपत्र' : 'नागरिकता'}] अर्को टोकन बोलाइयो ${tokenStringNe}`
    });

    const callPayload = {
      department: departmentCode,
      tokenString,
      tokenStringNe,
      counterNumber: resolvedCounterNum,
      roomNumber,
      source: servingDoc?.source || 'WALK_IN'
    };

    const io = req.app.get('io');
    if (io) {
      io.to(departmentCode).to('admin_global').emit('queue:telemetry_updated', formatted);
      io.to(departmentCode).to('admin_global').emit('queue:token_called', callPayload);
      io.to('admin_global').emit('queue:updated', { departmentCode });
      io.to('admin_global').emit('audit:new', log);
    }

    res.json({ queue: formatted, call: callPayload });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/tokens/recall - Retrigger chime and announcement alert for current token
router.post('/recall', protect, requireDepartmentAccess(getDeptFromReq), async (req, res) => {
  try {
    const departmentCode = getDeptFromReq(req);
    const requestedCounter = Number(req.body.counterNumber || req.body.counter || (departmentCode === 'nid' ? 4 : 1));

    const dept = await Department.findOne({ code: departmentCode });
    if (!dept) return res.status(404).json({ error: 'Department not found' });

    const activeCounter = dept.counters.find((c) => c.counterNumber === requestedCounter) || dept.counters[0];
    const resolvedCounterNum = activeCounter?.counterNumber ?? requestedCounter;
    const roomNumber = activeCounter?.roomNumber || (departmentCode === 'nid' ? '104' : '102');

    dept.lastCalledCounter = resolvedCounterNum;
    dept.lastCalledRoom = roomNumber;
    await dept.save();

    const tokenString = formatTokenStr(dept.tokenPrefix, dept.currentServingToken);
    const tokenStringNe = `${dept.tokenPrefixNe}-${toNeDigits(String(dept.currentServingToken).padStart(3, '0'))}`;

    await Token.findOneAndUpdate(
      { departmentCode, tokenNumber: dept.currentServingToken },
      { $set: { status: 'RECALLED', counterServedAt: resolvedCounterNum } },
      { sort: { createdAt: -1 } }
    );

    const log = await AuditLog.create({
      departmentCode,
      counterNumber: resolvedCounterNum,
      performedBy: req.user?.id,
      officerName: req.user?.name?.en || req.user?.username || 'Officer',
      action: 'RECALL',
      tokenString,
      details: `[${departmentCode === 'nid' ? 'National ID' : 'Citizenship'}] Recalled token ${tokenString}`,
      detailsNe: `[${departmentCode === 'nid' ? 'राष्ट्रिय परिचयपत्र' : 'नागरिकता'}] टोकन पुनः बोलाइयो ${tokenStringNe}`
    });

    const formatted = await enrichDepartmentTelemetry(dept);
    const callPayload = {
      department: departmentCode,
      tokenString,
      tokenStringNe,
      counterNumber: resolvedCounterNum,
      roomNumber,
      recall: true
    };

    const io = req.app.get('io');
    if (io) {
      io.to(departmentCode).to('admin_global').emit('queue:telemetry_updated', formatted);
      io.to(departmentCode).to('admin_global').emit('queue:token_called', callPayload);
      io.to('admin_global').emit('queue:updated', { departmentCode });
      io.to('admin_global').emit('audit:new', log);
    }

    res.json({ queue: formatted, call: callPayload });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Helper to mark current serving token as COMPLETED or SKIPPED with accurate waitTimeSeconds
async function finalizeCurrentToken(req, res, targetStatus) {
  const departmentCode = getDeptFromReq(req);
  const counterNumber = Number(req.body.counterNumber || req.user?.desk || (departmentCode === 'nid' ? 4 : 1));
  const dept = await Department.findOne({ code: departmentCode });
  if (!dept) return res.status(404).json({ error: 'Department not found' });

  const tokenString = formatTokenStr(dept.tokenPrefix, dept.currentServingToken);
  const tokenStringNe = `${dept.tokenPrefixNe}-${toNeDigits(String(dept.currentServingToken).padStart(3, '0'))}`;
  const now = new Date();

  const existing = await Token.findOne({ departmentCode, tokenNumber: dept.currentServingToken }).sort({ createdAt: -1 });
  const issuedAt = existing?.issuedAt || now;
  const calledAt = existing?.calledAt || now;
  const waitTimeSeconds = existing?.waitTimeSeconds ?? Math.max(0, Math.round((new Date(calledAt).getTime() - new Date(issuedAt).getTime()) / 1000));

  if (existing) {
    existing.status = targetStatus;
    existing.completedAt = now;
    existing.calledAt = calledAt;
    existing.counterServedAt = existing.counterServedAt || counterNumber;
    existing.officerServedBy = req.user?.id || existing.officerServedBy;
    existing.waitTimeSeconds = waitTimeSeconds;
    await existing.save();
  } else {
    await Token.create({
      departmentCode,
      tokenNumber: dept.currentServingToken,
      tokenString,
      tokenStringNe,
      category: departmentCode === 'nid' ? 'nid' : 'bydescent',
      status: targetStatus,
      source: 'WALK_IN',
      dayKey: getKathmanduDayKey(),
      counterServedAt: counterNumber,
      officerServedBy: req.user?.id,
      issuedAt,
      calledAt,
      completedAt: now,
      waitTimeSeconds
    });
  }

  const isCompleted = targetStatus === 'COMPLETED';
  const log = await AuditLog.create({
    departmentCode,
    counterNumber,
    performedBy: req.user?.id,
    officerName: req.user?.name?.en || req.user?.username || 'Officer',
    action: isCompleted ? 'COMPLETE_TOKEN' : 'SKIP_TOKEN',
    tokenString,
    details: `[${departmentCode === 'nid' ? 'National ID' : 'Citizenship'}] ${isCompleted ? 'Completed token' : 'Marked no-show'} ${tokenString}`,
    detailsNe: `[${departmentCode === 'nid' ? 'राष्ट्रिय परिचयपत्र' : 'नागरिकता'}] ${isCompleted ? 'टोकन सम्पन्न' : 'अनुपस्थित'} ${tokenStringNe}`
  });

  const formatted = await enrichDepartmentTelemetry(dept);
  const io = req.app.get('io');
  if (io) {
    io.to(departmentCode).to('admin_global').emit('queue:telemetry_updated', formatted);
    io.to('admin_global').emit('queue:updated', { departmentCode });
    io.to('admin_global').emit('audit:new', log);
  }

  return res.json({ queue: formatted });
}

// POST /api/tokens/complete - Mark token as served
router.post('/complete', protect, requireDepartmentAccess(getDeptFromReq), async (req, res) => {
  try {
    await finalizeCurrentToken(req, res, 'COMPLETED');
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/tokens/skip - Mark citizen as no-show/abandoned
router.post('/skip', protect, requireDepartmentAccess(getDeptFromReq), async (req, res) => {
  try {
    await finalizeCurrentToken(req, res, 'SKIPPED');
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/tokens/override - Manual override for serving token, latest token, and crowd level
router.post('/override', protect, requireDepartmentAccess(getDeptFromReq), async (req, res) => {
  try {
    const departmentCode = getDeptFromReq(req);
    const dept = await Department.findOne({ code: departmentCode });
    if (!dept) return res.status(404).json({ error: 'Department not found' });

    const parseNum = (val) => {
      if (typeof val === 'number') return val;
      const digits = String(val || '').replace(/\D/g, '');
      return digits ? parseInt(digits, 10) : NaN;
    };

    if (req.body.serving !== undefined && !isNaN(parseNum(req.body.serving))) {
      dept.currentServingToken = parseNum(req.body.serving);
    }
    if (req.body.latest !== undefined && !isNaN(parseNum(req.body.latest))) {
      dept.latestIssuedToken = parseNum(req.body.latest);
    }
    if (dept.latestIssuedToken < dept.currentServingToken) {
      dept.latestIssuedToken = dept.currentServingToken;
    }

    const formattedPre = await enrichDepartmentTelemetry(dept);
    const waiting = formattedPre.waiting;
    if (req.body.crowdLevel === 'auto' || req.body.isCrowdManualOverride === false) {
      dept.isCrowdManualOverride = false;
      dept.crowdLevel = getAutoCrowdLevel(waiting);
    } else if (['low', 'moderate', 'high', 'veryhigh'].includes(req.body.crowdLevel)) {
      dept.crowdLevel = req.body.crowdLevel;
      dept.isCrowdManualOverride = true;
    } else if (!dept.isCrowdManualOverride) {
      dept.crowdLevel = getAutoCrowdLevel(waiting);
    }

    await dept.save();
    const formatted = await enrichDepartmentTelemetry(dept);

    const log = await AuditLog.create({
      departmentCode,
      counterNumber: req.user?.desk || (departmentCode === 'nid' ? 4 : 1),
      performedBy: req.user?.id,
      officerName: req.user?.name?.en || req.user?.username || 'Officer',
      action: 'MANUAL_OVERRIDE',
      tokenString: formatted.serving,
      details: `[${departmentCode === 'nid' ? 'National ID' : 'Citizenship'}] Queue status saved (serving ${formatted.serving}, latest ${formatted.latest}, crowd ${formatted.crowdLevel}${dept.isCrowdManualOverride ? ' · manual' : ' · auto'})`,
      detailsNe: `[${departmentCode === 'nid' ? 'राष्ट्रिय परिचयपत्र' : 'नागरिकता'}] लाम स्थिति सुरक्षित (${formatted.servingNe})`
    });

    const io = req.app.get('io');
    if (io) {
      io.to(departmentCode).to('admin_global').emit('queue:telemetry_updated', formatted);
      io.to('admin_global').emit('queue:updated', { departmentCode });
      io.to('admin_global').emit('audit:new', log);
    }

    res.json({ queue: formatted });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
