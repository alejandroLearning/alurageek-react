import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    // "@" apunta siempre a src/, sin importar desde qué carpeta se importe.
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    watch: {
      // json-server reescribe server/db.json cada vez que creas, editas o borras un producto.
      // Sin esta línea, Vite lo detectaría como "cambio" y recargaría la página completa
      // (y perderías las alertas y el estado de la app).
      ignored: ['**/server/db.json'],
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    clearMocks: true,
    restoreMocks: true,
  },
})
