import { describe, expect, it } from 'vitest'
import { translate } from '@/shared/i18n'
import { ApiError } from '@/shared/lib/http'
import { orderErrorMessage, toOrderError } from './orderErrors'

describe('toOrderError', () => {
  it('conserva el stock disponible y el producto', () => {
    const caught = new ApiError('conflicto', 409, {
      error: 'insufficient_stock',
      productId: 'p1',
      available: 2,
    })

    expect(toOrderError(caught)).toEqual({
      code: 'insufficient_stock',
      productId: 'p1',
      available: 2,
    })
  })

  it('reconoce los códigos de pedidos y pagos', () => {
    for (const code of [
      'cart_empty',
      'payments_not_configured',
      'payment_failed',
      'payment_not_completed',
      'payment_not_started',
      'order_cancelled',
      'order_paid',
      'order_not_found',
    ]) {
      expect(toOrderError(new ApiError('x', 409, { error: code }))).toEqual({
        code,
      })
    }
  })

  it('traduce un 401 y los fallos desconocidos', () => {
    expect(toOrderError(new ApiError('x', 401, { error: 'unauthorized' }))).toEqual(
      { code: 'unauthorized' },
    )
    expect(toOrderError(new Error('boom'))).toEqual({ code: 'network' })
  })
})

describe('orderErrorMessage', () => {
  const t = (key: Parameters<typeof translate>[1], vars?: Record<string, string | number>) =>
    translate('es', key, vars)

  it('muestra el stock restante cuando la API lo envía', () => {
    expect(
      orderErrorMessage(t, { code: 'insufficient_stock', available: 2 }),
    ).toBe('Solo quedan 2 unidades de un producto.')
  })

  it('avisa cuando los pagos no están configurados', () => {
    expect(orderErrorMessage(t, { code: 'payments_not_configured' })).toBe(
      'Los pagos no están configurados en este entorno.',
    )
  })

  it('traduce pedidos inexistentes o cancelados', () => {
    expect(orderErrorMessage(t, { code: 'order_not_found' })).toBe(
      'Ese pedido no existe.',
    )
    expect(orderErrorMessage(t, { code: 'order_cancelled' })).toBe(
      'Ese pedido ya está cancelado.',
    )
    expect(orderErrorMessage(t, { code: 'order_paid' })).toBe(
      'Ese pedido ya está pagado.',
    )
  })
})
