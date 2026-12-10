import { Types } from 'mongoose'
import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createApp } from '../src/app'
import { Cart } from '../src/models/cart'
import { Product } from '../src/models/product'
import { Session } from '../src/models/session'
import { User } from '../src/models/user'
import { authenticatedAgent } from './helpers/auth'
import { startTestDatabase, type TestDatabase } from './helpers/testDatabase'

const app = createApp()
let db: TestDatabase

type Agent = Awaited<ReturnType<typeof authenticatedAgent>>

beforeAll(async () => {
  db = await startTestDatabase()
  await Promise.all([User.init(), Session.init(), Cart.init()])
})

afterAll(async () => {
  await db.stop()
})

beforeEach(async () => {
  await Promise.all([
    Product.deleteMany({}),
    User.deleteMany({}),
    Session.deleteMany({}),
    Cart.deleteMany({}),
  ])
})

function validProduct(overrides: Record<string, unknown> = {}) {
  return {
    name: 'Figura de prueba',
    description: 'Edición coleccionista',
    priceCents: 2500,
    imageUrl: 'https://example.com/figura.png',
    stock: 5,
    ...overrides,
  }
}

async function createProduct(overrides: Record<string, unknown> = {}) {
  return Product.create(validProduct(overrides))
}

function userAgent(email = 'cliente@example.com'): Promise<Agent> {
  return authenticatedAgent(app, email, 'user')
}

function addItem(agent: Agent, productId: string, quantity?: number) {
  const body = quantity === undefined ? { productId } : { productId, quantity }
  return agent.post('/api/cart/items').send(body)
}

describe('GET /api/cart', () => {
  it('exige sesión', async () => {
    const response = await request(app).get('/api/cart')

    expect(response.status).toBe(401)
    expect(response.body).toEqual({ error: 'unauthorized' })
  })

  it('devuelve un carrito vacío si aún no existe', async () => {
    const agent = await userAgent()

    const response = await agent.get('/api/cart')

    expect(response.status).toBe(200)
    expect(response.body).toEqual({
      items: [],
      totalItems: 0,
      totalPriceCents: 0,
      updatedAt: null,
    })
  })
})

describe('POST /api/cart/items', () => {
  it('añade un producto y calcula los totales en la API', async () => {
    const agent = await userAgent()
    const product = await createProduct()

    const response = await addItem(agent, product._id.toString(), 2)

    expect(response.status).toBe(200)
    expect(response.body.items).toEqual([
      {
        productId: product._id.toString(),
        name: 'Figura de prueba',
        imageUrl: 'https://example.com/figura.png',
        priceCents: 2500,
        quantity: 2,
        stock: 5,
        lineTotalCents: 5000,
        inStock: true,
      },
    ])
    expect(response.body.totalItems).toBe(2)
    expect(response.body.totalPriceCents).toBe(5000)
    expect(response.body.updatedAt).toMatch(
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/,
    )
  })

  it('añade una unidad si no se envía cantidad', async () => {
    const agent = await userAgent()
    const product = await createProduct()

    const response = await addItem(agent, product._id.toString())

    expect(response.status).toBe(200)
    expect(response.body.items[0].quantity).toBe(1)
    expect(response.body.totalItems).toBe(1)
  })

  it('fusiona las líneas del mismo producto', async () => {
    const agent = await userAgent()
    const product = await createProduct()

    await addItem(agent, product._id.toString(), 2)
    const response = await addItem(agent, product._id.toString(), 1)

    expect(response.status).toBe(200)
    expect(response.body.items).toHaveLength(1)
    expect(response.body.items[0].quantity).toBe(3)
    expect(response.body.totalItems).toBe(3)
    expect(response.body.totalPriceCents).toBe(7500)
  })

  it('suma productos distintos', async () => {
    const agent = await userAgent()
    const first = await createProduct()
    const second = await createProduct({
      name: 'Taza',
      priceCents: 1000,
      imageUrl: 'https://example.com/taza.png',
      stock: 3,
    })

    await addItem(agent, first._id.toString(), 2)
    const response = await addItem(agent, second._id.toString(), 1)

    expect(response.status).toBe(200)
    expect(response.body.items).toHaveLength(2)
    expect(response.body.totalItems).toBe(3)
    expect(response.body.totalPriceCents).toBe(6000)
  })

  it('no supera el stock disponible y no modifica el carrito', async () => {
    const agent = await userAgent()
    const product = await createProduct({ stock: 2 })

    await addItem(agent, product._id.toString(), 1)
    const response = await addItem(agent, product._id.toString(), 2)

    expect(response.status).toBe(409)
    expect(response.body).toEqual({ error: 'insufficient_stock', available: 1 })

    const cart = await agent.get('/api/cart')
    expect(cart.body.items[0].quantity).toBe(1)
  })

  it('rechaza productos sin stock', async () => {
    const agent = await userAgent()
    const product = await createProduct({ stock: 0 })

    const response = await addItem(agent, product._id.toString(), 1)

    expect(response.status).toBe(409)
    expect(response.body).toEqual({ error: 'insufficient_stock', available: 0 })
  })

  it('limita la cantidad total fusionada a 99 unidades', async () => {
    const agent = await userAgent()
    const product = await createProduct({ stock: 200 })

    await addItem(agent, product._id.toString(), 60)
    const response = await addItem(agent, product._id.toString(), 60)

    expect(response.status).toBe(409)
    expect(response.body).toEqual({ error: 'quantity_limit', max: 99 })

    const cart = await agent.get('/api/cart')
    expect(cart.body.items[0].quantity).toBe(60)
  })

  it('devuelve 404 si el producto no existe', async () => {
    const agent = await userAgent()

    const response = await addItem(agent, new Types.ObjectId().toString(), 1)

    expect(response.status).toBe(404)
    expect(response.body).toEqual({ error: 'product_not_found' })
  })

  it('valida el cuerpo', async () => {
    const agent = await userAgent()

    for (const body of [
      { productId: 'no-es-un-id', quantity: 1 },
      { productId: new Types.ObjectId().toString(), quantity: 0 },
      { productId: new Types.ObjectId().toString(), quantity: 100 },
    ]) {
      const response = await agent.post('/api/cart/items').send(body)
      expect(response.status).toBe(400)
      expect(response.body.error).toBe('invalid_body')
    }
  })

  it('usa el precio actual del producto al leer el carrito', async () => {
    const agent = await userAgent()
    const product = await createProduct({ priceCents: 2500 })

    await addItem(agent, product._id.toString(), 2)
    await Product.updateOne({ _id: product._id }, { $set: { priceCents: 3000 } })

    const response = await agent.get('/api/cart')

    expect(response.body.items[0].priceCents).toBe(3000)
    expect(response.body.items[0].lineTotalCents).toBe(6000)
    expect(response.body.totalPriceCents).toBe(6000)
  })
})

describe('PATCH /api/cart/items/:productId', () => {
  it('cambia la cantidad y recalcula los totales', async () => {
    const agent = await userAgent()
    const product = await createProduct()

    await addItem(agent, product._id.toString(), 1)
    const response = await agent
      .patch(`/api/cart/items/${product._id.toString()}`)
      .send({ quantity: 4 })

    expect(response.status).toBe(200)
    expect(response.body.items[0].quantity).toBe(4)
    expect(response.body.totalItems).toBe(4)
    expect(response.body.totalPriceCents).toBe(10000)
  })

  it('elimina la línea cuando la cantidad es 0', async () => {
    const agent = await userAgent()
    const product = await createProduct()

    await addItem(agent, product._id.toString(), 2)
    const response = await agent
      .patch(`/api/cart/items/${product._id.toString()}`)
      .send({ quantity: 0 })

    expect(response.status).toBe(200)
    expect(response.body.items).toEqual([])
    expect(response.body.totalItems).toBe(0)
  })

  it('rechaza cantidades por encima del stock', async () => {
    const agent = await userAgent()
    const product = await createProduct({ stock: 3 })

    await addItem(agent, product._id.toString(), 1)
    const response = await agent
      .patch(`/api/cart/items/${product._id.toString()}`)
      .send({ quantity: 4 })

    expect(response.status).toBe(409)
    expect(response.body).toEqual({ error: 'insufficient_stock', available: 3 })
  })

  it('devuelve 404 si el producto no está en el carrito', async () => {
    const agent = await userAgent()
    const product = await createProduct()

    const response = await agent
      .patch(`/api/cart/items/${product._id.toString()}`)
      .send({ quantity: 1 })

    expect(response.status).toBe(404)
    expect(response.body).toEqual({ error: 'not_in_cart' })
  })

  it('valida el id y la cantidad', async () => {
    const agent = await userAgent()
    const product = await createProduct()

    const invalidId = await agent
      .patch('/api/cart/items/no-es-un-id')
      .send({ quantity: 1 })
    expect(invalidId.status).toBe(400)
    expect(invalidId.body.error).toBe('invalid_id')

    const invalidQuantity = await agent
      .patch(`/api/cart/items/${product._id.toString()}`)
      .send({ quantity: 100 })
    expect(invalidQuantity.status).toBe(400)
    expect(invalidQuantity.body.error).toBe('invalid_body')
  })
})

describe('DELETE /api/cart', () => {
  it('elimina una línea concreta', async () => {
    const agent = await userAgent()
    const first = await createProduct()
    const second = await createProduct({
      name: 'Taza',
      imageUrl: 'https://example.com/taza.png',
    })

    await addItem(agent, first._id.toString(), 1)
    await addItem(agent, second._id.toString(), 1)

    const response = await agent.delete(
      `/api/cart/items/${first._id.toString()}`,
    )

    expect(response.status).toBe(200)
    expect(response.body.items).toHaveLength(1)
    expect(response.body.items[0].productId).toBe(second._id.toString())
    expect(response.body.totalItems).toBe(1)
  })

  it('devuelve 404 al borrar una línea inexistente', async () => {
    const agent = await userAgent()
    const product = await createProduct()

    const first = await agent.delete(`/api/cart/items/${product._id.toString()}`)
    expect(first.status).toBe(404)

    await addItem(agent, product._id.toString(), 1)
    await agent.delete(`/api/cart/items/${product._id.toString()}`)

    const second = await agent.delete(`/api/cart/items/${product._id.toString()}`)
    expect(second.status).toBe(404)
    expect(second.body).toEqual({ error: 'not_in_cart' })
  })

  it('vacía el carrito completo', async () => {
    const agent = await userAgent()
    const product = await createProduct()

    await addItem(agent, product._id.toString(), 2)
    const response = await agent.delete('/api/cart')

    expect(response.status).toBe(200)
    expect(response.body.items).toEqual([])
    expect(response.body.totalItems).toBe(0)
    expect(response.body.totalPriceCents).toBe(0)
  })
})

describe('estado del carrito', () => {
  it('separa los carritos de cada cuenta', async () => {
    const ana = await userAgent('ana@example.com')
    const luis = await userAgent('luis@example.com')
    const product = await createProduct()

    await addItem(ana, product._id.toString(), 2)

    const luisCart = await luis.get('/api/cart')
    expect(luisCart.body.items).toEqual([])

    const anaCart = await ana.get('/api/cart')
    expect(anaCart.body.items[0].quantity).toBe(2)
  })

  it('elimina las líneas de productos borrados', async () => {
    const agent = await userAgent()
    const kept = await createProduct()
    const deleted = await createProduct({
      name: 'Descontinuado',
      imageUrl: 'https://example.com/viejo.png',
    })

    await addItem(agent, kept._id.toString(), 1)
    await addItem(agent, deleted._id.toString(), 1)
    await Product.deleteOne({ _id: deleted._id })

    const response = await agent.get('/api/cart')

    expect(response.body.items).toHaveLength(1)
    expect(response.body.items[0].productId).toBe(kept._id.toString())

    const stored = await Cart.findOne({})
    expect(stored?.items).toHaveLength(1)
  })

  it('marca inStock false si el stock baja por debajo de la cantidad', async () => {
    const agent = await userAgent()
    const product = await createProduct({ stock: 5 })

    await addItem(agent, product._id.toString(), 3)
    await Product.updateOne({ _id: product._id }, { $set: { stock: 1 } })

    const response = await agent.get('/api/cart')

    expect(response.body.items[0]).toMatchObject({
      quantity: 3,
      stock: 1,
      inStock: false,
    })
    expect(response.body.totalItems).toBe(3)
  })
})
