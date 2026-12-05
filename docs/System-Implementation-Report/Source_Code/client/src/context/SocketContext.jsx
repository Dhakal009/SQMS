import React, { createContext, useContext, useEffect, useState, useRef } from 'react';
import { socket } from '../services/socket.js';
import { tokenStorage } from '../services/api.js';
import { useAuth } from './AuthContext.jsx';

const SocketContext = createContext(null);

export function SocketProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [connected, setConnected] = useState(socket.connected);
  const lastTokenRef = useRef(tokenStorage.get() || '');

  useEffect(() => {
    const onConnect = () => {
      setConnected(true);
      socket.emit('join:department', 'citizenship');
      socket.emit('join:department', 'nid');
      if (tokenStorage.get()) {
        socket.emit('join:department', 'admin_global');
      }
    };
    const onDisconnect = () => setConnected(false);

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    if (socket.connected) onConnect();

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
    };
  }, []);

  // Re-authenticate socket handshake when officer signs in or logs out
  useEffect(() => {
    const currentToken = tokenStorage.get() || '';
    if (currentToken !== lastTokenRef.current) {
      lastTokenRef.current = currentToken;
      if (socket.connected) {
        socket.disconnect();
      }
      socket.connect();
    }
  }, [isAuthenticated]);

  return (
    <SocketContext.Provider value={{ socket, connected }}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocketContext() {
  return useContext(SocketContext);
}
