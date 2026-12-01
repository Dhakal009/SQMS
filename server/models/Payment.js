const mongoose = require('mongoose');

// Payment Ledger Schema (eSewa UAT / Demo / Counter reconciliation)
const paymentSchema = new mongoose.Schema({
  transactionUuid: { type: String, required: true, unique: true },
  tokenId: { type: mongoose.Schema.Types.ObjectId, ref: 'Token', required: false },
  tokenString: { type: String, default: '' },
  bookingCode: { type: String, default: '' },
  payerName: { type: String, default: '' },
  payerPhone: { type: String, default: '' },
  departmentCode: { type: String, required: true },
  category: { type: String, required: true },
  amountNpr: { type: Number, required: true, min: 0 },
  feeType: {
    type: String,
    enum: ['FREE', 'STAMP', 'SERVICE_FEE', 'VERIFY'],
    default: 'SERVICE_FEE'
  },
  provider: {
    type: String,
    enum: ['ESEWA_UAT', 'DEMO', 'COUNTER'],
    default: 'DEMO'
  },
  status: {
    type: String,
    enum: ['INITIATED', 'PAID', 'FAILED'],
    default: 'INITIATED'
  },
  gatewayRefId: { type: String, default: '' },
  verifiedAt: { type: Date }
}, { timestamps: true });

paymentSchema.index({ tokenId: 1, status: 1 });
paymentSchema.index({ departmentCode: 1, createdAt: -1 });

module.exports = mongoose.model('Payment', paymentSchema);
