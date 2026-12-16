import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { CartDto } from '@shared/cart'
import { fetchCart } from '../api/cartApi'
import { useCartStore } from './cartStore'

vi.mock('../api/cartApi', () => ({
  fetchCart: vi.fn(),
  addCartItem: vi.fn(),
  updateCartItem: vi.fn(),
  removeCartItem: vi.fn(),
  clearCart: vi.fn(),
}))

const staleCart: CartDto = {
  items: [
    {
      productId: 'p1',
      name: 'Robot',
      imageUrl: 'https://example.com/robot.png',
      priceCents: 2500,
      quantity: 1,
      stock: 5,
      lineTotalCents: 2500,
      inStock: true,
    },
  ],
  totalItems: 1,
  totalPriceCents: 2500,
  updatedAt: '2026-12-15T10:00:00.000Z',
}

const emptyCart: CartDto = {
  items: [],
  totalItems: 0,
  totalPriceCents: 0,
  updatedAt: '2026-12-15T10:05:00.000Z',
}

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((done) => {
    resolve = done
  })
  return { promise, resolve }
}

beforeEach(() => {
  useCartStore.getState().reset()
  vi.mocked(fetchCart).mockReset()
})

describe('cartStore.refresh', () => {
  it('aplica el carrito nuevo aunque una carga anterior termine después', async () => {
    const firstLoad = deferred<CartDto>()
    const refreshLoad = deferred<CartDto>()

    vi.mocked(fetchCart)
      .mockReturnValueOnce(firstLoad.promise)
      .mockReturnValueOnce(refreshLoad.promise)

    // La carga inicial sale antes de confirmar el pago y se queda en vuelo.
    const load = useCartStore.getState().load()
    // `refresh` no se salta la petición aunque `isLoading` sea true.
    const refresh = useCartStore.getState().refresh()

    expect(fetchCart).toHaveBeenCalledTimes(2)

    refreshLoad.resolve(emptyCart)
    await refresh
    expect(useCartStore.getState().cart).toEqual(emptyCart)

    // La respuesta vieja llega tarde: no debe devolver los artículos.
    firstLoad.resolve(staleCart)
    await load

    expect(useCartStore.getState().cart).toEqual(emptyCart)
    expect(useCartStore.getState().isLoading).toBe(false)
    expect(useCartStore.getState().ready).toBe(true)
  })

  it('propaga el error sin borrar el carrito que ya había', async () => {
    useCartStore.setState({ cart: staleCart, ready: true })
    vi.mocked(fetchCart).mockRejectedValueOnce(new Error('sin red'))

    await useCartStore.getState().refresh()

    expect(useCartStore.getState().cart).toEqual(staleCart)
    expect(useCartStore.getState().error).toBe('network')
  })
})
