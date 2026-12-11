import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Swal from 'sweetalert2'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { CartDto } from '@shared/cart'
import { jsonResponse } from '@/test/mocks'
import { renderWithProviders } from '@/test/renderWithProviders'
import CartPage from './CartPage'
import { useCartStore } from '../store/cartStore'

const user = {
  id: 'u1',
  email: 'ana@example.com',
  role: 'user' as const,
  createdAt: '2026-12-09T00:00:00.000Z',
}

const emptyCart: CartDto = {
  items: [],
  totalItems: 0,
  totalPriceCents: 0,
  updatedAt: null,
}

const cart: CartDto = {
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
  updatedAt: '2026-12-09T00:00:00.000Z',
}

const fetchMock = vi.fn()

function mockApi(
  cartResponses: Array<CartDto | Response>,
  overrides: Record<string, Response> = {},
) {
  let cartCalls = 0

  fetchMock.mockImplementation(async (input: unknown, init?: RequestInit) => {
    const url = String(input)

    if (url.includes('/auth/me')) return jsonResponse({ user })

    const key = `${init?.method ?? 'GET'} ${url}`
    const override = overrides[key]
    if (override) return override

    if (url.includes('/api/cart')) {
      const next = cartResponses[Math.min(cartCalls, cartResponses.length - 1)]
      cartCalls += 1
      return 'ok' in next ? next : jsonResponse(next)
    }

    throw new Error(`fetch inesperado: ${url}`)
  })
}

beforeEach(() => {
  useCartStore.getState().reset()
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(async () => {
  // SweetAlert2 agenda un temporizador de 10 ms al abrir el modal. Si el test
  // termina antes, el callback toca `window` cuando jsdom ya no existe y
  // Vitest lo cuenta como error no controlado (CI es más rápido al cerrar).
  Swal.close()
  await new Promise((resolve) => setTimeout(resolve, 20))
  vi.unstubAllGlobals()
})

describe('CartPage', () => {
  it('muestra el estado vacío con un enlace al catálogo', async () => {
    mockApi([emptyCart])

    renderWithProviders(<CartPage />)

    expect(
      await screen.findByText('Tu carrito está vacío.'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Explorar productos' }),
    ).toHaveAttribute('href', '/')
  })

  it('dibuja las líneas con precio unitario y total', async () => {
    mockApi([cart])

    renderWithProviders(<CartPage />)

    expect(await screen.findByText('Robot')).toBeInTheDocument()
    expect(screen.getByText(/25,00\s*US\$/)).toBeInTheDocument()
    expect(screen.getAllByText(/50,00\s*US\$/)).toHaveLength(2)
    expect(screen.getByText('2 unidades')).toBeInTheDocument()
  })

  it('sube la cantidad con PATCH y refresca los totales', async () => {
    const updated: CartDto = {
      ...cart,
      items: [{ ...cart.items[0], quantity: 3, lineTotalCents: 7500 }],
      totalItems: 3,
      totalPriceCents: 7500,
    }

    mockApi(
      [cart, updated],
      { 'PATCH /api/cart/items/p1': jsonResponse(updated) },
    )

    const userEventApi = userEvent.setup()
    renderWithProviders(<CartPage />)

    await screen.findByText('Robot')
    await userEventApi.click(
      screen.getByRole('button', { name: 'Añadir una unidad de Robot' }),
    )

    expect(
      await screen.findByText('3', { selector: '.cart-quantity__value' }),
    ).toBeInTheDocument()
    expect(screen.getAllByText(/75,00\s*US\$/)).toHaveLength(2)

    const patchCall = fetchMock.mock.calls.find(([, init]) => init?.method === 'PATCH')
    expect(patchCall?.[1]).toEqual(
      expect.objectContaining({ body: JSON.stringify({ quantity: 3 }) }),
    )
  })

  it('quita una línea con DELETE', async () => {
    mockApi(
      [cart, emptyCart],
      { 'DELETE /api/cart/items/p1': jsonResponse(emptyCart) },
    )

    const userEventApi = userEvent.setup()
    renderWithProviders(<CartPage />)

    await screen.findByText('Robot')
    await userEventApi.click(
      screen.getByRole('button', { name: 'Quitar Robot del carrito' }),
    )

    expect(
      await screen.findByText('Tu carrito está vacío.'),
    ).toBeInTheDocument()
  })

  it('avisa cuando la cantidad supera el stock actual', async () => {
    const outOfStock: CartDto = {
      ...cart,
      items: [{ ...cart.items[0], quantity: 4, stock: 2, inStock: false }],
      totalItems: 4,
      totalPriceCents: 10000,
    }

    mockApi([outOfStock])
    renderWithProviders(<CartPage />)

    expect(
      await screen.findByText('Solo quedan 2 unidades disponibles.'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Añadir una unidad de Robot' }),
    ).toBeDisabled()
  })

  it('muestra el error de carga y permite reintentar', async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ user }))
      .mockResolvedValueOnce(jsonResponse({ error: 'boom' }, 500))
      .mockResolvedValueOnce(jsonResponse(emptyCart))

    const userEventApi = userEvent.setup()
    renderWithProviders(<CartPage />)

    expect(
      await screen.findByText(
        'No se pudo cargar el carrito. Inténtalo de nuevo.',
      ),
    ).toBeInTheDocument()

    await userEventApi.click(screen.getByRole('button', { name: 'Reintentar' }))

    expect(
      await screen.findByText('Tu carrito está vacío.'),
    ).toBeInTheDocument()
  })

  it('avisa si el pago no está configurado', async () => {
    mockApi([cart], {
      'POST /api/orders': jsonResponse(
        { error: 'payments_not_configured' },
        503,
      ),
    })

    const userEventApi = userEvent.setup()
    renderWithProviders(<CartPage />)

    await screen.findByText('Robot')
    await userEventApi.click(
      screen.getByRole('button', { name: 'Finalizar compra' }),
    )

    expect(
      await screen.findByText(
        'Los pagos no están configurados en este entorno.',
      ),
    ).toBeInTheDocument()
  })

  it('vacía el carrito tras confirmar', async () => {
    mockApi([cart], {
      'DELETE /api/cart': jsonResponse(emptyCart),
    })

    const userEventApi = userEvent.setup()
    renderWithProviders(<CartPage />)

    await screen.findByText('Robot')
    await userEventApi.click(screen.getByRole('button', { name: 'Vaciar carrito' }))

    // SweetAlert2 dibuja la confirmación fuera del árbol de React.
    await userEventApi.click(
      await screen.findByRole('button', { name: 'Sí, vaciar' }),
    )

    expect(
      await screen.findByText('Tu carrito está vacío.'),
    ).toBeInTheDocument()
  })

  it('muestra la confirmación de sesión caducada', async () => {
    mockApi([cart], {
      'PATCH /api/cart/items/p1': jsonResponse({ error: 'unauthorized' }, 401),
    })

    const userEventApi = userEvent.setup()
    renderWithProviders(<CartPage />)

    await screen.findByText('Robot')
    await userEventApi.click(
      screen.getByRole('button', { name: 'Añadir una unidad de Robot' }),
    )

    expect(
      await screen.findByText('Tu sesión ha caducado. Inicia sesión de nuevo.'),
    ).toBeInTheDocument()
  })
})
