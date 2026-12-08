import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

// Guardamos el binario de MongoDB fuera de node_modules para poder cachearlo
// en CI (npm ci borra node_modules en cada ejecución).
const mongodbDownloadDir = fileURLToPath(
  new URL('./.cache/mongodb-binaries', import.meta.url),
)

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    env: {
      MONGOMS_DOWNLOAD_DIR: mongodbDownloadDir,
    },
    // mongodb-memory-server descarga y arranca un MongoDB la primera vez.
    testTimeout: 60_000,
    hookTimeout: 300_000,
  },
})
