import { describe, expect, it } from 'vitest'
import { translate } from '@/shared/i18n'
import { ApiError } from '@/shared/lib/http'
import { cartErrorMessage, toCartError } from './cartErrors'

describe('toCartError', () => {
  it('conserva el stock disponible al quedarse corto', () => {
    const caught = new ApiError('conflicto', 409, {
      error: 'insufficient_stock',
      available: 2,
    })

    expect(toCartError(caught)).toEqual({
      code: 'insufficient_stock',
      available: 2,
    })
  })

  it('conserva el máximo de unidades', () => {
    const caught = new ApiError('conflicto', 409, {
      error: 'quantity_limit',
      max: 99,
    })

    expect(toCartError(caught)).toEqual({ code: 'quantity_limit', max: 99 })
  })

  it('reconoce productos y líneas que ya no existen', () => {
    expect(
      toCartError(new ApiError('no', 404, { error: 'product_not_found' })),
    ).toEqual({ code: 'product_not_found' })
    expect(
      toCartError(new ApiError('no', 404, { error: 'not_in_cart' })),
    ).toEqual({ code: 'not_in_cart' })
  })

  it('traduce un 401 a sesión caducada', () => {
    expect(toCartError(new ApiError('no', 401, { error: 'unauthorized' }))).toEqual({
      code: 'unauthorized',
    })
  })

  it('cae en error de red ante fallos desconocidos', () => {
    expect(toCartError(new Error('boom'))).toEqual({ code: 'network' })
    expect(toCartError(new ApiError('boom', 500))).toEqual({ code: 'network' })
  })
})

describe('cartErrorMessage', () => {
  const t = (key: Parameters<typeof translate>[1], vars?: Record<string, string | number>) =>
    translate('es', key, vars)

  it('muestra cuántas unidades quedan', () => {
    expect(
      cartErrorMessage(t, { code: 'insufficient_stock', available: 2 }),
    ).toBe('Solo hay 2 unidades disponibles.')
  })

  it('muestra el límite por producto', () => {
    expect(cartErrorMessage(t, { code: 'quantity_limit', max: 99 })).toBe(
      'Máximo 99 unidades por producto.',
    )
  })

  it('traduce el resto de códigos', () => {
    expect(cartErrorMessage(t, { code: 'not_in_cart' })).toBe(
      'Ese producto ya no está en el carrito.',
    )
    expect(cartErrorMessage(t, { code: 'unauthorized' })).toBe(
      'Tu sesión ha caducado. Inicia sesión de nuevo.',
    )
    expect(cartErrorMessage(t, { code: 'network' })).toBe(
      'No se pudo actualizar el carrito. Inténtalo de nuevo.',
    )
  })
})
