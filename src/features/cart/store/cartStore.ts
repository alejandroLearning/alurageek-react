import { create } from 'zustand'
import type { CartDto } from '@shared/cart'
import {
  addCartItem,
  clearCart,
  fetchCart,
  removeCartItem,
  updateCartItem,
} from '../api/cartApi'
import { toCartError, type CartError, type CartErrorCode } from '../lib/cartErrors'

interface CartState {
  cart: CartDto | null
  isLoading: boolean
  isMutating: boolean
  error: CartErrorCode | null
  /** true cuando la primera carga (con o sin sesión) ya terminó. */
  ready: boolean
  load: () => Promise<void>
  addItem: (productId: string, quantity?: number) => Promise<CartError | null>
  setQuantity: (productId: string, quantity: number) => Promise<CartError | null>
  removeItem: (productId: string) => Promise<CartError | null>
  clear: () => Promise<CartError | null>
  reset: () => void
}

const initialState = {
  cart: null,
  isLoading: false,
  isMutating: false,
  error: null,
  ready: false,
}

/**
 * Estado del carrito en el cliente. La fuente de verdad es la API: cada
 * mutación devuelve el carrito completo y se guarda tal cual. Zustand solo
 * evita pasar props y permite compartir el contador del header.
 */
export const useCartStore = create<CartState>()((set, get) => {
  async function mutate(
    operation: () => Promise<CartDto>,
  ): Promise<CartError | null> {
    set({ isMutating: true, error: null })

    try {
      const cart = await operation()
      set({ cart, isMutating: false, ready: true })
      return null
    } catch (caught) {
      const error = toCartError(caught)
      set((state) => ({
        cart: error.code === 'unauthorized' ? null : state.cart,
        isMutating: false,
        error: error.code,
      }))
      return error
    }
  }

  return {
    ...initialState,

    load: async () => {
      // El layout y la página pueden montarse a la vez: una sola petición.
      if (get().isLoading) return

      set({ isLoading: true, error: null })

      try {
        const cart = await fetchCart()
        set({ cart, isLoading: false, ready: true })
      } catch (caught) {
        const error = toCartError(caught)
        set((state) => ({
          cart: error.code === 'unauthorized' ? null : state.cart,
          isLoading: false,
          error: error.code === 'unauthorized' ? null : error.code,
          ready: true,
        }))
      }
    },

    addItem: (productId, quantity = 1) =>
      mutate(() => addCartItem(productId, quantity)),

    setQuantity: (productId, quantity) =>
      mutate(() => updateCartItem(productId, quantity)),

    removeItem: (productId) => mutate(() => removeCartItem(productId)),

    clear: () => mutate(() => clearCart()),

    reset: () => set(initialState),
  }
})
