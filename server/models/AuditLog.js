const mongoose = require('mongoose');

// 4.6 Audit Trail Log Schema
const auditLogSchema = new mongoose.Schema({
  timestamp: { type: Date, default: Date.now },
  departmentCode: { type: String, required: true },
  counterNumber: { type: Number, default: 1 },
  performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  officerName: { type: String, default: 'K. Bhusal' },
  action: {
    type: String,
    enum: [
      'CALL_NEXT',
      'RECALL',
      'ISSUE_TOKEN',
      'BOOK_ONLINE',
      'CHECK_IN',
      'CANCEL_TOKEN',
      'EXPIRE_TOKEN',
      'PAYMENT_VERIFIED',
      'COMPLETE_TOKEN',
      'SKIP_TOKEN',
      'TRANSFER_TOKEN',
      'MANUAL_OVERRIDE',
      'UPDATE_NOTICE',
      'DELETE_NOTICE',
      'COUNTER_UPDATE',
      'REQUIREMENT_UPDATE',
      'INQUIRY_REPLY',
      'LOGIN',
      'PASSWORD_RESET'
    ],
    required: true
  },
  tokenString: { type: String, default: '' },
  details: { type: String, default: '' },
  detailsNe: { type: String, default: '' }
}, { timestamps: true });

module.exports = mongoose.model('AuditLog', auditLogSchema);
