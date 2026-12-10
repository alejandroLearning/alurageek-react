import { describe, expect, it } from 'vitest'
import { formatPrice } from './format'

describe('formatPrice', () => {
  it('convierte centavos a un precio en dólares con dos decimales', () => {
    expect(formatPrice(2500)).toBe('$25.00')
    expect(formatPrice(2599)).toBe('$25.99')
    expect(formatPrice(0)).toBe('$0.00')
  })

  it('respeta el locale de la interfaz', () => {
    // Intl usa un espacio duro entre el número y la moneda en español.
    expect(formatPrice(2500, 'es')).toMatch(/^25,00\s*US\$$/)
  })
})
