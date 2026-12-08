import { describe, expect, it } from 'vitest'
import { Product } from '../src/models/product'

function validProduct() {
  return new Product({
    name: 'Robot de prueba',
    priceCents: 2500,
    imageUrl: 'https://example.com/robot.png',
    stock: 3,
  })
}

describe('modelo Product', () => {
  it('acepta un producto válido y aplica valores por defecto', async () => {
    const product = new Product({
      name: 'Robot de prueba',
      priceCents: 2500,
      imageUrl: 'https://example.com/robot.png',
    })

    await expect(product.validate()).resolves.toBeUndefined()
    expect(product.description).toBe('')
    expect(product.stock).toBe(0)
  })

  it('rechaza precios con decimales', async () => {
    const product = validProduct()
    product.priceCents = 25.5

    await expect(product.validate()).rejects.toThrow(/priceCents/)
  })

  it('rechaza stock negativo', async () => {
    const product = validProduct()
    product.stock = -1

    await expect(product.validate()).rejects.toThrow(/stock/)
  })

  it('rechaza imágenes que no son http(s)', async () => {
    const product = validProduct()
    product.imageUrl = 'javascript:alert(1)'

    await expect(product.validate()).rejects.toThrow(/imageUrl/)
  })

  it('exige un nombre de al menos dos caracteres', async () => {
    const product = validProduct()
    product.name = 'A'

    await expect(product.validate()).rejects.toThrow(/name/)
  })
})
