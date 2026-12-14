import { screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ProductListResponse } from '@shared/products'
import { jsonResponse } from '@/test/mocks'
import { renderWithProviders } from '@/test/renderWithProviders'
import HomePage from './HomePage'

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

describe('HomePage', () => {
  it('es un catálogo de solo lectura: sin formulario ni acciones', async () => {
    fetchMock.mockImplementation(async (input: unknown) => {
      const url = String(input)

      if (url.includes('/auth/me')) {
        return jsonResponse({ error: 'unauthorized' }, 401)
      }
      if (url.includes('/products?')) return jsonResponse(page)

      throw new Error(`fetch inesperado: ${url}`)
    })

    renderWithProviders(<HomePage />)

    // El producto aparece en el hero, en la tarjeta y en «sorpresa».
    expect((await screen.findAllByText('Robot de prueba')).length).toBeGreaterThanOrEqual(1)
    expect(screen.queryByText('MIS PRODUCTOS:')).not.toBeInTheDocument()
    expect(screen.queryByText(/En stock:/)).not.toBeInTheDocument()
    expect(screen.queryByText('AGREGAR PRODUCTO:')).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Update' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Delete' }),
    ).not.toBeInTheDocument()
  })

  it('tampoco muestra el stock a un administrador en la portada', async () => {
    fetchMock.mockImplementation(async (input: unknown) => {
      const url = String(input)

      if (url.includes('/auth/me')) {
        return jsonResponse({
          user: {
            id: '9',
            email: 'admin@example.com',
            role: 'admin',
            createdAt: '2026-12-08T10:00:00.000Z',
          },
        })
      }
      if (url.includes('/products?')) return jsonResponse(page)

      throw new Error(`fetch inesperado: ${url}`)
    })

    renderWithProviders(<HomePage />)

    expect((await screen.findAllByText('Robot de prueba')).length).toBeGreaterThanOrEqual(1)
    expect(screen.queryByText(/stock/i)).not.toBeInTheDocument()
    expect(screen.queryByText('MIS PRODUCTOS:')).not.toBeInTheDocument()
  })
})
