import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// La API corre en HTTPS con certificado autofirmado: secure:false lo acepta.
const API_TARGET = process.env.VITE_API_TARGET || 'https://localhost:3000';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // El navegador habla SOLO con :5173 (mismo origen) => cookies SameSite=Strict y CSRF funcionan.
      '/api': {
        target: API_TARGET,
        secure: false,
        changeOrigin: true,
        configure: (proxy) => {
          // Evita que el CORS de la API rechace el origen del dev server
          proxy.on('proxyReq', (proxyReq) => proxyReq.removeHeader('origin'));
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.js',
    globals: true,
  },
});
