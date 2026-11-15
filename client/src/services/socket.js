import { io } from 'socket.io-client';

// Single shared Socket.io connection instance
export const socket = io({
  transports: ['websocket', 'polling'],
  autoConnect: true
});
