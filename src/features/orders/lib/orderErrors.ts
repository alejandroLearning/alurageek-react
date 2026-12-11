import type { Translate } from '@/shared/i18n'
import { ApiError } from '@/shared/lib/http'

export type OrderErrorCode =
  | 'cart_empty'
  | 'insufficient_stock'
  | 'payments_not_configured'
  | 'payment_failed'
  | 'payment_not_completed'
  | 'payment_mismatch'
  | 'payment_not_started'
  | 'order_cancelled'
  | 'order_paid'
  | 'order_not_found'
  | 'unauthorized'
  | 'network'

export interface OrderError {
  code: OrderErrorCode
  productId?: string
  available?: number
}

interface ErrorPayload {
  error?: unknown
  productId?: unknown
  available?: unknown
}

const knownCodes: ReadonlySet<string> = new Set([
  'cart_empty',
  'insufficient_stock',
  'payments_not_configured',
  'payment_failed',
  'payment_not_completed',
  'payment_mismatch',
  'payment_not_started',
  'order_cancelled',
  'order_paid',
  'order_not_found',
])

/** Convierte un fallo de la API de pedidos en un código estable para la UI. */
export function toOrderError(caught: unknown): OrderError {
  if (!(caught instanceof ApiError)) {
    return { code: 'network' }
  }

  const payload = (caught.payload ?? {}) as ErrorPayload
  const code = typeof payload.error === 'string' ? payload.error : null

  if (code === 'insufficient_stock') {
    return {
      code,
      productId:
        typeof payload.productId === 'string' ? payload.productId : undefined,
      available:
        typeof payload.available === 'number' ? payload.available : undefined,
    }
  }

  if (code && knownCodes.has(code)) {
    return { code: code as OrderErrorCode }
  }

  if (caught.status === 401) {
    return { code: 'unauthorized' }
  }

  return { code: 'network' }
}

/** Mensaje traducido para mostrar al usuario. */
export function orderErrorMessage(t: Translate, error: OrderError): string {
  switch (error.code) {
    case 'cart_empty':
      return t('orders.errorCartEmpty')
    case 'insufficient_stock':
      return error.available === undefined
        ? t('orders.errorStock')
        : t('orders.errorStockWithCount', { count: error.available })
    case 'payments_not_configured':
      return t('orders.errorNotConfigured')
    case 'payment_failed':
      return t('orders.errorPayment')
    case 'payment_not_completed':
      return t('orders.errorNotCompleted')
    case 'payment_mismatch':
    case 'payment_not_started':
      return t('orders.errorPayment')
    case 'order_cancelled':
      return t('orders.errorCancelled')
    case 'order_paid':
      return t('orders.errorPaid')
    case 'order_not_found':
      return t('orders.errorNotFound')
    case 'unauthorized':
      return t('cart.errorUnauthorized')
    default:
      return t('orders.errorGeneric')
  }
}
