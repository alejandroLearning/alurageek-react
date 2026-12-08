import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { loadSeedProducts } from '../src/scripts/seedData'

describe('loadSeedProducts', () => {
  it('convierte db.json al formato del modelo', async () => {
    const products = await loadSeedProducts()

    expect(products.length).toBeGreaterThan(0)

    for (const product of products) {
      expect(product.name.length).toBeGreaterThanOrEqual(2)
      expect(product.imageUrl).toMatch(/^https?:\/\//)
      expect(Number.isInteger(product.priceCents)).toBe(true)
      expect(product.priceCents).toBeGreaterThanOrEqual(0)
      expect(Number.isInteger(product.stock)).toBe(true)
    }
  })

  it('usa centavos enteros y descarta productos inválidos', async () => {
    const products = await loadSeedProducts(
      fileURLToPath(
        new URL('./fixtures/legacy-products.json', import.meta.url),
      ),
    )

    expect(products).toEqual([
      {
        name: 'Producto válido',
        description: '',
        priceCents: 1999,
        imageUrl: 'https://example.com/producto.png',
        stock: 10,
      },
    ])
  })
})
