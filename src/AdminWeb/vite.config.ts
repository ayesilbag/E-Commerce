import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const API_TARGET = process.env.VITE_API_TARGET || 'https://e-commerce.digitalep.net';

export default defineConfig({
  plugins: [react()],
  base: '/admin/',
  server: {
    port: 5173,
    proxy: {
      '/api': { target: API_TARGET, changeOrigin: true, secure: false },
      '/login': { target: API_TARGET, changeOrigin: true, secure: false },
      '/refresh': { target: API_TARGET, changeOrigin: true, secure: false },
      '/uploads': { target: API_TARGET, changeOrigin: true, secure: false },
    },
  },
  build: {
    outDir: '../WebServer/wwwroot/admin',
    emptyOutDir: true,
  },
});
