const mongoose = require('mongoose');

// Officer & Supervisor User Account Schema
const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  name: {
    en: { type: String, default: 'Khimraj Bhusal' },
    ne: { type: String, default: 'खिमराज भुसाल' }
  },
  role: { type: String, enum: ['OFFICER', 'SUPERVISOR'], default: 'SUPERVISOR' },
  employeeId: { type: String, default: '' },
  designation: {
    en: { type: String, default: '' },
    ne: { type: String, default: '' }
  },
  departments: { type: [String], default: ['citizenship', 'nid'] },
  desk: { type: Number, default: 1 },
  room: { type: String, default: '102' }
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
