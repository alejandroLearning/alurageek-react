import { expect, test } from '@playwright/test'
import { API_URL, login, resetApi, useSpanish } from './helpers'

test.beforeEach(async ({ page, request }) => {
  await resetApi(request)
  await useSpanish(page)
})

test('comprar vacía el carrito sin recargar la página', async ({ page }) => {
  await login(page)

  await page.goto('/')
  await page
    .getByRole('button', { name: 'Añadir Robot explorador al carrito' })
    .first()
    .click()

  await expect(page.locator('.header__cart-count')).toHaveText('1')

  await page.goto('/carrito')
  await expect(
    page.getByRole('heading', { name: 'Robot explorador' }),
  ).toBeVisible()

  await page
    .getByRole('button', { name: 'Añadir una unidad de Robot explorador' })
    .click()
  await expect(page.getByText('2 unidades')).toBeVisible()

  await page.getByRole('button', { name: 'Finalizar compra' }).click()

  // El checkout falso vuelve a la app con `?session_id`, como Stripe.
  await expect(page).toHaveURL(/\/pedido\/[a-f\d]+\?session_id=cs_test_e2e$/)
  await expect(
    page.getByRole('heading', { name: '¡Pago completado!' }),
  ).toBeVisible()

  // La API vació el carrito al confirmar: el badge debe desaparecer solo.
  await expect(page.locator('.header__cart-count')).toHaveCount(0)

  // Navegación SPA (sin recargar) al carrito: ya está vacío.
  await page.locator('a[href="/carrito"]').first().click()
  await expect(page).toHaveURL(/\/carrito$/)
  await expect(page.getByText('Tu carrito está vacío.')).toBeVisible()
})

test('cancelar el pago conserva el carrito', async ({ page, request }) => {
  await login(page)

  await page.goto('/')
  await page
    .getByRole('button', { name: 'Añadir Mecha azul al carrito' })
    .first()
    .click()
  await expect(page.locator('.header__cart-count')).toHaveText('1')

  // Crea el pedido pendiente que Stripe devolvería al cancelar.
  const response = await request.post(`${API_URL}/api/orders`)
  expect(response.ok()).toBeTruthy()
  const { order } = (await response.json()) as { order: { id: string } }

  await page.goto(`/pedido/${order.id}?cancelled=1`)
  await expect(page.getByText('Pedido cancelado')).toBeVisible()

  await expect(page.locator('.header__cart-count')).toHaveText('1')
})
