const mongoose = require('mongoose');

// 4.2 Token Lifecycle Record Schema
const tokenSchema = new mongoose.Schema({
  departmentCode: { type: String, required: true, ref: 'Department' },
  tokenNumber: { type: Number, required: true },
  tokenString: { type: String, required: true },   // e.g., 'C-105'
  tokenStringNe: { type: String, required: true }, // e.g., 'च-१०५'
  category: {
    type: String,
    enum: [
      'bydescent',
      'naturalized',
      'bybirth',
      'duplicate',
      'marriage',
      'nrn',
      'honorary',
      'both_lost',
      'nid',
      'nid_duplicate',
      'nid_general',
      'priority_senior'
    ],
    default: 'bydescent'
  },
  status: {
    type: String,
    enum: ['WAITING', 'SERVING', 'COMPLETED', 'RECALLED', 'SKIPPED', 'CANCELLED', 'EXPIRED'],
    default: 'WAITING'
  },
  source: {
    type: String,
    enum: ['WALK_IN', 'ONLINE'],
    default: 'WALK_IN'
  },
  dayKey: { type: String, default: () => new Date().toISOString().slice(0, 10) },
  bookedDayKey: { type: String, default: '' },
  bookedAt: { type: Date },
  bookingCode: { type: String, default: '' },
  preferredTimeSlot: { type: String, default: '' },
  citizenName: { type: String, default: '' },
  citizenPhone: { type: String, default: '' },
  checkedIn: { type: Boolean, default: true },
  checkedInAt: { type: Date },
  estimatedWaitMinutesAtBooking: { type: Number },
  suggestedArrivalAt: { type: Date },
  paymentStatus: {
    type: String,
    enum: ['FREE', 'UNPAID', 'PENDING', 'PAID'],
    default: 'FREE'
  },
  payableAmountNpr: { type: Number, default: 0 },
  paymentMethod: {
    type: String,
    enum: ['NONE', 'COUNTER', 'ESEWA', 'DEMO'],
    default: 'NONE'
  },
  paymentRef: { type: String, default: '' },
  counterServedAt: { type: Number },
  officerServedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  issuedAt: { type: Date, default: Date.now },
  expiresAt: { type: Date },
  expiredAt: { type: Date },
  calledAt: { type: Date },
  completedAt: { type: Date },
  waitTimeSeconds: { type: Number }
}, { timestamps: true });

tokenSchema.index({ departmentCode: 1, tokenNumber: 1 });
tokenSchema.index({ status: 1, departmentCode: 1 });
tokenSchema.index({ departmentCode: 1, createdAt: -1 });
tokenSchema.index({ dayKey: 1, departmentCode: 1, source: 1 });
tokenSchema.index({ dayKey: 1, citizenPhone: 1, status: 1 });
tokenSchema.index({ bookedDayKey: 1, citizenPhone: 1, status: 1 });
tokenSchema.index({ bookingCode: 1 });
tokenSchema.index({ source: 1, status: 1, checkedIn: 1, expiresAt: 1 });

module.exports = mongoose.model('Token', tokenSchema);
