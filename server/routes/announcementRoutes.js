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

    const ann = await Announcement.create({
      dispatchNo: req.body.dispatchNo || 'च.नं. २०८३/८४-१४२',
      title: {
        en: titleEn,
        ne: req.body.title?.ne || titleEn
      },
      body: {
        en: bodyEn,
        ne: req.body.body?.ne || bodyEn
      },
      priority: req.body.priority || 'URGENT',
      targetDepartment: req.body.targetDepartment || req.body.department || 'all',
      isActive: true,
      signatoryName: req.user?.name?.en || 'K. Bhusal'
    });

    const io = req.app.get('io');
    if (io) io.emit('announcement:new', ann);

    await AuditLog.create({
      departmentCode: req.user?.department || 'citizenship',
      counterNumber: 1,
      officerName: req.user?.name?.en || 'K. Bhusal',
      action: 'UPDATE_NOTICE',
      details: `Published notice: ${ann.title.en}`,
      detailsNe: `सूचना प्रकाशित: ${ann.title.ne}`
    });

    res.status(201).json(ann);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/announcements/:id - Remove an announcement
router.delete('/:id', protect, async (req, res) => {
  try {
    await Announcement.findByIdAndDelete(req.params.id);
    const io = req.app.get('io');
    if (io) io.emit('announcement:deleted', { id: req.params.id });
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
