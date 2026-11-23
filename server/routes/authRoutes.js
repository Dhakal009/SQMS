const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const AuditLog = require('../models/AuditLog');
const { generateToken, protect, resolveWorkstation } = require('../middleware/auth');

const router = express.Router();

// Store active Captcha codes in memory (captchaId -> { code, expiresAt })
const captchaStore = new Map();
const CAPTCHA_CHARS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
const CAPTCHA_TTL_MS = 5 * 60 * 1000;

// Store active password reset codes in memory (username -> { code, expiresAt })
const resetStore = new Map();

function purgeExpiredEntries() {
  const now = Date.now();
  for (const [key, entry] of captchaStore.entries()) {
    if (!entry || entry.expiresAt <= now) captchaStore.delete(key);
  }
  for (const [key, entry] of resetStore.entries()) {
    if (!entry || entry.expiresAt <= now) resetStore.delete(key);
  }
}

setInterval(purgeExpiredEntries, CAPTCHA_TTL_MS).unref();

// GET /api/auth/captcha - Generate a new 5-character Captcha code
router.get('/captcha', (req, res) => {
  purgeExpiredEntries();
  let code = '';
  for (let i = 0; i < 5; i++) {
    code += CAPTCHA_CHARS[crypto.randomInt(CAPTCHA_CHARS.length)];
  }
  const captchaId = crypto.randomUUID();
  captchaStore.set(captchaId, {
    code,
    expiresAt: Date.now() + CAPTCHA_TTL_MS
  });
  res.json({ captchaId, code });
});

// POST /api/auth/login - Validate Captcha, verify Officer credentials & return JWT
router.post('/login', async (req, res) => {
  try {
    purgeExpiredEntries();
    const { username = '', password = '', department = 'citizenship', captchaId, captchaCode = '' } = req.body;

    // 1. Strictly enforce server-issued, unexpired, one-time Captcha verification
    if (!captchaId || captchaId === 'local' || !captchaStore.has(captchaId)) {
      return res.status(400).json({ error: 'Verification code is missing or expired. Please refresh and try again.' });
    }
    const captchaEntry = captchaStore.get(captchaId);
    captchaStore.delete(captchaId);
    if (!captchaEntry || captchaEntry.expiresAt < Date.now()) {
      return res.status(400).json({ error: 'Verification code has expired. Please refresh and try again.' });
    }
    if (captchaEntry.code !== String(captchaCode).trim().toUpperCase()) {
      return res.status(400).json({ error: 'Invalid verification code. Please try again.' });
    }

    if (!['citizenship', 'nid'].includes(department)) {
      return res.status(400).json({ error: 'Invalid service division selected.' });
    }

    // 2. Find user & compare password
    const user = await User.findOne({ username: String(username).toLowerCase().trim() });
    if (!user || !(await bcrypt.compare(String(password), user.passwordHash))) {
      return res.status(401).json({ error: 'Incorrect username or password.' });
    }

    // 3. Enforce division assignment
    if (!Array.isArray(user.departments) || !user.departments.includes(department)) {
      return res.status(403).json({ error: 'Your account is not authorized for this service division.' });
    }

    // 4. Compute workstation consistently for JWT and response
    const { desk, room } = resolveWorkstation(user, department);
    const token = generateToken(user, department);
    const log = await AuditLog.create({
      departmentCode: department,
      counterNumber: desk,
      performedBy: user._id,
      officerName: user.name?.en || user.username,
      action: 'LOGIN',
      details: `[${department === 'nid' ? 'National ID' : 'Citizenship'}] Officer signed in to workstation`,
      detailsNe: `[${department === 'nid' ? 'राष्ट्रिय परिचयपत्र' : 'नागरिकता'}] कार्यस्थलमा लगइन`
    });

    const io = req.app.get('io');
    if (io) io.to('admin_global').emit('audit:new', log);

    res.json({
      token,
      user: {
        id: String(user._id),
        username: user.username,
        name: user.name,
        role: user.role,
        employeeId: user.employeeId || '',
        designation: user.designation || { en: '', ne: '' },
        department,
        departments: user.departments || [department],
        desk,
        room
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/auth/forgot-password - Request a one-time password reset code
router.post('/forgot-password', async (req, res) => {
  try {
    purgeExpiredEntries();
    const { username = '', department = 'citizenship' } = req.body;
    const deptCode = department === 'nid' ? 'nid' : 'citizenship';
    const normalized = String(username).toLowerCase().trim();
    if (!normalized) {
      return res.status(400).json({ error: 'Officer username is required.' });
    }

    const user = await User.findOne({ username: normalized });
    if (!user) {
      return res.status(404).json({ error: 'Officer account not found.' });
    }

    const code = String(crypto.randomInt(100000, 999999));
    resetStore.set(normalized, {
      code,
      expiresAt: Date.now() + 10 * 60 * 1000
    });

    const { desk } = resolveWorkstation(user, deptCode);
    const log = await AuditLog.create({
      departmentCode: deptCode,
      counterNumber: desk,
      performedBy: user._id,
      officerName: user.name?.en || user.username,
      action: 'PASSWORD_RESET',
      details: `[${deptCode === 'nid' ? 'National ID' : 'Citizenship'}] Password reset code requested`,
      detailsNe: `[${deptCode === 'nid' ? 'राष्ट्रिय परिचयपत्र' : 'नागरिकता'}] पासवर्ड रिसेट कोड अनुरोध`
    });

    const io = req.app.get('io');
    if (io) io.to('admin_global').emit('audit:new', log);

    res.json({
      ok: true,
      message: 'A 6-digit recovery code has been generated for your account.',
      ...(process.env.NODE_ENV !== 'production' ? { resetCode: code } : {})
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/auth/reset-password - Verify reset code and update password
router.post('/reset-password', async (req, res) => {
  try {
    purgeExpiredEntries();
    const { username = '', resetCode = '', newPassword = '', department = 'citizenship' } = req.body;
    const deptCode = department === 'nid' ? 'nid' : 'citizenship';
    const normalized = String(username).toLowerCase().trim();
    if (!normalized || !resetCode || !newPassword) {
      return res.status(400).json({ error: 'Username, recovery code, and new password are required.' });
    }
    if (String(newPassword).length < 4) {
      return res.status(400).json({ error: 'New password must be at least 4 characters.' });
    }

    const entry = resetStore.get(normalized);
    if (!entry || entry.expiresAt < Date.now() || entry.code !== String(resetCode).trim()) {
      return res.status(400).json({ error: 'Invalid or expired recovery code.' });
    }

    const user = await User.findOne({ username: normalized });
    if (!user) {
      return res.status(404).json({ error: 'Officer account not found.' });
    }

    user.passwordHash = await bcrypt.hash(String(newPassword), 10);
    await user.save();
    resetStore.delete(normalized);

    const { desk } = resolveWorkstation(user, deptCode);
    const log = await AuditLog.create({
      departmentCode: deptCode,
      counterNumber: desk,
      performedBy: user._id,
      officerName: user.name?.en || user.username,
      action: 'PASSWORD_RESET',
      details: `[${deptCode === 'nid' ? 'National ID' : 'Citizenship'}] Officer password was reset`,
      detailsNe: `[${deptCode === 'nid' ? 'राष्ट्रिय परिचयपत्र' : 'नागरिकता'}] अधिकारीको पासवर्ड रिसेट गरियो`
    });

    const io = req.app.get('io');
    if (io) io.to('admin_global').emit('audit:new', log);

    res.json({ ok: true, message: 'Password updated successfully. You can now sign in.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/auth/me - Return current logged-in officer profile
router.get('/me', protect, (req, res) => {
  res.json({ user: req.user });
});

module.exports = router;
