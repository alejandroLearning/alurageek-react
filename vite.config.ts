import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vitest/config'

// En local, /api se reenvía a la API Express. En producción lo hace Vercel.
const apiProxy = {
  '/api': {
    target: 'http://localhost:4000',
    changeOrigin: true,
  },
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    // "@" apunta siempre a src/, sin importar desde qué carpeta se importe.
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@shared': fileURLToPath(new URL('./shared', import.meta.url)),
    },
  },
  server: {
    proxy: apiProxy,
  },
  preview: {
    // "vite preview" también necesita el proxy para probar el build localmente.
    proxy: apiProxy,
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    clearMocks: true,
    restoreMocks: true,
    // La API tiene sus propias pruebas (su propio Vitest en server/).
    // Los specs de Playwright se ejecutan con `npm run test:e2e`.
    exclude: ['server/**', 'e2e/**', '**/node_modules/**', '**/dist/**'],
  },
})
