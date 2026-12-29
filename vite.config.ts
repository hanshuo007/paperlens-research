import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: './',
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (/\/src\/data\/(papersPart[1-4]\.ts|edition\.json|topics\.json)$/.test(id)) return 'catalog';
        },
      },
    },
  },
  server: {
    port: 5173,
    strictPort: false,
  },
});
