import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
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
    setupFiles: './src/test/setup.js',
    clearMocks: true,
    restoreMocks: true,
  },
})
