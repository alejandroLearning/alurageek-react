import type { CartDto } from '@shared/cart'
import { requestJson } from '@/shared/lib/http'

const CART_PATH = '/api/cart'

export function fetchCart(): Promise<CartDto> {
  return requestJson<CartDto>('', CART_PATH)
}

export function addCartItem(
  productId: string,
  quantity = 1,
): Promise<CartDto> {
  return requestJson<CartDto>('', `${CART_PATH}/items`, {
    method: 'POST',
    body: { productId, quantity },
  })
}

export function updateCartItem(
  productId: string,
  quantity: number,
): Promise<CartDto> {
  return requestJson<CartDto>(
    '',
    `${CART_PATH}/items/${encodeURIComponent(productId)}`,
    { method: 'PATCH', body: { quantity } },
  )
}

export function removeCartItem(productId: string): Promise<CartDto> {
  return requestJson<CartDto>(
    '',
    `${CART_PATH}/items/${encodeURIComponent(productId)}`,
    { method: 'DELETE' },
  )
}

export function clearCart(): Promise<CartDto> {
  return requestJson<CartDto>('', CART_PATH, { method: 'DELETE' })
}
