const express = require('express');
const Department = require('../models/Department');
const AuditLog = require('../models/AuditLog');
const { protect } = require('../middleware/auth');

const router = express.Router();

const NE_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];
function toNeDigits(str) {
  return String(str).replace(/\d/g, (d) => NE_DIGITS[d]);
}

function formatTokenStr(prefix, num) {
  return `${prefix}-${String(Math.max(0, num)).padStart(3, '0')}`;
}

function formatDepartment(dept) {
  const d = dept.toObject ? dept.toObject() : dept;
  const servingStr = formatTokenStr(d.tokenPrefix, d.currentServingToken);
  const latestStr = formatTokenStr(d.tokenPrefix, d.latestIssuedToken);
  const servingNe = `${d.tokenPrefixNe}-${toNeDigits(String(Math.max(0, d.currentServingToken)).padStart(3, '0'))}`;
  const latestNe = `${d.tokenPrefixNe}-${toNeDigits(String(Math.max(0, d.latestIssuedToken)).padStart(3, '0'))}`;
  const waiting = Math.max(0, d.latestIssuedToken - d.currentServingToken);
  const openCounters = (d.counters || []).filter((c) => c.status === 'OPEN').length || 1;
  const estimatedWaitMinutes = Math.ceil((waiting * (d.estimatedWaitMinutesPerPerson || 4)) / openCounters);

  return {
    ...d,
    serving: servingStr,
    latest: latestStr,
    servingNe,
    latestNe,
    waiting,
    estimatedWaitMinutes
  };
}

// GET /api/departments - Fetch all departments
router.get('/', async (req, res) => {
  try {
    const depts = await Department.find().sort({ code: 1 });
    res.json(depts.map(formatDepartment));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/departments/:code - Fetch live queue telemetry for 'citizenship' or 'nid'
router.get('/:code', async (req, res) => {
  try {
    const dept = await Department.findOne({ code: req.params.code });
    if (!dept) return res.status(404).json({ error: 'Department not found' });
    res.json(formatDepartment(dept));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/departments/:code/counters/:number - Update counter status or settings
router.patch('/:code/counters/:number', protect, async (req, res) => {
  try {
    const dept = await Department.findOne({ code: req.params.code });
    if (!dept) return res.status(404).json({ error: 'Department not found' });

    const counterNum = Number(req.params.number);
    const counter = dept.counters.find((c) => c.counterNumber === counterNum);
    if (!counter) return res.status(404).json({ error: 'Counter not found' });

    if (req.body.status && ['OPEN', 'ON_BREAK', 'CLOSED'].includes(req.body.status)) {
      counter.status = req.body.status;
    }
    if (req.body.isSeniorPriority !== undefined) {
      counter.isSeniorPriority = Boolean(req.body.isSeniorPriority);
    }

    dept.markModified('counters');
    await dept.save();

    const formatted = formatDepartment(dept);
    const io = req.app.get('io');
    if (io) io.emit('queue:telemetry_updated', formatted);

    const log = await AuditLog.create({
      departmentCode: dept.code,
      counterNumber: counterNum,
      officerName: req.user?.name?.en || 'Officer',
      action: 'MANUAL_OVERRIDE',
      tokenString: formatted.serving,
      details: `[${dept.code === 'nid' ? 'National ID' : 'Citizenship'}] Counter ${counterNum} set to ${counter.status}`,
      detailsNe: `[${dept.code === 'nid' ? 'राष्ट्रिय परिचयपत्र' : 'नागरिकता'}] काउन्टर ${counterNum} — ${counter.status}`
    });
    if (io) io.emit('audit:new', log);

    res.json(formatted);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/departments/:code/settings - Update department wait time & notice
router.patch('/:code/settings', protect, async (req, res) => {
  try {
    const dept = await Department.findOne({ code: req.params.code });
    if (!dept) return res.status(404).json({ error: 'Department not found' });

    if (req.body.estimatedWaitMinutesPerPerson) {
      dept.estimatedWaitMinutesPerPerson = Number(req.body.estimatedWaitMinutesPerPerson);
    }
    if (req.body.activeNotice) {
      dept.activeNotice = {
        en: req.body.activeNotice.en ?? dept.activeNotice.en,
        ne: req.body.activeNotice.ne ?? dept.activeNotice.ne
      };
    }
    if (req.body.deskStatus && req.body.counterNumber) {
      const c = dept.counters.find((x) => x.counterNumber === Number(req.body.counterNumber));
      if (c) c.status = req.body.deskStatus;
      dept.markModified('counters');
    }

    await dept.save();
    const formatted = formatDepartment(dept);
    const io = req.app.get('io');
    if (io) io.emit('queue:telemetry_updated', formatted);

    res.json(formatted);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = { router, formatDepartment, formatTokenStr, toNeDigits };
