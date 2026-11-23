const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'sqms-dev-secret';

// Compute effective desk & room for the logged-in division
function resolveWorkstation(user, department) {
  if (department === 'nid') {
    return {
      desk: user.desk >= 4 ? user.desk : 4,
      room: user.room === '104' ? user.room : '104'
    };
  }
  return {
    desk: user.desk || 1,
    room: user.room || '102'
  };
}

// Generate a JWT token when an officer logs in
function generateToken(user, department) {
  const { desk, room } = resolveWorkstation(user, department);
  return jwt.sign(
    {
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
    },
    JWT_SECRET,
    { expiresIn: '12h' }
  );
}

// Middleware to protect officer/admin routes
function protect(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: 'Authentication required. Please log in.' });
  }

  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token. Please log in again.' });
  }
}

// Middleware to enforce specific officer roles
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions for this action.' });
    }
    next();
  };
}

// Middleware to verify the officer can access/mutate the target department
function requireDepartmentAccess(getDeptCode) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required. Please log in.' });
    }
    if (req.user.role === 'SUPERVISOR') {
      return next();
    }
    const deptCode = typeof getDeptCode === 'function' ? getDeptCode(req) : getDeptCode;
    const allowedDepts = Array.isArray(req.user.departments) && req.user.departments.length > 0
      ? req.user.departments
      : [req.user.department];

    if (!deptCode || !allowedDepts.includes(deptCode) || (req.user.department && req.user.department !== deptCode)) {
      return res.status(403).json({ error: 'You are not authorized to access or modify this service division.' });
    }
    next();
  };
}

module.exports = {
  JWT_SECRET,
  resolveWorkstation,
  generateToken,
  protect,
  requireRole,
  requireDepartmentAccess
};
