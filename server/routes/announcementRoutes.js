const express = require('express');
const Announcement = require('../models/Announcement');
const AuditLog = require('../models/AuditLog');
const { protect } = require('../middleware/auth');

const router = express.Router();

// GET /api/announcements - Fetch active announcements
router.get('/', async (req, res) => {
  try {
    const filter = { isActive: true };
    if (req.query.department && req.query.department !== 'all') {
      filter.targetDepartment = { $in: ['all', req.query.department] };
    }
    const list = await Announcement.find(filter).sort({ createdAt: -1 }).limit(30);
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/announcements - Create and publish bilingual announcement
router.post('/', protect, async (req, res) => {
  try {
    const titleEn = String(req.body.title?.en || req.body.headline || '').trim();
    const bodyEn = String(req.body.body?.en || req.body.content || '').trim();
    if (!titleEn || !bodyEn) {
      return res.status(400).json({ error: 'Headline and content are required.' });
    }

    const targetDepartment = req.body.targetDepartment || req.body.department || req.user?.department || 'citizenship';
    if (!['all', 'citizenship', 'nid'].includes(targetDepartment)) {
      return res.status(400).json({ error: 'Invalid target department.' });
    }

    if (req.user?.role !== 'SUPERVISOR') {
      if (targetDepartment === 'all') {
        return res.status(403).json({ error: 'Only supervisors can publish office-wide notices.' });
      }
      const allowed = Array.isArray(req.user?.departments) && req.user.departments.length > 0
        ? req.user.departments
        : [req.user?.department];
      if (!allowed.includes(targetDepartment) || (req.user?.department && req.user.department !== targetDepartment)) {
        return res.status(403).json({ error: 'You are not authorized to publish notices for this division.' });
      }
    }

    const priority = ['ROUTINE', 'URGENT', 'CRITICAL'].includes(req.body.priority)
      ? req.body.priority
      : 'ROUTINE';

    const providedDispatch = String(req.body.dispatchNo || '').trim();
    const seq = (await Announcement.countDocuments()) + 1;
    const dispatchNo = providedDispatch || `DAO-${new Date().getFullYear()}-${String(seq).padStart(3, '0')}`;

    const ann = await Announcement.create({
      dispatchNo,
      title: {
        en: titleEn,
        ne: String(req.body.title?.ne || '').trim() || titleEn
      },
      body: {
        en: bodyEn,
        ne: String(req.body.body?.ne || '').trim() || bodyEn
      },
      priority,
      targetDepartment,
      isActive: true,
      publishedBy: req.user?.id,
      signatoryName: req.user?.name?.en || req.user?.username || 'Officer'
    });

    const auditDept = ann.targetDepartment === 'nid'
      ? 'nid'
      : ann.targetDepartment === 'citizenship'
      ? 'citizenship'
      : (req.user?.department || 'citizenship');

    const log = await AuditLog.create({
      departmentCode: auditDept,
      counterNumber: req.user?.desk || (auditDept === 'nid' ? 4 : 1),
      performedBy: req.user?.id,
      officerName: req.user?.name?.en || req.user?.username || 'Officer',
      action: 'UPDATE_NOTICE',
      details: `Published notice (${ann.priority}, ${ann.targetDepartment}): ${ann.title.en}`,
      detailsNe: `सूचना प्रकाशित (${ann.priority}): ${ann.title.ne}`
    });

    const io = req.app.get('io');
    if (io) {
      if (ann.targetDepartment === 'all') {
        io.to('citizenship').to('nid').to('admin_global').emit('announcement:new', ann);
      } else {
        io.to(ann.targetDepartment).to('admin_global').emit('announcement:new', ann);
      }
      io.to('admin_global').emit('audit:new', log);
    }

    res.status(201).json(ann);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/announcements/:id - Remove an announcement
router.delete('/:id', protect, async (req, res) => {
  try {
    const ann = await Announcement.findById(req.params.id);
    if (!ann) {
      return res.status(404).json({ error: 'Announcement not found' });
    }

    if (req.user?.role !== 'SUPERVISOR') {
      if (ann.targetDepartment === 'all') {
        return res.status(403).json({ error: 'Only supervisors can delete office-wide notices.' });
      }
      if (req.user?.department && req.user.department !== ann.targetDepartment) {
        return res.status(403).json({ error: 'You are not authorized to delete notices for this division.' });
      }
    }

    await Announcement.findByIdAndDelete(req.params.id);

    const auditDept = ann.targetDepartment === 'nid'
      ? 'nid'
      : ann.targetDepartment === 'citizenship'
      ? 'citizenship'
      : (req.user?.department || 'citizenship');

    const log = await AuditLog.create({
      departmentCode: auditDept,
      counterNumber: req.user?.desk || (auditDept === 'nid' ? 4 : 1),
      performedBy: req.user?.id,
      officerName: req.user?.name?.en || req.user?.username || 'Officer',
      action: 'DELETE_NOTICE',
      details: `Deleted notice: ${ann.title?.en || req.params.id}`,
      detailsNe: `सूचना हटाइयो: ${ann.title?.ne || ann.title?.en || req.params.id}`
    });

    const io = req.app.get('io');
    if (io) {
      if (ann.targetDepartment === 'all') {
        io.to('citizenship').to('nid').to('admin_global').emit('announcement:deleted', { id: req.params.id });
      } else {
        io.to(ann.targetDepartment).to('admin_global').emit('announcement:deleted', { id: req.params.id });
      }
      io.to('admin_global').emit('audit:new', log);
    }

    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
