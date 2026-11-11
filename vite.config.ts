import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  // Absolute base so deep links like /app and /login load their assets correctly.
  base: '/',
  build: { outDir: 'dist', sourcemap: false },
  // The AI server (server/index.ts) holds the API key; the browser only talks to /api.
  server: { proxy: { '/api': `http://localhost:${process.env.AI_SERVER_PORT ?? 8787}` } },
})
