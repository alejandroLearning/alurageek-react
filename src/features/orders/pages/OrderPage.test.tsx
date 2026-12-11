import { screen } from '@testing-library/react'
import { Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { OrderDto } from '@shared/orders'
import { jsonResponse } from '@/test/mocks'
import { renderWithProviders } from '@/test/renderWithProviders'
import OrderPage from './OrderPage'

const order: OrderDto = {
  id: 'a1b2c3d4e5f60708',
  status: 'paid',
  items: [
    {
      productId: 'p1',
      name: 'Robot',
      imageUrl: 'https://example.com/robot.png',
      priceCents: 2500,
      quantity: 2,
      lineTotalCents: 5000,
    },
  ],
  totalItems: 2,
  totalPriceCents: 5000,
  currency: 'usd',
  createdAt: '2026-12-09T10:00:00.000Z',
  paidAt: '2026-12-09T10:05:00.000Z',
}

const fetchMock = vi.fn()

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

function renderOrder(path: string) {
  return renderWithProviders(
    <Routes>
      <Route path="/pedido/:id" element={<OrderPage />} />
    </Routes>,
    { initialEntries: [path] },
  )
}

describe('OrderPage', () => {
  it('confirma la sesión de Stripe y muestra el pedido pagado', async () => {
    fetchMock.mockImplementation(async (input: unknown, init?: RequestInit) => {
      const url = String(input)

      if (
        url.includes('/api/orders/a1b2c3d4e5f60708/confirm') &&
        init?.method === 'POST'
      ) {
        return jsonResponse(order)
      }

      throw new Error(`fetch inesperado: ${url}`)
    })

    renderOrder('/pedido/a1b2c3d4e5f60708?session_id=cs_test_1')

    expect(
      await screen.findByText('¡Pago completado!'),
    ).toBeInTheDocument()
    expect(screen.getByText('Robot × 2')).toBeInTheDocument()
    expect(screen.getAllByText(/50,00\s*US\$/)).toHaveLength(2)
    expect(
      screen.getByText('Pago de prueba: no se ha cobrado dinero real.'),
    ).toBeInTheDocument()

    const confirmCall = fetchMock.mock.calls.find(([, init]) =>
      init?.body?.includes('cs_test_1'),
    )
    expect(confirmCall?.[1]).toEqual(
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ sessionId: 'cs_test_1' }),
      }),
    )
  })

  it('muestra un pedido pendiente al consultarlo sin sesión de Stripe', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ ...order, status: 'pending', paidAt: null }),
    )

    renderOrder('/pedido/a1b2c3d4e5f60708')

    expect(
      await screen.findByText('Pedido pendiente'),
    ).toBeInTheDocument()
    expect(screen.queryByText(/Pago de prueba/)).not.toBeInTheDocument()
  })

  it('cancela el pedido cuando Stripe vuelve con cancelled=1', async () => {
    fetchMock.mockImplementation(async (input: unknown, init?: RequestInit) => {
      const url = String(input)

      if (url.includes('/cancel') && init?.method === 'POST') {
        return jsonResponse({ ...order, status: 'cancelled', paidAt: null })
      }

      throw new Error(`fetch inesperado: ${url}`)
    })

    renderOrder('/pedido/a1b2c3d4e5f60708?cancelled=1')

    expect(
      await screen.findByText('Pedido cancelado'),
    ).toBeInTheDocument()
  })

  it('avisa si el pago no se completó y deja ver el pedido', async () => {
    fetchMock.mockImplementation(async (input: unknown, init?: RequestInit) => {
      const url = String(input)

      if (url.includes('/confirm') && init?.method === 'POST') {
        return jsonResponse({ error: 'payment_not_completed' }, 409)
      }

      if (url.includes('/api/orders/a1b2c3d4e5f60708')) {
        return jsonResponse({ ...order, status: 'pending', paidAt: null })
      }

      throw new Error(`fetch inesperado: ${url}`)
    })

    renderOrder('/pedido/a1b2c3d4e5f60708?session_id=cs_test_1')

    expect(
      await screen.findByText('El pago no se ha completado.'),
    ).toBeInTheDocument()
    expect(screen.getByText('Pedido pendiente')).toBeInTheDocument()
  })
})
