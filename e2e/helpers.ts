import { expect, type APIRequestContext, type Page } from '@playwright/test'

/** Puerto de `e2e/mock-api.mjs`; Vite reenvía `/api` aquí. */
export const API_URL = 'http://127.0.0.1:4000'

export const TEST_PASSWORD = 'clave-de-prueba-123'

export const USERS = {
  user: 'cliente@ejemplo.com',
  admin: 'admin@ejemplo.com',
  superadmin: 'superadmin@ejemplo.com',
} as const

/** Deja la API falsa sin sesión, sin carrito y con el catálogo original. */
export async function resetApi(request: APIRequestContext): Promise<void> {
  const response = await request.post(`${API_URL}/api/__test/reset`)
  expect(response.status()).toBe(204)
}

/** Fuerza el idioma español antes de que arranque React (solo si no hay uno). */
export async function useSpanish(page: Page): Promise<void> {
  await page.addInitScript(() => {
    if (!localStorage.getItem('alurageek_lang')) {
      localStorage.setItem('alurageek_lang', 'es')
    }
  })
}

export async function login(
  page: Page,
  email: string = USERS.user,
): Promise<void> {
  await page.goto('/login')
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Contraseña').fill(TEST_PASSWORD)
  await page.getByRole('button', { name: 'Ingresar' }).click()
}
