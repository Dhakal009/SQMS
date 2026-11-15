const mongoose = require('mongoose');

// 4.4 Citizen Inquiries & Feedback Schema
const inquirySchema = new mongoose.Schema({
  ticketId: { type: String, required: true, unique: true }, // 'DAO-XXXX'
  citizenName: { type: String, default: 'Anonymous Citizen' },
  contactNumber: { type: String, default: '' },
  queryText: { type: String, required: true },
  channel: { type: String, enum: ['public_form', 'ai_chat', 'counter_kiosk'], default: 'public_form' },
  departmentCode: { type: String, default: 'citizenship' },
  category: { type: String, default: 'bydescent' },
  status: { type: String, enum: ['PENDING', 'ANSWERED', 'CLOSED'], default: 'PENDING' },
  officerReply: {
    replyText: { type: String, default: '' },
    repliedAt: { type: Date },
    repliedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    officerName: { type: String, default: 'Information Officer' }
  }
}, { timestamps: true });

module.exports = mongoose.model('Inquiry', inquirySchema);
