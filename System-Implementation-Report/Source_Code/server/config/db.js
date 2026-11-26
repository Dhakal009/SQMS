const fs = require('fs');
const net = require('net');
const path = require('path');
const mongoose = require('mongoose');

const EMBEDDED_PORT = 27027;
const DATA_DIR = path.join(__dirname, '..', '.data', 'db');

// Helper: Check if a local port is already running MongoDB
function isPortOpen(port) {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    socket.setTimeout(500);
    socket.once('connect', () => { socket.destroy(); resolve(true); });
    socket.once('timeout', () => { socket.destroy(); resolve(false); });
    socket.once('error', () => { socket.destroy(); resolve(false); });
    socket.connect(port, '127.0.0.1');
  });
}

// Connect to MongoDB (uses MONGODB_URI if set, otherwise starts an automatic local MongoDB)
async function connectDB() {
  let uri = process.env.MONGODB_URI;

  if (!uri) {
    if (await isPortOpen(EMBEDDED_PORT)) {
      uri = `mongodb://127.0.0.1:${EMBEDDED_PORT}/sqms_dao`;
    } else {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      fs.mkdirSync(DATA_DIR, { recursive: true });
      try {
        const memoryServer = await MongoMemoryServer.create({
          instance: { dbPath: DATA_DIR, storageEngine: 'wiredTiger', port: EMBEDDED_PORT }
        });
        uri = memoryServer.getUri('sqms_dao');
      } catch {
        const memoryServer = await MongoMemoryServer.create();
        uri = memoryServer.getUri('sqms_dao');
      }
    }
  }

  await mongoose.connect(uri);
  console.log(`[MongoDB] Connected to database: ${mongoose.connection.name}`);
}

module.exports = connectDB;
