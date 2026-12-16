import { defineConfig, devices } from '@playwright/test'

const WEB_PORT = 5173
const API_PORT = 4000
const WEB_URL = `http://127.0.0.1:${WEB_PORT}`

/**
 * E2E de navegador. Playwright levanta una API falsa y Vite con su proxy
 * habitual (`/api` → `localhost:4000`). No se necesita Mongo, Stripe ni red.
 *
 * `workers: 1` mantiene los escenarios aislados: la API falsa guarda una sola
 * sesión y el reset se hace al inicio de cada prueba.
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI
    ? [['list'], ['html', { open: 'never' }]]
    : [['list']],
  use: {
    baseURL: WEB_URL,
    locale: 'es-ES',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: [
    {
      command: 'node e2e/mock-api.mjs',
      port: API_PORT,
      reuseExistingServer: false,
      timeout: 30_000,
    },
    {
      command: `npx vite --host 127.0.0.1 --port ${WEB_PORT} --strictPort`,
      port: WEB_PORT,
      reuseExistingServer: false,
      timeout: 60_000,
    },
  ],
})
