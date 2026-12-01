const express = require('express');
const Requirement = require('../models/Requirement');
const AuditLog = require('../models/AuditLog');
const { protect, requireRole } = require('../middleware/auth');

const router = express.Router();

// GET /api/requirements - Retrieve all document checklists (or filter by ?department=citizenship)
router.get('/', async (req, res) => {
  try {
    const filter = req.query.department ? { departmentCode: req.query.department } : {};
    const list = await Requirement.find(filter);
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/requirements/:category - Retrieve document checklist for selected service category
router.get('/:category', async (req, res) => {
  try {
    const reqDoc = await Requirement.findOne({ categoryKey: req.params.category });
    if (!reqDoc) return res.status(404).json({ error: 'Checklist not found' });
    res.json(reqDoc);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/requirements/:category - Update Citizen Charter document checklist, fee & SLA
router.put('/:category', protect, requireRole('SUPERVISOR'), async (req, res) => {
  try {
    const reqDoc = await Requirement.findOne({ categoryKey: req.params.category });
    if (!reqDoc) return res.status(404).json({ error: 'Checklist not found' });

    if (Array.isArray(req.body.documents)) {
      reqDoc.documents = req.body.documents;
    }
    if (req.body.feeNpr !== undefined) {
      reqDoc.feeNpr = Math.max(0, Number(req.body.feeNpr) || 0);
    }
    if (req.body.feeType && ['FREE', 'STAMP', 'SERVICE_FEE', 'VERIFY'].includes(req.body.feeType)) {
      reqDoc.feeType = req.body.feeType;
    }
    if (req.body.feeNote !== undefined) {
      reqDoc.feeNote = {
        en: req.body.feeNote?.en ?? reqDoc.feeNote?.en ?? '',
        ne: req.body.feeNote?.ne ?? reqDoc.feeNote?.ne ?? ''
      };
    }
    if (req.body.turnaroundTimeSla !== undefined) {
      reqDoc.turnaroundTimeSla = String(req.body.turnaroundTimeSla);
    }

    await reqDoc.save();

    const log = await AuditLog.create({
      departmentCode: reqDoc.departmentCode,
      counterNumber: req.user?.desk || (reqDoc.departmentCode === 'nid' ? 4 : 1),
      performedBy: req.user?.id,
      officerName: req.user?.name?.en || req.user?.username || 'Supervisor',
      action: 'REQUIREMENT_UPDATE',
      details: `Updated Citizen Charter: ${reqDoc.categoryTitle.en}`,
      detailsNe: `नागरिक बडापत्र अद्यावधिक: ${reqDoc.categoryTitle.ne}`
    });

    const io = req.app.get('io');
    if (io) {
      io.to(reqDoc.departmentCode).to('admin_global').emit('requirement:updated', reqDoc);
      io.to('admin_global').emit('audit:new', log);
    }

    res.json(reqDoc);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
