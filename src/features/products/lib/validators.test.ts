import { describe, expect, it } from 'vitest'
import {
  validateName,
  validatePrice,
  validateProductForm,
  validateStock,
  validateUrl,
} from './validators'

describe('validateName', () => {
  it('acepta nombres de 3 a 13 caracteres permitidos', () => {
    expect(validateName('abc')).toBe(true)
    expect(validateName('Robot 1')).toBe(true)
    expect(validateName("nino's")).toBe(true)
    expect(validateName('a'.repeat(13))).toBe(true)
  })

  it('rechaza nombres demasiado cortos, largos o con caracteres no permitidos', () => {
    expect(validateName('ab')).toBe(false)
    expect(validateName('a'.repeat(14))).toBe(false)
    expect(validateName('robot_1')).toBe(false)
    expect(validateName('robot!')).toBe(false)
    expect(validateName('')).toBe(false)
  })
})

describe('validatePrice', () => {
  it('acepta enteros entre 0 y 99999', () => {
    expect(validatePrice('0')).toBe(true)
    expect(validatePrice('25')).toBe(true)
    expect(validatePrice('99999')).toBe(true)
  })

  it('rechaza vacíos, decimales, negativos y fuera de rango', () => {
    expect(validatePrice('')).toBe(false)
    expect(validatePrice('1.5')).toBe(false)
    expect(validatePrice('-1')).toBe(false)
    expect(validatePrice('100000')).toBe(false)
    expect(validatePrice('abc')).toBe(false)
  })
})

describe('validateStock', () => {
  it('acepta enteros entre 0 y 1000000', () => {
    expect(validateStock('0')).toBe(true)
    expect(validateStock('10')).toBe(true)
    expect(validateStock('1000000')).toBe(true)
  })

  it('rechaza vacíos, decimales, negativos y fuera de rango', () => {
    expect(validateStock('')).toBe(false)
    expect(validateStock('1.5')).toBe(false)
    expect(validateStock('-1')).toBe(false)
    expect(validateStock('1000001')).toBe(false)
    expect(validateStock('abc')).toBe(false)
  })
})

describe('validateUrl', () => {
  it('acepta URLs construibles por el navegador', () => {
    expect(validateUrl('https://example.com/image.png')).toBe(true)
    expect(validateUrl('http://localhost:3000')).toBe(true)
  })

  it('rechaza textos que no son URLs', () => {
    expect(validateUrl('')).toBe(false)
    expect(validateUrl('no-es-una-url')).toBe(false)
  })
})

describe('validateProductForm', () => {
  it('devuelve el resultado de cada campo', () => {
    expect(
      validateProductForm({
        name: 'Robot',
        price: '25',
        url: 'https://example.com/a.png',
        stock: '10',
      }),
    ).toEqual({ name: true, price: true, url: true, stock: true })

    expect(
      validateProductForm({
        name: 'ab',
        price: 'x',
        url: 'nope',
        stock: '',
      }),
    ).toEqual({
      name: false,
      price: false,
      url: false,
      stock: false,
    })
  })
})
