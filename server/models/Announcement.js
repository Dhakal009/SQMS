const mongoose = require('mongoose');

// 4.5 Announcements & Circulars Schema
const announcementSchema = new mongoose.Schema({
  dispatchNo: { type: String, default: 'च.नं. २०८३/८४-१४२' },
  title: {
    en: { type: String, required: true },
    ne: { type: String, required: true }
  },
  body: {
    en: { type: String, required: true },
    ne: { type: String, required: true }
  },
  priority: { type: String, enum: ['ROUTINE', 'URGENT', 'CRITICAL'], default: 'ROUTINE' },
  targetDepartment: { type: String, default: 'all' }, // 'all', 'citizenship', 'nid'
  isActive: { type: Boolean, default: true },
  publishedAt: { type: Date, default: Date.now },
  expiresAt: { type: Date },
  publishedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  signatoryName: { type: String, default: 'K. Bhusal' }
}, { timestamps: true });

module.exports = mongoose.model('Announcement', announcementSchema);
