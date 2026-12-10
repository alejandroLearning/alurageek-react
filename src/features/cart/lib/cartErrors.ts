import type { Translate } from '@/shared/i18n'
import { ApiError } from '@/shared/lib/http'

export type CartErrorCode =
  | 'insufficient_stock'
  | 'quantity_limit'
  | 'product_not_found'
  | 'not_in_cart'
  | 'unauthorized'
  | 'network'

export interface CartError {
  code: CartErrorCode
  available?: number
  max?: number
}

interface ErrorPayload {
  error?: unknown
  available?: unknown
  max?: unknown
}

const knownCodes: ReadonlySet<string> = new Set([
  'insufficient_stock',
  'quantity_limit',
  'product_not_found',
  'not_in_cart',
])

/** Traduce un fallo de la API del carrito a un código estable para la UI. */
export function toCartError(caught: unknown): CartError {
  if (!(caught instanceof ApiError)) {
    return { code: 'network' }
  }

  const payload = (caught.payload ?? {}) as ErrorPayload
  const code = typeof payload.error === 'string' ? payload.error : null

  if (code === 'insufficient_stock') {
    return {
      code,
      available:
        typeof payload.available === 'number' ? payload.available : 0,
    }
  }

  if (code === 'quantity_limit') {
    return {
      code,
      max: typeof payload.max === 'number' ? payload.max : 99,
    }
  }

  if (code && knownCodes.has(code)) {
    return { code: code as CartErrorCode }
  }

  if (caught.status === 401) {
    return { code: 'unauthorized' }
  }

  return { code: 'network' }
}

/** Mensaje traducido para mostrar al usuario. */
export function cartErrorMessage(t: Translate, error: CartError): string {
  switch (error.code) {
    case 'insufficient_stock':
      return t('cart.errorStock', { count: error.available ?? 0 })
    case 'quantity_limit':
      return t('cart.errorQuantityLimit', { max: error.max ?? 99 })
    case 'product_not_found':
      return t('cart.errorProduct')
    case 'not_in_cart':
      return t('cart.errorNotInCart')
    case 'unauthorized':
      return t('cart.errorUnauthorized')
    default:
      return t('cart.errorGeneric')
  }
}
