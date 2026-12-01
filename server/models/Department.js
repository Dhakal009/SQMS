const mongoose = require('mongoose');

// 4.1 Department & Queue Configuration Schema
const departmentSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, enum: ['citizenship', 'nid'] },
  name: {
    en: { type: String, required: true },
    ne: { type: String, required: true }
  },
  tokenPrefix: { type: String, required: true },   // 'C' or 'N'
  tokenPrefixNe: { type: String, required: true }, // 'च' or 'न'
  currentServingToken: { type: Number, default: 0 },
  latestIssuedToken: { type: Number, default: 0 },
  crowdLevel: {
    type: String,
    enum: ['low', 'moderate', 'high', 'veryhigh'],
    default: 'low'
  },
  isCrowdManualOverride: { type: Boolean, default: false },
  estimatedWaitMinutesPerPerson: { type: Number, default: 4 },
  onlineBookingEnabled: { type: Boolean, default: true },
  dailyOnlineQuota: { type: Number, default: 50 },
  arrivalBufferMinutes: { type: Number, default: 10 },
  lastCalledCounter: { type: Number, default: null },
  lastCalledRoom: { type: String, default: '' },
  activeNotice: {
    en: { type: String, default: '' },
    ne: { type: String, default: '' }
  },
  counters: [{
    counterNumber: { type: Number, required: true },
    roomNumber: { type: String, required: true },
    counterName: { type: String, required: true },
    functionNe: { type: String, default: '' },
    officerName: { type: String, default: 'Section Officer' },
    assignedOfficer: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    status: { type: String, enum: ['OPEN', 'ON_BREAK', 'CLOSED'], default: 'OPEN' },
    isSeniorPriority: { type: Boolean, default: false },
    currentToken: { type: String, default: '' },
    tokensHandled: { type: Number, default: 0 },
    avgMins: { type: String, default: '' },
    efficiency: { type: String, default: '' }
  }]
}, { timestamps: true });

module.exports = mongoose.model('Department', departmentSchema);
