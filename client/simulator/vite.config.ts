import { resolve } from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  root: import.meta.dirname,
  base: './',
  publicDir: false,
  plugins: [react()],
  resolve: {
    alias: [{ find: /^\/fonts\//, replacement: `${resolve(import.meta.dirname, '../public/fonts')}/` }],
  },
  build: { outDir: 'dist', chunkSizeWarningLimit: 2000 },
});
