import { screen, waitFor } from '@testing-library/react'
import { Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { CartDto } from '@shared/cart'
import type { OrderDto } from '@shared/orders'
import { useCartStore } from '@/features/cart'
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

const emptyCart: CartDto = {
  items: [],
  totalItems: 0,
  totalPriceCents: 0,
  updatedAt: null,
}

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
  useCartStore.getState().reset()
})

afterEach(() => {
  useCartStore.getState().reset()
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
  it('confirma la sesión de Stripe, muestra el pedido y vacía la copia local del carrito', async () => {
    // Copia obsoleta: es la que dejó la carga inicial antes de confirmar.
    useCartStore.setState({
      cart: {
        items: [
          {
            productId: 'p1',
            name: 'Robot',
            imageUrl: 'https://example.com/robot.png',
            priceCents: 2500,
            quantity: 2,
            stock: 5,
            lineTotalCents: 5000,
            inStock: true,
          },
        ],
        totalItems: 2,
        totalPriceCents: 5000,
        updatedAt: '2026-12-09T09:59:00.000Z',
      },
      ready: true,
    })

    fetchMock.mockImplementation(async (input: unknown, init?: RequestInit) => {
      const url = String(input)

      if (
        url.includes('/api/orders/a1b2c3d4e5f60708/confirm') &&
        init?.method === 'POST'
      ) {
        return jsonResponse(order)
      }

      if (url.includes('/api/cart') && init?.method === 'GET') {
        return jsonResponse(emptyCart)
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

    // El servidor vació el carrito al confirmar: el header debe enterarse.
    await waitFor(() => expect(useCartStore.getState().cart).toEqual(emptyCart))
    expect(
      fetchMock.mock.calls.some(([input]) =>
        String(input).includes('/api/cart'),
      ),
    ).toBe(true)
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
    // Un pedido pendiente no toca el carrito.
    expect(
      fetchMock.mock.calls.some(([input]) =>
        String(input).includes('/api/cart'),
      ),
    ).toBe(false)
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
