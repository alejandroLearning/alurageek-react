import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ProductListResponse } from '@shared/products'
import { jsonResponse } from '@/test/mocks'
import { renderWithProviders } from '@/test/renderWithProviders'
import AdminProductsPage from './AdminProductsPage'

const page: ProductListResponse = {
  items: [
    {
      id: '1',
      name: 'Robot de prueba',
      description: 'Figura articulada',
      priceCents: 2599,
      imageUrl: 'https://example.com/robot.png',
      stock: 4,
      createdAt: '2026-12-08T10:00:00.000Z',
      updatedAt: '2026-12-08T10:00:00.000Z',
    },
  ],
  pagination: { page: 1, limit: 6, total: 1, stockTotal: 4, totalPages: 1 },
}

const fetchMock = vi.fn()

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('AdminProductsPage', () => {
  it('esconde el alta hasta pulsar el botón y muestra los productos en una tabla', async () => {
    fetchMock.mockImplementation(async (input: unknown) => {
      const url = String(input)

      if (url.includes('/products?')) return jsonResponse(page)

      throw new Error(`fetch inesperado: ${url}`)
    })

    const userEventApi = userEvent.setup()
    renderWithProviders(<AdminProductsPage />)

    expect(
      screen.getByText('Administración de productos'),
    ).toBeInTheDocument()
    expect(
      screen.queryByText('AGREGAR PRODUCTO:'),
    ).not.toBeInTheDocument()

    await userEventApi.click(
      screen.getByRole('button', { name: 'Agregar producto' }),
    )

    expect(screen.getByText('AGREGAR PRODUCTO:')).toBeInTheDocument()
    expect(screen.getByLabelText('Cantidad en stock')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Cerrar formulario' }),
    ).toBeInTheDocument()

    expect(await screen.findByText('Robot de prueba')).toBeInTheDocument()
    expect(
      screen.getByRole('columnheader', { name: 'Producto' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('columnheader', { name: 'Stock' }),
    ).toBeInTheDocument()

    const row = screen.getByRole('row', { name: /Robot de prueba/ })
    expect(within(row).getByText('4')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'En stock: 4' })).toBeInTheDocument()
    expect(
      within(row).getByRole('button', { name: 'Editar' }),
    ).toBeInTheDocument()
    expect(
      within(row).getByRole('button', { name: 'Eliminar' }),
    ).toBeInTheDocument()
  })

  it('sube el stock desde la fila y refresca el dato', async () => {
    fetchMock.mockImplementation(
      async (input: unknown, init?: { method?: string }) => {
        const url = String(input)

        if (url.includes('/products?')) return jsonResponse(page)

        if (
          url.endsWith('/admin/products/1') &&
          init?.method === 'PATCH'
        ) {
          return jsonResponse({ ...page.items[0], stock: 5 })
        }

        throw new Error(`fetch inesperado: ${url}`)
      },
    )

    const userEventApi = userEvent.setup()
    renderWithProviders(<AdminProductsPage />)

    const row = await screen.findByRole('row', { name: /Robot de prueba/ })

    await userEventApi.click(
      within(row).getByRole('button', {
        name: 'Aumentar el stock de Robot de prueba',
      }),
    )

    expect(await within(row).findByText('5')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'En stock: 5' })).toBeInTheDocument()
  })
})
