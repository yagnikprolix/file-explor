import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 3001,
    proxy: {
      '/parser-api': {
        target: 'http://analytics.researchwire.in:8085',
        changeOrigin: true,
        secure: false,
      },
    },
  },
});
