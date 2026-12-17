import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In development the API runs on :5000 and Vite proxies /api to it,
// so the frontend can always call relative URLs like `/api/resume/parse`.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { '/api': { target: process.env.VITE_API_PROXY ?? 'http://localhost:5000', changeOrigin: true } },
  },
});
