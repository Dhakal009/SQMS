const express = require('express');
const Inquiry = require('../models/Inquiry');
const AuditLog = require('../models/AuditLog');
const { protect } = require('../middleware/auth');

const router = express.Router();

// GET /api/queries - Fetch citizen inquiries (supports ?department=citizenship&status=PENDING)
router.get('/', async (req, res) => {
  try {
    const filter = {};
    if (req.query.department) filter.departmentCode = req.query.department;
    if (req.query.status) filter.status = req.query.status;

    const list = await Inquiry.find(filter).sort({ createdAt: -1 }).limit(50);
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/queries - Submit a public query or AI chatbot escalation
router.post('/', async (req, res) => {
  try {
    const citizenName = String(req.body.citizenName || req.body.author || 'Anonymous Citizen').trim() || 'Anonymous Citizen';
    const queryText = String(req.body.queryText || req.body.text || '').trim();
    if (!queryText) {
      return res.status(400).json({ error: 'Please enter your question.' });
    }

    const ticketId = 'DAO-' + Math.floor(1000 + Math.random() * 9000);
    const inquiry = await Inquiry.create({
      ticketId,
      citizenName,
      contactNumber: req.body.contactNumber || '',
      queryText,
      channel: req.body.channel === 'ai_chat' ? 'ai_chat' : 'public_form',
      departmentCode: req.body.departmentCode || req.body.department || 'citizenship',
      category: req.body.category || 'bydescent',
      status: 'PENDING'
    });

    const io = req.app.get('io');
    if (io) io.emit('inquiry:new', inquiry);

    res.status(201).json(inquiry);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/queries/:ticketId/reply - Submit officer's reply to citizen inquiry
router.put('/:ticketId/reply', protect, async (req, res) => {
  try {
    const replyText = String(req.body.replyText || req.body.reply || '').trim();
    if (!replyText) {
      return res.status(400).json({ error: 'Reply text cannot be empty.' });
    }

    const inquiry = await Inquiry.findOneAndUpdate(
      { ticketId: req.params.ticketId },
      {
        status: 'ANSWERED',
        officerReply: {
          replyText,
          repliedAt: new Date(),
          officerName: req.user?.name?.en || 'Information Officer'
        }
      },
      { new: true }
    );

    if (!inquiry) return res.status(404).json({ error: 'Inquiry ticket not found' });

    const io = req.app.get('io');
    if (io) io.emit('inquiry:updated', inquiry);

    await AuditLog.create({
      departmentCode: inquiry.departmentCode,
      counterNumber: inquiry.departmentCode === 'nid' ? 4 : 1,
      officerName: req.user?.name?.en || 'K. Bhusal',
      action: 'MANUAL_OVERRIDE',
      details: `Replied to citizen inquiry ${inquiry.ticketId}`,
      detailsNe: `नागरिक प्रश्न ${inquiry.ticketId} को जवाफ पठाइयो`
    });

    res.json(inquiry);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
