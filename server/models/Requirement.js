const mongoose = require('mongoose');

// 4.3 Checklist & Citizen Charter Schema
const requirementSchema = new mongoose.Schema({
  departmentCode: { type: String, required: true },
  categoryKey: { type: String, required: true, unique: true }, // 'bydescent', 'naturalized', etc.
  categoryTitle: {
    en: { type: String, required: true },
    ne: { type: String, required: true }
  },
  complianceNote: {
    en: { type: String, required: true },
    ne: { type: String, required: true }
  },
  documents: [{
    id: String,
    en: { type: String, required: true },
    ne: { type: String, required: true },
    url: { type: String, default: '' },
    isMandatory: { type: Boolean, default: true },
    originalRequired: { type: Boolean, default: true },
    photocopiesRequired: { type: Number, default: 1 }
  }],
  feeNpr: { type: Number, default: 0 },
  feeType: {
    type: String,
    enum: ['FREE', 'STAMP', 'SERVICE_FEE', 'VERIFY'],
    default: 'FREE'
  },
  feeNote: {
    en: { type: String, default: '' },
    ne: { type: String, default: '' }
  },
  isInformationalOnly: { type: Boolean, default: false },
  turnaroundTimeSla: { type: String, default: 'Same Day' }
}, { timestamps: true });

module.exports = mongoose.model('Requirement', requirementSchema);
