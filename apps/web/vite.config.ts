import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  // Göreli yollar: derleme hem sunucuda hem önizleme linkinde çalışır.
  base: './',
  server: {
    port: 3000,
    proxy: { '/api': 'http://localhost:4000' },
  },
});
