import { io } from 'socket.io-client';
import { tokenStorage } from './api.js';

// Single shared Socket.io connection instance with dynamic JWT auth handshake
export const socket = io({
  transports: ['websocket', 'polling'],
  autoConnect: true,
  auth: (cb) => {
    cb({ token: tokenStorage.get() || '' });
  }
});
