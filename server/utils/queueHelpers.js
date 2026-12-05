const crypto = require('crypto');
const Token = require('../models/Token');

const KTM_OFFSET_MS = 345 * 60 * 1000; // Asia/Kathmandu UTC+05:45
const OFFICE_OPEN_HOUR = 9; // 9:00 AM
const OFFICE_CLOSE_HOUR = 16; // 4:00 PM
const ONLINE_TICKET_EXPIRY_MINUTES = Math.max(
  1,
  Number(process.env.ONLINE_TICKET_EXPIRY_MINUTES) || 120
);

/**
 * Compute online ticket expiration timestamp based on the ticket's booked time
 * (not the booking/submission time).
 */
function computeOnlineTicketExpiry(bookedAt = new Date()) {
  const base = bookedAt instanceof Date ? bookedAt : new Date(bookedAt);
  const baseMs = Number.isNaN(base.getTime()) ? Date.now() : base.getTime();
  return new Date(baseMs + ONLINE_TICKET_EXPIRY_MINUTES * 60 * 1000);
}

function toKathmanduParts(date = new Date()) {
  const ktm = new Date(date.getTime() + KTM_OFFSET_MS);
  return {
    year: ktm.getUTCFullYear(),
    month: ktm.getUTCMonth() + 1,
    day: ktm.getUTCDate(),
    dayOfWeek: ktm.getUTCDay(), // 0=Sun..6=Sat
    hour: ktm.getUTCHours(),
    minute: ktm.getUTCMinutes()
  };
}

function fromKathmanduParts(year, month, day, hour = OFFICE_OPEN_HOUR, minute = 0) {
  return new Date(Date.UTC(year, month - 1, day, hour, minute, 0, 0) - KTM_OFFSET_MS);
}

// Office hours: 9:00 AM – 4:00 PM (Asia/Kathmandu)
// - Before 9:00 AM -> same day (starts at 9:00 AM)
// - 9:00 AM to 4:00 PM -> same day if current time < booked time (or live queue), else tomorrow
// - Only strictly after 4:00 PM -> tomorrow
function getOfficeWindowForDay(year, month, day) {
  const openDate = fromKathmanduParts(year, month, day, OFFICE_OPEN_HOUR, 0);
  const p = toKathmanduParts(openDate);
  const closeDate = fromKathmanduParts(p.year, p.month, p.day, OFFICE_CLOSE_HOUR, 0);
  return {
    year: p.year,
    month: p.month,
    day: p.day,
    dayOfWeek: p.dayOfWeek,
    openHour: OFFICE_OPEN_HOUR,
    closeHour: OFFICE_CLOSE_HOUR,
    openMs: openDate.getTime(),
    closeMs: closeDate.getTime()
  };
}

function getNextWorkingWindow(year, month, day, startOffsetDays = 1) {
  const d = fromKathmanduParts(year, month, day + startOffsetDays, OFFICE_OPEN_HOUR, 0);
  const p = toKathmanduParts(d);
  return getOfficeWindowForDay(p.year, p.month, p.day);
}

function parsePreferredTimeSlot(slotStr) {
  if (!slotStr || /next available/i.test(slotStr)) return null;
  const match = String(slotStr).match(
    /(\d{1,2}):(\d{2})\s*(AM|PM)\s*[-–]\s*(\d{1,2}):(\d{2})\s*(AM|PM)/i
  );
  if (!match) return null;
  const to24 = (h, m, mer) => {
    let hr = Number(h) % 12;
    if (mer.toUpperCase() === 'PM') hr += 12;
    return { hour: hr, minute: Number(m) };
  };
  const start = to24(match[1], match[2], match[3]);
  const end = to24(match[4], match[5], match[6]);
  return { startHour: start.hour, startMinute: start.minute, endHour: end.hour, endMinute: end.minute };
}

// Return YYYY-MM-DD in Asia/Kathmandu (UTC+05:45)
function getKathmanduDayKey(date = new Date()) {
  const p = toKathmanduParts(date);
  return `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
}

function normalizeNepalPhone(raw) {
  let digits = String(raw || '').replace(/\D/g, '');
  if (digits.startsWith('977') && digits.length === 13) {
    digits = digits.slice(3);
  }
  if (/^9\d{9}$/.test(digits)) return digits;
  return null;
}

function maskPhone(phone) {
  const p = String(phone || '');
  if (p.length < 4) return p ? '****' : '';
  return `${p.slice(0, 2)}${'*'.repeat(Math.max(2, p.length - 4))}${p.slice(-2)}`;
}

function generateBookingCode() {
  const rand = crypto.randomInt(1000, 9999);
  return `SQM-${rand}`;
}

/**
 * Resolve the booked schedule (same day vs tomorrow) based on current time,
 * selected preferredTimeSlot, and office hours (9:00 AM – 4:00 PM KTM):
 * - First observe current time (`now`) and the booked time (`slot` or live queue).
 * - Office hours are 9:00 AM to 4:00 PM:
 *   - If current time < 9:00 AM -> same day (clamped to 9:00 AM).
 *   - If current time is strictly > 4:00 PM -> tomorrow (starts at 9:00 AM).
 *   - If a preferred time slot is selected:
 *     - If current time < booked slot start time AND current time <= 4:00 PM -> same day.
 *     - Otherwise (current time >= booked slot start time OR > 4:00 PM) -> tomorrow.
 */
function resolveBookedSchedule(preferredTimeSlot, referenceNow = new Date()) {
  const now = referenceNow instanceof Date ? referenceNow : new Date(referenceNow);
  const nowMs = Number.isNaN(now.getTime()) ? Date.now() : now.getTime();
  const nowKtm = toKathmanduParts(new Date(nowMs));
  const todayWin = getOfficeWindowForDay(nowKtm.year, nowKtm.month, nowKtm.day);
  const tomorrowWin = getNextWorkingWindow(nowKtm.year, nowKtm.month, nowKtm.day, 1);
  const slot = parsePreferredTimeSlot(preferredTimeSlot);

  if (slot) {
    const slotStartTodayMs = fromKathmanduParts(
      todayWin.year,
      todayWin.month,
      todayWin.day,
      slot.startHour,
      slot.startMinute
    ).getTime();

    const isSameDay = nowMs <= todayWin.closeMs && nowMs < slotStartTodayMs && slotStartTodayMs < todayWin.closeMs;
    const activeWin = isSameDay ? todayWin : tomorrowWin;

    const rawStartMs = fromKathmanduParts(
      activeWin.year,
      activeWin.month,
      activeWin.day,
      slot.startHour,
      slot.startMinute
    ).getTime();
    const rawEndMs = fromKathmanduParts(
      activeWin.year,
      activeWin.month,
      activeWin.day,
      slot.endHour,
      slot.endMinute
    ).getTime();

    const slotStartMs = Math.max(activeWin.openMs, Math.min(activeWin.closeMs - 15 * 60000, rawStartMs));
    const slotEndMs = Math.min(activeWin.closeMs, Math.max(slotStartMs + 15 * 60000, rawEndMs));

    return {
      activeWin,
      isSameDay,
      slot,
      bookedAtMs: slotStartMs,
      slotStartMs,
      slotEndMs
    };
  }

  // Next Available (Live Queue):
  // - < 9:00 AM -> same day starting at 9:00 AM
  // - 9:00 AM to 4:00 PM -> same day starting at current time
  // - > 4:00 PM -> tomorrow starting at 9:00 AM
  const isSameDay = nowMs <= todayWin.closeMs;
  const activeWin = isSameDay ? todayWin : tomorrowWin;
  const baseMs = !isSameDay
    ? activeWin.openMs
    : nowMs < activeWin.openMs
    ? activeWin.openMs
    : nowMs;

  return {
    activeWin,
    isSameDay,
    slot: null,
    bookedAtMs: baseMs,
    slotStartMs: null,
    slotEndMs: null
  };
}

function computeTokenEta(token, dept, peopleAhead = 0, referenceNow = new Date()) {
  const now = referenceNow instanceof Date ? referenceNow : new Date(referenceNow);
  const nowMs = Number.isNaN(now.getTime()) ? Date.now() : now.getTime();
  const status = token?.status || 'WAITING';
  const openCounters = (dept?.counters || []).filter((c) => c.status === 'OPEN').length;
  const rate = dept?.estimatedWaitMinutesPerPerson || 4;
  const buffer = dept?.arrivalBufferMinutes ?? 10;

  if (status === 'SERVING' || status === 'RECALLED') {
    const existingBookedAt = token?.bookedAt ? new Date(token.bookedAt).toISOString() : null;
    return {
      peopleAhead: 0,
      openCounters,
      estimatedWaitMinutes: 0,
      estimatedTurnAt: now.toISOString(),
      suggestedArrivalAt: now.toISOString(),
      bookedAt: existingBookedAt || now.toISOString(),
      bookedDayKey: getKathmanduDayKey(existingBookedAt ? new Date(existingBookedAt) : now),
      arrivalBufferMinutes: buffer
    };
  }

  if (status !== 'WAITING') {
    const existingBookedAt = token?.bookedAt ? new Date(token.bookedAt).toISOString() : null;
    return {
      peopleAhead: 0,
      openCounters,
      estimatedWaitMinutes: null,
      estimatedTurnAt: null,
      suggestedArrivalAt: null,
      bookedAt: existingBookedAt,
      bookedDayKey: token?.bookedDayKey || (existingBookedAt ? getKathmanduDayKey(new Date(existingBookedAt)) : null),
      arrivalBufferMinutes: buffer
    };
  }

  const nowKtm = toKathmanduParts(new Date(nowMs));
  const slot = parsePreferredTimeSlot(token?.preferredTimeSlot);
  const hasStoredBookedAt = token?.bookedAt && !Number.isNaN(new Date(token.bookedAt).getTime());

  let activeWin;
  let bookedAtMs;
  let slotStartMs = null;
  let slotEndMs = null;

  if (hasStoredBookedAt) {
    // Preserve the originally booked day & booked time on subsequent refreshes/lookups
    bookedAtMs = new Date(token.bookedAt).getTime();
    const bookedKtm = toKathmanduParts(new Date(bookedAtMs));
    activeWin = getOfficeWindowForDay(bookedKtm.year, bookedKtm.month, bookedKtm.day);
    if (slot) {
      slotStartMs = bookedAtMs;
      slotEndMs = Math.min(
        activeWin.closeMs,
        fromKathmanduParts(
          activeWin.year,
          activeWin.month,
          activeWin.day,
          slot.endHour,
          slot.endMinute
        ).getTime()
      );
      if (slotEndMs <= slotStartMs) {
        slotEndMs = Math.min(activeWin.closeMs, slotStartMs + 60 * 60000);
      }
    }
  } else {
    const resolved = resolveBookedSchedule(token?.preferredTimeSlot, now);
    activeWin = resolved.activeWin;
    bookedAtMs = resolved.bookedAtMs;
    slotStartMs = resolved.slotStartMs;
    slotEndMs = resolved.slotEndMs;
  }

  if (openCounters <= 0) {
    const bookedDate = new Date(bookedAtMs);
    return {
      peopleAhead: Math.max(0, Number(peopleAhead) || 0),
      openCounters: 0,
      estimatedWaitMinutes: null,
      estimatedTurnAt: null,
      suggestedArrivalAt: bookedDate.toISOString(),
      bookedAt: bookedDate.toISOString(),
      bookedDayKey: getKathmanduDayKey(bookedDate),
      arrivalBufferMinutes: buffer,
      officeOpenHour: activeWin.openHour,
      officeCloseHour: activeWin.closeHour
    };
  }

  const aheadCount = Math.max(0, Number(peopleAhead) || 0);
  const rawWaitMinutes = aheadCount === 0 ? 0 : Math.ceil((aheadCount * rate) / openCounters);

  let turnMs;
  let effectiveWaitMinutes = rawWaitMinutes;

  if (slot && slotStartMs !== null) {
    const anchorMs = slotStartMs;
    const maxOffsetMins = Math.max(0, Math.floor((slotEndMs - anchorMs) / 60000) - 5);
    const boundedOffsetMins = Math.min(rawWaitMinutes, maxOffsetMins);
    turnMs = anchorMs + boundedOffsetMins * 60000;
    effectiveWaitMinutes = boundedOffsetMins;
  } else {
    turnMs = bookedAtMs + rawWaitMinutes * 60000;
    // If live-queue turn spills past today's 4:00 PM closing time, roll overflow into tomorrow 9:00 AM
    if (!hasStoredBookedAt && turnMs > activeWin.closeMs) {
      const overflowMs = turnMs - activeWin.closeMs;
      activeWin = getNextWorkingWindow(activeWin.year, activeWin.month, activeWin.day, 1);
      turnMs = Math.min(activeWin.closeMs - 5 * 60000, activeWin.openMs + overflowMs);
      bookedAtMs = Math.max(activeWin.openMs, turnMs - buffer * 60000);
    } else if (turnMs > activeWin.closeMs) {
      turnMs = activeWin.closeMs;
    }
  }

  const isBookingToday =
    activeWin.year === nowKtm.year &&
    activeWin.month === nowKtm.month &&
    activeWin.day === nowKtm.day;

  // Arrival time is `buffer` mins before turn, clamped within office hours (9:00 AM – 4:00 PM)
  const minArrivalMs =
    isBookingToday &&
    !hasStoredBookedAt &&
    nowMs >= activeWin.openMs &&
    nowMs <= activeWin.closeMs
      ? nowMs
      : activeWin.openMs;

  const suggestedArrivalMs = Math.max(
    minArrivalMs,
    Math.min(activeWin.closeMs - 5 * 60000, turnMs - buffer * 60000)
  );

  // For live queue (no fixed slot), anchor bookedAt to suggestedArrivalMs when first booking
  if (!slot && !hasStoredBookedAt) {
    bookedAtMs = suggestedArrivalMs;
  }

  const bookedDate = new Date(bookedAtMs);

  return {
    peopleAhead: aheadCount,
    openCounters,
    estimatedWaitMinutes: effectiveWaitMinutes,
    estimatedTurnAt: new Date(turnMs).toISOString(),
    suggestedArrivalAt: new Date(suggestedArrivalMs).toISOString(),
    bookedAt: bookedDate.toISOString(),
    bookedDayKey: getKathmanduDayKey(bookedDate),
    arrivalBufferMinutes: buffer,
    officeOpenHour: activeWin.openHour,
    officeCloseHour: activeWin.closeHour
  };
}

async function countPeopleAhead(departmentCode, tokenNumber, dayKey = getKathmanduDayKey()) {
  const [waitingBefore, servingNow] = await Promise.all([
    Token.countDocuments({
      departmentCode,
      dayKey,
      status: 'WAITING',
      tokenNumber: { $lt: tokenNumber }
    }),
    Token.countDocuments({
      departmentCode,
      dayKey,
      status: { $in: ['SERVING', 'RECALLED'] }
    })
  ]);
  return waitingBefore + (servingNow > 0 ? 1 : 0);
}

function sanitizePublicToken(tokenDoc, eta = null) {
  const t = tokenDoc.toObject ? tokenDoc.toObject() : { ...tokenDoc };
  const resolvedBookedAt = t.bookedAt || eta?.bookedAt || t.suggestedArrivalAt || null;
  let resolvedExpiresAt = t.expiresAt || null;
  if (t.source === 'ONLINE' && (resolvedBookedAt || t.issuedAt)) {
    const expectedExpiry = computeOnlineTicketExpiry(resolvedBookedAt || t.issuedAt);
    const storedMs = resolvedExpiresAt ? new Date(resolvedExpiresAt).getTime() : NaN;
    if (!t.bookedAt || Number.isNaN(storedMs) || storedMs < expectedExpiry.getTime()) {
      resolvedExpiresAt = expectedExpiry;
    }
  }

  return {
    _id: t._id,
    departmentCode: t.departmentCode,
    tokenNumber: t.tokenNumber,
    tokenString: t.tokenString,
    tokenStringNe: t.tokenStringNe,
    category: t.category,
    status: t.status,
    source: t.source || 'WALK_IN',
    dayKey: t.dayKey,
    bookedDayKey: t.bookedDayKey || eta?.bookedDayKey || (resolvedBookedAt ? getKathmanduDayKey(new Date(resolvedBookedAt)) : t.dayKey),
    bookedAt: resolvedBookedAt,
    bookingCode: t.bookingCode || '',
    preferredTimeSlot: t.preferredTimeSlot || '',
    citizenName: t.citizenName || '',
    citizenPhoneMasked: maskPhone(t.citizenPhone),
    checkedIn: Boolean(t.checkedIn),
    checkedInAt: t.checkedInAt || null,
    estimatedWaitMinutesAtBooking: t.estimatedWaitMinutesAtBooking ?? null,
    suggestedArrivalAt: eta?.suggestedArrivalAt ?? t.suggestedArrivalAt ?? null,
    estimatedTurnAt: eta?.estimatedTurnAt ?? null,
    estimatedWaitMinutes: eta?.estimatedWaitMinutes ?? null,
    peopleAhead: eta?.peopleAhead ?? null,
    openCounters: eta?.openCounters ?? null,
    arrivalBufferMinutes: eta?.arrivalBufferMinutes ?? 10,
    officeOpenHour: eta?.officeOpenHour ?? OFFICE_OPEN_HOUR,
    officeCloseHour: eta?.officeCloseHour ?? OFFICE_CLOSE_HOUR,
    paymentStatus: t.paymentStatus || 'FREE',
    payableAmountNpr: t.payableAmountNpr || 0,
    paymentMethod: t.paymentMethod || 'NONE',
    paymentRef: t.paymentRef || '',
    counterServedAt: t.counterServedAt ?? null,
    issuedAt: t.issuedAt,
    expiresAt: resolvedExpiresAt,
    expiredAt: t.expiredAt || null,
    calledAt: t.calledAt || null,
    completedAt: t.completedAt || null
  };
}

module.exports = {
  OFFICE_OPEN_HOUR,
  OFFICE_CLOSE_HOUR,
  ONLINE_TICKET_EXPIRY_MINUTES,
  computeOnlineTicketExpiry,
  getKathmanduDayKey,
  getOfficeWindowForDay,
  getNextWorkingWindow,
  resolveBookedSchedule,
  normalizeNepalPhone,
  maskPhone,
  generateBookingCode,
  computeTokenEta,
  countPeopleAhead,
  sanitizePublicToken
};
