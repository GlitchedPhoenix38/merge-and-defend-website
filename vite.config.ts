import { defineConfig } from 'vite';

// Relative base so the built site works on Vercel, Netlify, GitHub Pages or any static host.
export default defineConfig({
  base: './',
  build: {
    target: 'es2020',
    assetsInlineLimit: 0,
  },
  server: {
    port: 5173,
  },
});
