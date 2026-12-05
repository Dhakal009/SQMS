require('dotenv').config();
const http = require('http');
const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');

const connectDB = require('./config/db');
const seedDatabase = require('./seed/seedData');
const { JWT_SECRET } = require('./middleware/auth');
const { startTicketExpiryScheduler } = require('./utils/ticketExpiry');

// Import Express Routes
const authRoutes = require('./routes/authRoutes');
const { router: departmentRoutes } = require('./routes/departmentRoutes');
const tokenRoutes = require('./routes/tokenRoutes');
const requirementRoutes = require('./routes/requirementRoutes');
const queryRoutes = require('./routes/queryRoutes');
const announcementRoutes = require('./routes/announcementRoutes');
const statsRoutes = require('./routes/statsRoutes');
const paymentRoutes = require('./routes/paymentRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

// Parse allowed origins from CLIENT_ORIGIN (comma-separated in production)
const allowedOrigins = (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);
const allowAllOrigins = allowedOrigins.includes('*');

// Middleware
app.use(cors({
  origin(origin, callback) {
    if (!origin || allowAllOrigins || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error(`Origin ${origin} not allowed by CORS`));
  },
  credentials: true
}));
app.use(express.json());

// REST API Endpoints (Matches Section 5.1 of SQMS Architecture PDF)
app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api/auth', authRoutes);
app.use('/api/departments', departmentRoutes);
app.use('/api/tokens', tokenRoutes);
app.use('/api/requirements', requirementRoutes);
app.use('/api/queries', queryRoutes);
app.use('/api/announcements', announcementRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api', statsRoutes);

app.use((err, req, res, next) => {
  if (err && err.message && err.message.includes('not allowed by CORS')) {
    return res.status(403).json({ error: err.message });
  }
  next(err);
});

// Serve built React app in production
const clientDist = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res) => res.sendFile(path.join(clientDist, 'index.html')));
}

// Start Server + Socket.io
async function startServer() {
  await connectDB();
  await seedDatabase();

  const server = http.createServer(app);
  const io = new Server(server, {
    cors: {
      origin: allowAllOrigins ? '*' : allowedOrigins,
      credentials: true
    }
  });

  // Store io instance on Express app so route handlers can emit live events
  app.set('io', io);
  startTicketExpiryScheduler(io);

  // Verify optional officer JWT on Socket.io handshake
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (token) {
      try {
        socket.user = jwt.verify(token, JWT_SECRET);
      } catch {
        socket.user = null;
      }
    } else {
      socket.user = null;
    }
    next();
  });

  // Socket.io Real-time Events
  io.on('connection', (socket) => {
    // Public clients can join 'citizenship' / 'nid'; 'admin_global' requires a verified officer JWT
    socket.on('join:department', (room) => {
      if (typeof room !== 'string') return;
      if (room === 'citizenship' || room === 'nid') {
        socket.join(room);
      } else if (room === 'admin_global' && socket.user) {
        socket.join(room);
      }
    });

    socket.on('leave:department', (room) => {
      if (typeof room === 'string') {
        socket.leave(room);
      }
    });
  });

  server.listen(PORT, () => {
    console.log(`[Server] SQMS API & Socket.io running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[Server] Startup error:', err);
  process.exit(1);
});
