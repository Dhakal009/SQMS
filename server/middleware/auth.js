const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'sqms-dev-secret';

// Generate a JWT token when an officer logs in
function generateToken(user, department) {
  return jwt.sign(
    {
      id: String(user._id),
      username: user.username,
      name: user.name,
      role: user.role,
      department,
      desk: user.desk,
      room: user.room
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

module.exports = { generateToken, protect };
