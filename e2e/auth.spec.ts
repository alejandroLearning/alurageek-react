import { expect, test } from '@playwright/test'
import { login, resetApi, useSpanish, USERS } from './helpers'

test.beforeEach(async ({ page, request }) => {
  await resetApi(request)
  await useSpanish(page)
})

test('sin sesión, /admin redirige al login', async ({ page }) => {
  await page.goto('/admin')

  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole('heading', { name: 'Ingresar' })).toBeVisible()
})

test('el administrador aterriza en /admin y ve el stock', async ({ page }) => {
  await login(page, USERS.admin)

  await expect(page).toHaveURL(/\/admin$/)
  await expect(
    page.getByRole('heading', { name: 'Administración de productos' }),
  ).toBeVisible()
  await expect(page.getByText('En stock:')).toBeVisible()
})

test('un cliente puede comprar pero no entrar al panel', async ({ page }) => {
  await login(page, USERS.user)

  // `GuestOnly` manda al cliente autenticado a su cuenta.
  await expect(page).toHaveURL(/\/cuenta$/)
  await expect(
    page.getByRole('heading', { name: 'Mi cuenta' }),
  ).toBeVisible()

  await page.goto('/')
  await expect(page.getByText('Explora el catálogo')).toBeVisible()

  await page.goto('/admin')
  await expect(
    page.getByRole('heading', { name: 'Acceso restringido' }),
  ).toBeVisible()

  await page.getByRole('link', { name: 'Volver al catálogo' }).click()
  await expect(page).toHaveURL(/\/$/)
})
