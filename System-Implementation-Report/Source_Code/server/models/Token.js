const mongoose = require('mongoose');

// 4.2 Token Lifecycle Record Schema
const tokenSchema = new mongoose.Schema({
  departmentCode: { type: String, required: true, ref: 'Department' },
  tokenNumber: { type: Number, required: true },
  tokenString: { type: String, required: true },   // e.g., 'C-105'
  tokenStringNe: { type: String, required: true }, // e.g., 'च-१०५'
  category: {
    type: String,
    enum: ['bydescent', 'naturalized', 'bybirth', 'duplicate', 'marriage', 'nrn', 'honorary', 'nid', 'nid_general', 'priority_senior'],
    default: 'bydescent'
  },
  status: {
    type: String,
    enum: ['WAITING', 'SERVING', 'COMPLETED', 'RECALLED', 'SKIPPED', 'CANCELLED'],
    default: 'WAITING'
  },
  counterServedAt: { type: Number },
  officerServedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  issuedAt: { type: Date, default: Date.now },
  calledAt: { type: Date },
  completedAt: { type: Date },
  waitTimeSeconds: { type: Number }
}, { timestamps: true });

tokenSchema.index({ departmentCode: 1, tokenNumber: 1 });
tokenSchema.index({ status: 1, departmentCode: 1 });
tokenSchema.index({ departmentCode: 1, createdAt: -1 });

module.exports = mongoose.model('Token', tokenSchema);
