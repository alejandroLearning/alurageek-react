import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vitest/config'

// https://vite.dev/config/
export default defineConfig(({ command }) => ({
  // En producción el sitio vive en https://usuario.github.io/alurageek-react/,
  // así que los assets deben pedirse desde esa subcarpeta. En local se usa "/".
  base: command === 'build' ? '/alurageek-react/' : '/',
  plugins: [react()],
  resolve: {
    // "@" apunta siempre a src/, sin importar desde qué carpeta se importe.
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@shared': fileURLToPath(new URL('./shared', import.meta.url)),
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
    // La API tiene sus propias pruebas (su propio Vitest en server/).
    exclude: ['server/**', '**/node_modules/**', '**/dist/**'],
    // Los tests del frontend no dependen de la API real ni del .env local.
    env: {
      VITE_API_PROVIDER: 'json-server',
      VITE_API_URL: 'http://localhost:3001',
    },
  },
}))
