import { Types } from 'mongoose'
import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createApp } from '../src/app'
import { Product } from '../src/models/product'
import { startTestDatabase, type TestDatabase } from './helpers/testDatabase'

const app = createApp()
let db: TestDatabase

beforeAll(async () => {
  db = await startTestDatabase()
})

afterAll(async () => {
  await db.stop()
})

beforeEach(async () => {
  await Product.deleteMany({})
})

async function createProducts(count: number): Promise<void> {
  for (let index = 1; index <= count; index += 1) {
    await Product.create({
      name: `Figura ${String(index).padStart(2, '0')}`,
      description:
        index % 2 === 0 ? 'Edición coleccionista' : 'Figura de acción',
      priceCents: index * 100,
      imageUrl: `https://example.com/producto-${index}.png`,
      stock: 5,
    })
  }
}

describe('GET /api/products', () => {
  it('devuelve la primera página ordenada de más nuevo a más antiguo', async () => {
    await createProducts(25)

    const response = await request(app).get('/api/products')

    expect(response.status).toBe(200)
    expect(response.body.pagination).toEqual({
      page: 1,
      limit: 12,
      total: 25,
      stockTotal: 125,
      totalPages: 3,
    })
    expect(response.body.items).toHaveLength(12)
    expect(response.body.items[0].name).toBe('Figura 25')
    expect(response.body.items[0]).toMatchObject({
      description: 'Figura de acción',
      priceCents: 2500,
      imageUrl: 'https://example.com/producto-25.png',
      stock: 5,
    })
    expect(response.body.items[0].id).toBeTypeOf('string')
    expect(response.body.items[0].createdAt).toMatch(
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/,
    )
  })

  it('respeta page y limit', async () => {
    await createProducts(25)

    const response = await request(app).get('/api/products?page=3&limit=10')

    expect(response.status).toBe(200)
    expect(response.body.pagination).toEqual({
      page: 3,
      limit: 10,
      total: 25,
      stockTotal: 125,
      totalPages: 3,
    })
    expect(response.body.items).toHaveLength(5)
    expect(response.body.items.at(-1)?.name).toBe('Figura 01')
  })

  it('busca en nombre y descripción sin distinguir mayúsculas', async () => {
    await createProducts(25)

    const byName = await request(app).get('/api/products?search=FIGURA%2013')
    expect(byName.status).toBe(200)
    expect(byName.body.items).toHaveLength(1)
    expect(byName.body.items[0].name).toBe('Figura 13')

    const byDescription = await request(app).get(
      '/api/products?search=coleccionista',
    )
    expect(byDescription.status).toBe(200)
    expect(byDescription.body.pagination.total).toBe(12)
  })

  it('trata los caracteres especiales como texto literal', async () => {
    await createProducts(3)

    const response = await request(app).get('/api/products?search=.*')

    expect(response.status).toBe(200)
    expect(response.body.items).toEqual([])
    expect(response.body.pagination.total).toBe(0)
  })

  it('devuelve una lista vacía si no hay productos', async () => {
    const response = await request(app).get('/api/products')

    expect(response.status).toBe(200)
    expect(response.body).toEqual({
      items: [],
      pagination: {
        page: 1,
        limit: 12,
        total: 0,
        stockTotal: 0,
        totalPages: 0,
      },
    })
  })

  it('rechaza límites fuera de rango', async () => {
    const response = await request(app).get('/api/products?limit=500')

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('invalid_query')
    expect(response.body.details[0].field).toBe('limit')
  })

  it('rechaza páginas que no son números enteros', async () => {
    const response = await request(app).get('/api/products?page=abc')

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('invalid_query')
  })
})

describe('GET /api/products/:id', () => {
  it('devuelve el producto por id', async () => {
    await createProducts(1)
    const [product] = await Product.find()

    const response = await request(app).get(`/api/products/${product._id}`)

    expect(response.status).toBe(200)
    expect(response.body.id).toBe(product._id.toString())
    expect(response.body.name).toBe('Figura 01')
  })

  it('devuelve 400 si el id no es válido', async () => {
    const response = await request(app).get('/api/products/no-es-un-id')

    expect(response.status).toBe(400)
    expect(response.body).toEqual({ error: 'invalid_id' })
  })

  it('devuelve 404 si el producto no existe', async () => {
    const response = await request(app).get(
      `/api/products/${new Types.ObjectId().toString()}`,
    )

    expect(response.status).toBe(404)
    expect(response.body).toEqual({ error: 'not_found' })
  })
})
