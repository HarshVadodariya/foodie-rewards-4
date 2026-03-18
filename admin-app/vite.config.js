// vite.config.js
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:4000',
      '/customer': {
        target: 'http://localhost:3001',
        changeOrigin: true,
        ws: true,
        rewrite: (path) => path.replace(/^\/customer/, ''),
      },
      '/static': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
      '/sockjs-node': {
        target: 'http://localhost:3001',
        changeOrigin: true,
        ws: true,
      },
      '/asset-manifest.json': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
      '/manifest.json': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
      '/favicon.ico': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
      '/logo192.png': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
      '/logo512.png': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
});
