const express = require('express');
const Department = require('../models/Department');
const AuditLog = require('../models/AuditLog');
const { protect, requireDepartmentAccess } = require('../middleware/auth');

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
  const openCounters = (d.counters || []).filter((c) => c.status === 'OPEN').length;
  const estimatedWaitMinutes = openCounters > 0
    ? Math.ceil((waiting * (d.estimatedWaitMinutesPerPerson || 4)) / openCounters)
    : null;

  return {
    ...d,
    serving: servingStr,
    latest: latestStr,
    servingNe,
    latestNe,
    waiting,
    openCounters,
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
router.patch('/:code/counters/:number', protect, requireDepartmentAccess((req) => req.params.code), async (req, res) => {
  try {
    const dept = await Department.findOne({ code: req.params.code });
    if (!dept) return res.status(404).json({ error: 'Department not found' });

    const counterNum = Number(req.params.number);
    const counter = dept.counters.find((c) => c.counterNumber === counterNum);
    if (!counter) return res.status(404).json({ error: 'Counter not found' });

    const changes = [];
    const changesNe = [];
    if (req.body.status && ['OPEN', 'ON_BREAK', 'CLOSED'].includes(req.body.status)) {
      counter.status = req.body.status;
      changes.push(`status ${counter.status}`);
      changesNe.push(`स्थिति ${counter.status}`);
    }
    if (req.body.isSeniorPriority !== undefined) {
      counter.isSeniorPriority = Boolean(req.body.isSeniorPriority);
      changes.push(`priority ${counter.isSeniorPriority ? 'ON' : 'OFF'}`);
      changesNe.push(`प्राथमिकता ${counter.isSeniorPriority ? 'सक्रिय' : 'बन्द'}`);
    }

    dept.markModified('counters');
    await dept.save();

    const formatted = formatDepartment(dept);
    const io = req.app.get('io');
    if (io) io.to(dept.code).to('admin_global').emit('queue:telemetry_updated', formatted);

    const deptLabel = dept.code === 'nid' ? 'National ID' : 'Citizenship';
    const deptLabelNe = dept.code === 'nid' ? 'राष्ट्रिय परिचयपत्र' : 'नागरिकता';
    const summaryEn = changes.length ? changes.join(', ') : `status ${counter.status}`;
    const summaryNe = changesNe.length ? changesNe.join(', ') : `स्थिति ${counter.status}`;

    const log = await AuditLog.create({
      departmentCode: dept.code,
      counterNumber: counterNum,
      performedBy: req.user?.id,
      officerName: req.user?.name?.en || req.user?.username || 'Officer',
      action: 'COUNTER_UPDATE',
      tokenString: formatted.serving,
      details: `[${deptLabel}] Counter ${counterNum} updated (${summaryEn})`,
      detailsNe: `[${deptLabelNe}] काउन्टर ${counterNum} अद्यावधिक (${summaryNe})`
    });
    if (io) io.to('admin_global').emit('audit:new', log);

    res.json(formatted);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/departments/:code/settings - Update department wait time & notice
router.patch('/:code/settings', protect, requireDepartmentAccess((req) => req.params.code), async (req, res) => {
  try {
    const dept = await Department.findOne({ code: req.params.code });
    if (!dept) return res.status(404).json({ error: 'Department not found' });

    if (req.body.estimatedWaitMinutesPerPerson !== undefined) {
      const rate = Number(req.body.estimatedWaitMinutesPerPerson);
      if (Number.isFinite(rate) && rate >= 1) {
        dept.estimatedWaitMinutesPerPerson = rate;
      }
    }
    if (req.body.activeNotice !== undefined) {
      dept.activeNotice = {
        en: req.body.activeNotice?.en ?? '',
        ne: req.body.activeNotice?.ne ?? ''
      };
    }
    if (req.body.deskStatus && ['OPEN', 'ON_BREAK', 'CLOSED'].includes(req.body.deskStatus) && req.body.counterNumber) {
      const c = dept.counters.find((x) => x.counterNumber === Number(req.body.counterNumber));
      if (c) c.status = req.body.deskStatus;
      dept.markModified('counters');
    }

    await dept.save();
    const formatted = formatDepartment(dept);
    const io = req.app.get('io');
    if (io) io.to(dept.code).to('admin_global').emit('queue:telemetry_updated', formatted);

    const log = await AuditLog.create({
      departmentCode: dept.code,
      counterNumber: Number(req.body.counterNumber || req.user?.desk || (dept.code === 'nid' ? 4 : 1)),
      performedBy: req.user?.id,
      officerName: req.user?.name?.en || req.user?.username || 'Officer',
      action: 'COUNTER_UPDATE',
      tokenString: formatted.serving,
      details: `[${dept.code === 'nid' ? 'National ID' : 'Citizenship'}] Updated terminal settings & department ticker notice`,
      detailsNe: `[${dept.code === 'nid' ? 'राष्ट्रिय परिचयपत्र' : 'नागरिकता'}] टर्मिनल सेटिङ र विभागीय सूचना अद्यावधिक`
    });
    if (io) io.to('admin_global').emit('audit:new', log);

    res.json(formatted);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = { router, formatDepartment, formatTokenStr, toNeDigits };
