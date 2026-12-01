const crypto = require('crypto');
const Token = require('../models/Token');

// Return YYYY-MM-DD in Asia/Kathmandu (UTC+05:45)
function getKathmanduDayKey(date = new Date()) {
  const utcMs = date.getTime() + date.getTimezoneOffset() * 60000;
  const ktm = new Date(utcMs + 345 * 60000);
  const y = ktm.getFullYear();
  const m = String(ktm.getMonth() + 1).padStart(2, '0');
  const d = String(ktm.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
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

function computeTokenEta(token, dept, peopleAhead = 0) {
  const now = new Date();
  const status = token?.status || 'WAITING';
  const openCounters = (dept?.counters || []).filter((c) => c.status === 'OPEN').length;
  const rate = dept?.estimatedWaitMinutesPerPerson || 4;
  const buffer = dept?.arrivalBufferMinutes ?? 10;

  if (status === 'SERVING' || status === 'RECALLED') {
    return {
      peopleAhead: 0,
      openCounters,
      estimatedWaitMinutes: 0,
      estimatedTurnAt: now.toISOString(),
      suggestedArrivalAt: now.toISOString(),
      arrivalBufferMinutes: buffer
    };
  }

  if (status !== 'WAITING') {
    return {
      peopleAhead: 0,
      openCounters,
      estimatedWaitMinutes: null,
      estimatedTurnAt: null,
      suggestedArrivalAt: null,
      arrivalBufferMinutes: buffer
    };
  }

  if (openCounters <= 0) {
    return {
      peopleAhead,
      openCounters: 0,
      estimatedWaitMinutes: null,
      estimatedTurnAt: null,
      suggestedArrivalAt: null,
      arrivalBufferMinutes: buffer
    };
  }

  const effectiveAhead = Math.max(1, peopleAhead);
  const estimatedWaitMinutes = Math.ceil((effectiveAhead * rate) / openCounters);
  const estimatedTurnAt = new Date(now.getTime() + estimatedWaitMinutes * 60000);
  const arrivalOffsetMins = Math.max(0, estimatedWaitMinutes - buffer);
  const suggestedArrivalAt = new Date(now.getTime() + arrivalOffsetMins * 60000);

  return {
    peopleAhead,
    openCounters,
    estimatedWaitMinutes,
    estimatedTurnAt: estimatedTurnAt.toISOString(),
    suggestedArrivalAt: suggestedArrivalAt.toISOString(),
    arrivalBufferMinutes: buffer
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
    paymentStatus: t.paymentStatus || 'FREE',
    payableAmountNpr: t.payableAmountNpr || 0,
    paymentMethod: t.paymentMethod || 'NONE',
    paymentRef: t.paymentRef || '',
    counterServedAt: t.counterServedAt ?? null,
    issuedAt: t.issuedAt,
    calledAt: t.calledAt || null,
    completedAt: t.completedAt || null
  };
}

module.exports = {
  getKathmanduDayKey,
  normalizeNepalPhone,
  maskPhone,
  generateBookingCode,
  computeTokenEta,
  countPeopleAhead,
  sanitizePublicToken
};
