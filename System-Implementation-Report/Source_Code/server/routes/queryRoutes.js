const express = require('express');
const crypto = require('crypto');
const Inquiry = require('../models/Inquiry');
const AuditLog = require('../models/AuditLog');
const { protect } = require('../middleware/auth');

const router = express.Router();

function sanitizePublicInquiry(doc) {
  const obj = doc && typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  delete obj.contactNumber;
  return obj;
}

// GET /api/queries/public - Publicly visible Q&A threads (public_form only, no contactNumber)
router.get('/public', async (req, res) => {
  try {
    const filter = { channel: 'public_form' };
    if (req.query.department) filter.departmentCode = req.query.department;
    if (req.query.status) filter.status = req.query.status;

    const list = await Inquiry.find(filter)
      .select('-contactNumber')
      .sort({ createdAt: -1 })
      .limit(50);
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/queries/track/:ticketId - Public ticket tracking lookup (omits contactNumber)
router.get('/track/:ticketId', async (req, res) => {
  try {
    const inquiry = await Inquiry.findOne({ ticketId: req.params.ticketId }).select('-contactNumber');
    if (!inquiry) return res.status(404).json({ error: 'Inquiry ticket not found' });
    res.json(inquiry);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/queries - Officer inbox (all channels, scoped by division for non-supervisors)
router.get('/', protect, async (req, res) => {
  try {
    const filter = {};
    if (req.user?.role !== 'SUPERVISOR') {
      if (req.query.department && req.query.department !== req.user?.department) {
        return res.status(403).json({ error: 'You are not authorized to view inquiries for this division.' });
      }
      filter.departmentCode = req.user?.department;
    } else if (req.query.department) {
      filter.departmentCode = req.query.department;
    }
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

    const channel = req.body.channel === 'ai_chat' ? 'ai_chat' : 'public_form';
    const departmentCode = req.body.departmentCode || req.body.department || 'citizenship';
    const category = req.body.category || (departmentCode === 'nid' ? 'nid' : 'bydescent');

    let inquiry = null;
    for (let attempt = 0; attempt < 5; attempt++) {
      const ticketId = attempt < 4
        ? `DAO-${crypto.randomInt(1000, 10000)}`
        : `DAO-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      try {
        inquiry = await Inquiry.create({
          ticketId,
          citizenName,
          contactNumber: req.body.contactNumber || '',
          queryText,
          channel,
          departmentCode,
          category,
          status: 'PENDING'
        });
        break;
      } catch (err) {
        if (err?.code !== 11000 || attempt === 4) throw err;
      }
    }

    const io = req.app.get('io');
    if (io) {
      io.to('admin_global').emit('inquiry:new', inquiry);
      if (inquiry.channel === 'public_form') {
        io.to(inquiry.departmentCode).except('admin_global').emit('inquiry:new', sanitizePublicInquiry(inquiry));
      }
    }

    res.status(201).json(sanitizePublicInquiry(inquiry));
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

    const existing = await Inquiry.findOne({ ticketId: req.params.ticketId });
    if (!existing) return res.status(404).json({ error: 'Inquiry ticket not found' });

    if (req.user?.role !== 'SUPERVISOR' && existing.departmentCode !== req.user?.department) {
      return res.status(403).json({ error: 'You are not authorized to reply to inquiries for this division.' });
    }

    existing.status = 'ANSWERED';
    existing.officerReply = {
      replyText,
      repliedAt: new Date(),
      repliedBy: req.user?.id,
      officerName: req.user?.name?.en || req.user?.username || 'Information Officer'
    };
    const inquiry = await existing.save();

    const log = await AuditLog.create({
      departmentCode: inquiry.departmentCode,
      counterNumber: req.user?.desk || (inquiry.departmentCode === 'nid' ? 4 : 1),
      performedBy: req.user?.id,
      officerName: req.user?.name?.en || req.user?.username || 'Officer',
      action: 'INQUIRY_REPLY',
      details: `Replied to citizen inquiry ${inquiry.ticketId}`,
      detailsNe: `नागरिक प्रश्न ${inquiry.ticketId} को जवाफ पठाइयो`
    });

    const io = req.app.get('io');
    if (io) {
      io.to('admin_global').emit('inquiry:updated', inquiry);
      if (inquiry.channel === 'public_form') {
        io.to(inquiry.departmentCode).except('admin_global').emit('inquiry:updated', sanitizePublicInquiry(inquiry));
      }
      io.to('admin_global').emit('audit:new', log);
    }

    res.json(inquiry);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
