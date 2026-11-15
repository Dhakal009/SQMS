require('dotenv').config();
const http = require('http');
const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const { Server } = require('socket.io');

const connectDB = require('./config/db');
const seedDatabase = require('./seed/seedData');

// Import Express Routes
const authRoutes = require('./routes/authRoutes');
const { router: departmentRoutes } = require('./routes/departmentRoutes');
const tokenRoutes = require('./routes/tokenRoutes');
const requirementRoutes = require('./routes/requirementRoutes');
const queryRoutes = require('./routes/queryRoutes');
const announcementRoutes = require('./routes/announcementRoutes');
const statsRoutes = require('./routes/statsRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// REST API Endpoints (Matches Section 5.1 of SQMS Architecture PDF)
app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api/auth', authRoutes);
app.use('/api/departments', departmentRoutes);
app.use('/api/tokens', tokenRoutes);
app.use('/api/requirements', requirementRoutes);
app.use('/api/queries', queryRoutes);
app.use('/api/announcements', announcementRoutes);
app.use('/api', statsRoutes);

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
    cors: { origin: '*' }
  });

  // Store io instance on Express app so route handlers can emit live events
  app.set('io', io);

  // Socket.io Real-time Events (Matches Section 5.2 of SQMS Architecture PDF)
  io.on('connection', (socket) => {
    // Client joins department room ('citizenship', 'nid', 'admin_global')
    socket.on('join:department', (room) => {
      if (typeof room === 'string') {
        socket.join(room);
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
