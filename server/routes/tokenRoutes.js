const express = require('express');
const Department = require('../models/Department');
const Token = require('../models/Token');
const AuditLog = require('../models/AuditLog');
const { protect } = require('../middleware/auth');
const { formatDepartment, formatTokenStr, toNeDigits } = require('./departmentRoutes');

const router = express.Router();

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
      io.emit('queue:telemetry_updated', formatted);
      io.emit('audit:new', log);
    }

    res.status(201).json({ token: tokenDoc, queue: formatted });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/tokens/call-next - Call next token, trigger chime broadcast, update DB
router.post('/call-next', protect, async (req, res) => {
  try {
    const departmentCode = req.body.departmentCode || req.body.department || req.user.department || 'citizenship';
    const counterNumber = Number(req.body.counterNumber || req.body.counter || (departmentCode === 'nid' ? 4 : 1));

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

    // Update active counter's currentToken
    const activeCounter = dept.counters.find((c) => c.counterNumber === counterNumber) || dept.counters[0];
    if (activeCounter) {
      activeCounter.currentToken = tokenString;
      activeCounter.tokensHandled = (activeCounter.tokensHandled || 48) + 1;
      dept.markModified('counters');
    }
    await dept.save();

    const now = new Date();
    // Mark previous serving token on this counter as COMPLETED
    await Token.updateMany(
      { departmentCode, status: 'SERVING', counterServedAt: counterNumber },
      { $set: { status: 'COMPLETED', completedAt: now } }
    );

    // Upsert new serving token
    await Token.findOneAndUpdate(
      { departmentCode, tokenNumber: dept.currentServingToken },
      {
        $set: {
          tokenString,
          tokenStringNe,
          status: 'SERVING',
          counterServedAt: counterNumber,
          calledAt: now
        },
        $setOnInsert: { issuedAt: now, category: departmentCode === 'nid' ? 'nid' : 'bydescent' }
      },
      { upsert: true, new: true }
    );

    const log = await AuditLog.create({
      departmentCode,
      counterNumber,
      officerName: req.user?.name?.en || 'K. Bhusal',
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
      counterNumber,
      roomNumber: activeCounter?.roomNumber || (departmentCode === 'nid' ? '104' : '102')
    };

    const io = req.app.get('io');
    if (io) {
      io.emit('queue:telemetry_updated', formatted);
      io.emit('queue:token_called', callPayload);
      io.emit('audit:new', log);
    }

    res.json({ queue: formatted, call: callPayload });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/tokens/recall - Retrigger chime and announcement alert for current token
router.post('/recall', protect, async (req, res) => {
  try {
    const departmentCode = req.body.departmentCode || req.body.department || req.user.department || 'citizenship';
    const counterNumber = Number(req.body.counterNumber || req.body.counter || (departmentCode === 'nid' ? 4 : 1));

    const dept = await Department.findOne({ code: departmentCode });
    if (!dept) return res.status(404).json({ error: 'Department not found' });

    const tokenString = formatTokenStr(dept.tokenPrefix, dept.currentServingToken);
    const tokenStringNe = `${dept.tokenPrefixNe}-${toNeDigits(String(dept.currentServingToken).padStart(3, '0'))}`;

    await Token.updateOne(
      { departmentCode, tokenNumber: dept.currentServingToken },
      { $set: { status: 'RECALLED' } }
    );

    const log = await AuditLog.create({
      departmentCode,
      counterNumber,
      officerName: req.user?.name?.en || 'K. Bhusal',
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
      counterNumber,
      roomNumber: departmentCode === 'nid' ? '104' : '102',
      recall: true
    };

    const io = req.app.get('io');
    if (io) {
      io.emit('queue:token_called', callPayload);
      io.emit('audit:new', log);
    }

    res.json({ queue: formatted, call: callPayload });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/tokens/complete - Mark token as served
router.post('/complete', protect, async (req, res) => {
  try {
    const departmentCode = req.body.departmentCode || req.body.department || req.user.department || 'citizenship';
    const dept = await Department.findOne({ code: departmentCode });
    if (!dept) return res.status(404).json({ error: 'Department not found' });

    const tokenString = formatTokenStr(dept.tokenPrefix, dept.currentServingToken);
    const tokenStringNe = `${dept.tokenPrefixNe}-${toNeDigits(String(dept.currentServingToken).padStart(3, '0'))}`;

    await Token.updateOne(
      { departmentCode, tokenNumber: dept.currentServingToken },
      { $set: { status: 'COMPLETED', completedAt: new Date() } }
    );

    const log = await AuditLog.create({
      departmentCode,
      counterNumber: departmentCode === 'nid' ? 4 : 1,
      officerName: req.user?.name?.en || 'K. Bhusal',
      action: 'COMPLETE_TOKEN',
      tokenString,
      details: `[${departmentCode === 'nid' ? 'National ID' : 'Citizenship'}] Completed token ${tokenString}`,
      detailsNe: `[${departmentCode === 'nid' ? 'राष्ट्रिय परिचयपत्र' : 'नागरिकता'}] टोकन सम्पन्न ${tokenStringNe}`
    });

    const io = req.app.get('io');
    if (io) io.emit('audit:new', log);

    res.json({ queue: formatDepartment(dept) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/tokens/skip - Mark citizen as no-show/abandoned
router.post('/skip', protect, async (req, res) => {
  try {
    const departmentCode = req.body.departmentCode || req.body.department || req.user.department || 'citizenship';
    const dept = await Department.findOne({ code: departmentCode });
    if (!dept) return res.status(404).json({ error: 'Department not found' });

    const tokenString = formatTokenStr(dept.tokenPrefix, dept.currentServingToken);
    const tokenStringNe = `${dept.tokenPrefixNe}-${toNeDigits(String(dept.currentServingToken).padStart(3, '0'))}`;

    await Token.updateOne(
      { departmentCode, tokenNumber: dept.currentServingToken },
      { $set: { status: 'SKIPPED', completedAt: new Date() } }
    );

    const log = await AuditLog.create({
      departmentCode,
      counterNumber: departmentCode === 'nid' ? 4 : 1,
      officerName: req.user?.name?.en || 'K. Bhusal',
      action: 'SKIP_TOKEN',
      tokenString,
      details: `[${departmentCode === 'nid' ? 'National ID' : 'Citizenship'}] Marked no-show ${tokenString}`,
      detailsNe: `[${departmentCode === 'nid' ? 'राष्ट्रिय परिचयपत्र' : 'नागरिकता'}] अनुपस्थित ${tokenStringNe}`
    });

    const io = req.app.get('io');
    if (io) io.emit('audit:new', log);

    res.json({ queue: formatDepartment(dept) });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/tokens/override - Manual override for serving token, latest token, and crowd level
router.post('/override', protect, async (req, res) => {
  try {
    const departmentCode = req.body.departmentCode || req.body.department || req.user.department || 'citizenship';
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
    if (['low', 'moderate', 'high', 'veryhigh'].includes(req.body.crowdLevel)) {
      dept.crowdLevel = req.body.crowdLevel;
      dept.isCrowdManualOverride = true;
    }

    await dept.save();
    const formatted = formatDepartment(dept);

    const log = await AuditLog.create({
      departmentCode,
      counterNumber: departmentCode === 'nid' ? 4 : 1,
      officerName: req.user?.name?.en || 'K. Bhusal',
      action: 'MANUAL_OVERRIDE',
      tokenString: formatted.serving,
      details: `[${departmentCode === 'nid' ? 'National ID' : 'Citizenship'}] Queue status saved manually (serving ${formatted.serving}, latest ${formatted.latest}, crowd ${formatted.crowdLevel})`,
      detailsNe: `[${departmentCode === 'nid' ? 'राष्ट्रिय परिचयपत्र' : 'नागरिकता'}] लाम स्थिति म्यानुअल रूपमा सुरक्षित (${formatted.servingNe})`
    });

    const io = req.app.get('io');
    if (io) {
      io.emit('queue:telemetry_updated', formatted);
      io.emit('audit:new', log);
    }

    res.json({ queue: formatted });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
