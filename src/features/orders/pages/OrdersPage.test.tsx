import { screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { OrderDto } from '@shared/orders'
import { jsonResponse } from '@/test/mocks'
import { renderWithProviders } from '@/test/renderWithProviders'
import OrdersPage from './OrdersPage'

const paid: OrderDto = {
  id: 'a1b2c3d4e5f60708',
  status: 'paid',
  items: [],
  totalItems: 2,
  totalPriceCents: 5000,
  currency: 'usd',
  createdAt: '2026-12-09T10:00:00.000Z',
  paidAt: '2026-12-09T10:05:00.000Z',
}

const pending: OrderDto = {
  ...paid,
  id: 'b2c3d4e5f6070809',
  status: 'pending',
  paidAt: null,
}

const fetchMock = vi.fn()

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('OrdersPage', () => {
  it('lista los pedidos con su estado e importe', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ items: [pending, paid] }))

    renderWithProviders(<OrdersPage />)

    expect(await screen.findByText('Mis pedidos')).toBeInTheDocument()
    expect(screen.getByText('Pendiente')).toBeInTheDocument()
    expect(screen.getByText('Pagado')).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: 'Ver pedido' })).toHaveLength(2)
  })

  it('muestra el estado vacío', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ items: [] }))

    renderWithProviders(<OrdersPage />)

    expect(
      await screen.findByText('Todavía no tienes pedidos.'),
    ).toBeInTheDocument()
  })

  it('muestra el error de carga', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ error: 'boom' }, 500))

    renderWithProviders(<OrdersPage />)

    expect(
      await screen.findByText('No se pudo cargar el pedido.'),
    ).toBeInTheDocument()
  })
})
