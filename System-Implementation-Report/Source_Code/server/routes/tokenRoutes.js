const express = require('express');
const Department = require('../models/Department');
const Token = require('../models/Token');
const AuditLog = require('../models/AuditLog');
const { protect, requireDepartmentAccess } = require('../middleware/auth');
const { formatDepartment, formatTokenStr, toNeDigits } = require('./departmentRoutes');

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

// POST /api/tokens/issue - Issue a new token (online ticket or walk-in counter)
router.post('/issue', async (req, res) => {
  try {
    const departmentCode = req.body.departmentCode || req.body.department || 'citizenship';
    const category = req.body.category || (departmentCode === 'nid' ? 'nid' : 'bydescent');

    const dept = await Department.findOneAndUpdate(
      { code: departmentCode },
      { $inc: { latestIssuedToken: 1 } },
      { new: true }
    );
    if (!dept) return res.status(404).json({ error: 'Department not found' });

    if (!dept.isCrowdManualOverride) {
      dept.crowdLevel = getAutoCrowdLevel(Math.max(0, dept.latestIssuedToken - dept.currentServingToken));
      await dept.save();
    }

    const tokenString = formatTokenStr(dept.tokenPrefix, dept.latestIssuedToken);
    const tokenStringNe = `${dept.tokenPrefixNe}-${toNeDigits(String(dept.latestIssuedToken).padStart(3, '0'))}`;

    const tokenDoc = await Token.create({
      departmentCode,
      tokenNumber: dept.latestIssuedToken,
      tokenString,
      tokenStringNe,
      category,
      status: 'WAITING'
    });

    const log = await AuditLog.create({
      departmentCode,
      counterNumber: dept.code === 'nid' ? 4 : 1,
      officerName: 'Counter Dispenser',
      action: 'ISSUE_TOKEN',
      tokenString,
      details: `[${dept.code === 'nid' ? 'National ID' : 'Citizenship'}] Issued walk-in token ${tokenString}`,
      detailsNe: `[${dept.code === 'nid' ? 'राष्ट्रिय परिचयपत्र' : 'नागरिकता'}] टोकन जारी गरियो ${tokenStringNe}`
    });

    const formatted = formatDepartment(dept);
    const io = req.app.get('io');
    if (io) {
      io.to(dept.code).to('admin_global').emit('queue:telemetry_updated', formatted);
      io.to('admin_global').emit('audit:new', log);
    }

    res.status(201).json({ token: tokenDoc, queue: formatted });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/tokens/call-next - Call next token, trigger chime broadcast, update DB
router.post('/call-next', protect, requireDepartmentAccess(getDeptFromReq), async (req, res) => {
  try {
    const departmentCode = getDeptFromReq(req);
    const requestedCounter = Number(req.body.counterNumber || req.body.counter || (departmentCode === 'nid' ? 4 : 1));

    const dept = await Department.findOneAndUpdate(
      { code: departmentCode },
      { $inc: { currentServingToken: 1 } },
      { new: true }
    );
    if (!dept) return res.status(404).json({ error: 'Department not found' });

    if (dept.latestIssuedToken < dept.currentServingToken) {
      dept.latestIssuedToken = dept.currentServingToken;
    }
    if (!dept.isCrowdManualOverride) {
      dept.crowdLevel = getAutoCrowdLevel(Math.max(0, dept.latestIssuedToken - dept.currentServingToken));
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

    // Update existing waiting token or create new token with waitTimeSeconds
    const existingToken = await Token.findOne({ departmentCode, tokenNumber: dept.currentServingToken }).sort({ createdAt: -1 });
    const issuedAt = existingToken?.issuedAt || now;
    const waitTimeSeconds = Math.max(0, Math.round((now.getTime() - new Date(issuedAt).getTime()) / 1000));

    if (existingToken) {
      existingToken.tokenString = tokenString;
      existingToken.tokenStringNe = tokenStringNe;
      existingToken.status = 'SERVING';
      existingToken.counterServedAt = resolvedCounterNum;
      existingToken.officerServedBy = req.user?.id;
      existingToken.calledAt = now;
      existingToken.waitTimeSeconds = waitTimeSeconds;
      await existingToken.save();
    } else {
      await Token.create({
        departmentCode,
        tokenNumber: dept.currentServingToken,
        tokenString,
        tokenStringNe,
        category: departmentCode === 'nid' ? 'nid' : 'bydescent',
        status: 'SERVING',
        counterServedAt: resolvedCounterNum,
        officerServedBy: req.user?.id,
        issuedAt,
        calledAt: now,
        waitTimeSeconds
      });
    }

    const log = await AuditLog.create({
      departmentCode,
      counterNumber: resolvedCounterNum,
      performedBy: req.user?.id,
      officerName: req.user?.name?.en || req.user?.username || 'Officer',
      action: 'CALL_NEXT',
      tokenString,
      details: `[${departmentCode === 'nid' ? 'National ID' : 'Citizenship'}] Called next token ${tokenString}`,
      detailsNe: `[${departmentCode === 'nid' ? 'राष्ट्रिय परिचयपत्र' : 'नागरिकता'}] अर्को टोकन बोलाइयो ${tokenStringNe}`
    });

    const formatted = formatDepartment(dept);
    const callPayload = {
      department: departmentCode,
      tokenString,
      tokenStringNe,
      counterNumber: resolvedCounterNum,
      roomNumber
    };

    const io = req.app.get('io');
    if (io) {
      io.to(departmentCode).to('admin_global').emit('queue:telemetry_updated', formatted);
      io.to(departmentCode).to('admin_global').emit('queue:token_called', callPayload);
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

    const formatted = formatDepartment(dept);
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

  const formatted = formatDepartment(dept);
  const io = req.app.get('io');
  if (io) {
    io.to(departmentCode).to('admin_global').emit('queue:telemetry_updated', formatted);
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

    const waiting = Math.max(0, dept.latestIssuedToken - dept.currentServingToken);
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
    const formatted = formatDepartment(dept);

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
      io.to('admin_global').emit('audit:new', log);
    }

    res.json({ queue: formatted });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
