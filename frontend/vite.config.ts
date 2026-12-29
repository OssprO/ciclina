import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': path.resolve(import.meta.dirname, './src') } },
  // Nothing inlined as data: URLs, so the Content-Security-Policy does not have to allow them.
  build: { assetsInlineLimit: 0 },
  server: {
    // Same origin in development, as in production behind nginx: no CORS.
    proxy: { '/api': process.env['API_URL'] ?? 'http://localhost:3000' },
  },
});
