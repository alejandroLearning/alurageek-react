import { screen } from '@testing-library/react'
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
  pagination: { page: 1, limit: 6, total: 1, totalPages: 1 },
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
  it('muestra el formulario de alta y las acciones de edición y borrado', async () => {
    fetchMock.mockImplementation(async (input: unknown) => {
      const url = String(input)

      if (url.includes('/products?')) return jsonResponse(page)

      throw new Error(`fetch inesperado: ${url}`)
    })

    renderWithProviders(<AdminProductsPage />)

    expect(
      screen.getByText('Administración de productos'),
    ).toBeInTheDocument()
    expect(screen.getByText('AGREGAR PRODUCTO:')).toBeInTheDocument()

    expect(await screen.findByText('Robot de prueba')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Editar' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Eliminar' })).toBeInTheDocument()
  })
})
