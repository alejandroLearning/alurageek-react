import { expect, test } from '@playwright/test'
import { resetApi, useSpanish } from './helpers'

test.beforeEach(async ({ page, request }) => {
  await resetApi(request)
  await useSpanish(page)
})

test('la portada muestra el catálogo público sin datos de administración', async ({
  page,
}) => {
  await page.goto('/')

  await expect(
    page.getByRole('heading', { name: 'ALURA_GEEK' }),
  ).toBeVisible()
  await expect(page.getByText('Explora el catálogo')).toBeVisible()
  await expect(
    page.getByRole('button', { name: 'Añadir Robot explorador al carrito' }).first(),
  ).toBeVisible()

  // La portada no debe filtrar el título interno ni el stock.
  await expect(page.getByText('MIS PRODUCTOS')).toHaveCount(0)
  await expect(page.getByText('En stock', { exact: false })).toHaveCount(0)
})

test('el buscador filtra el catálogo por nombre', async ({ page }) => {
  await page.goto('/')

  const search = page.getByRole('searchbox', { name: 'Buscar productos' })
  await search.fill('Mecha')

  await expect(page.getByText('Mecha azul').first()).toBeVisible()
  await expect(page.getByText('Robot explorador')).toHaveCount(0)
})

test('las preferencias de tema e idioma persisten tras recargar', async ({
  page,
}) => {
  await page.goto('/preferencias')

  await page.getByRole('radio', { name: 'Oscuro' }).check()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')

  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(page.getByRole('radio', { name: 'Oscuro' })).toBeChecked()

  await page.getByRole('radio', { name: 'English' }).check()
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible()
})
