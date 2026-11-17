import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const suppressTransientProxyErrors = (proxy) => {
  proxy.on('error', (err) => {
    if (err.code === 'ECONNRESET' || err.code === 'ECONNREFUSED') return;
    console.error('[vite proxy]', err.message);
  });
  proxy.on('proxyReqWs', (_proxyReq, _req, socket) => {
    socket.on('error', (err) => {
      if (err.code === 'ECONNRESET' || err.code === 'ECONNREFUSED') return;
      console.error('[vite ws proxy]', err.message);
    });
  });
};

export default defineConfig({
  plugins: [tailwindcss(), react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
        configure: suppressTransientProxyErrors
      },
      '/socket.io': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
        ws: true,
        configure: suppressTransientProxyErrors
      }
    }
  }
});
