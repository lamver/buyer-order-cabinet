import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// Относительный base: сборка работает и в корне домена, и в подпапке GitHub Pages.
export default defineConfig({
  base: './',
  plugins: [react()],
  server: { port: 5199, strictPort: true },
});
