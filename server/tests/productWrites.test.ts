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

function validBody() {
  return {
    name: 'Robot de prueba',
    description: 'Figura articulada',
    priceCents: 2599,
    imageUrl: 'https://example.com/robot.png',
    stock: 4,
  }
}

async function createProduct(overrides: Record<string, unknown> = {}) {
  const response = await request(app)
    .post('/api/products')
    .send({ ...validBody(), ...overrides })

  expect(response.status).toBe(201)
  return response.body as { id: string }
}

describe('POST /api/products', () => {
  it('crea un producto y devuelve 201 con Location', async () => {
    const response = await request(app).post('/api/products').send(validBody())

    expect(response.status).toBe(201)
    expect(response.headers.location).toBe(
      `/api/products/${response.body.id}`,
    )
    expect(response.body).toMatchObject(validBody())
    expect(response.body.id).toBeTypeOf('string')
    expect(response.body.createdAt).toBeTypeOf('string')
    expect(response.body.updatedAt).toBeTypeOf('string')
  })

  it('aplica los valores por defecto de descripción y stock', async () => {
    const response = await request(app).post('/api/products').send({
      name: 'Producto mínimo',
      priceCents: 100,
      imageUrl: 'https://example.com/minimo.png',
    })

    expect(response.status).toBe(201)
    expect(response.body.description).toBe('')
    expect(response.body.stock).toBe(0)
  })

  it('ignora campos desconocidos como _id o id', async () => {
    const response = await request(app).post('/api/products').send({
      ...validBody(),
      _id: new Types.ObjectId().toString(),
      id: 'inyectado',
      role: 'admin',
    })

    expect(response.status).toBe(201)
    expect(response.body.id).not.toBe('inyectado')
    expect(response.body.role).toBeUndefined()
  })

  it('rechaza un cuerpo inválido con el detalle de cada campo', async () => {
    const response = await request(app).post('/api/products').send({
      name: 'A',
      priceCents: 10.5,
      imageUrl: 'ftp://example.com/no.png',
      stock: -1,
    })

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('invalid_body')

    const fields = response.body.details.map(
      (detail: { field: string }) => detail.field,
    )
    expect(fields).toEqual(
      expect.arrayContaining(['name', 'priceCents', 'imageUrl', 'stock']),
    )
  })

  it('rechaza JSON mal formado', async () => {
    const response = await request(app)
      .post('/api/products')
      .set('Content-Type', 'application/json')
      .send('{"name":')

    expect(response.status).toBe(400)
    expect(response.body).toEqual({ error: 'invalid_json' })
  })
})

describe('GET /api/products/:id', () => {
  it('devuelve el producto por id', async () => {
    const created = await createProduct()

    const response = await request(app).get(`/api/products/${created.id}`)

    expect(response.status).toBe(200)
    expect(response.body.id).toBe(created.id)
    expect(response.body.name).toBe('Robot de prueba')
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

describe('PUT /api/products/:id', () => {
  it('reemplaza el producto y restablece los valores por defecto', async () => {
    const created = await createProduct()

    const response = await request(app)
      .put(`/api/products/${created.id}`)
      .send({
        name: 'Robot reemplazado',
        priceCents: 999,
        imageUrl: 'https://example.com/nuevo.png',
      })

    expect(response.status).toBe(200)
    expect(response.body).toMatchObject({
      id: created.id,
      name: 'Robot reemplazado',
      priceCents: 999,
      imageUrl: 'https://example.com/nuevo.png',
      description: '',
      stock: 0,
    })
  })

  it('exige los campos obligatorios', async () => {
    const created = await createProduct()

    const response = await request(app)
      .put(`/api/products/${created.id}`)
      .send({ name: 'Solo nombre' })

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('invalid_body')
    expect(response.body.details.map((d: { field: string }) => d.field)).toEqual(
      expect.arrayContaining(['priceCents', 'imageUrl']),
    )
  })
})

describe('PATCH /api/products/:id', () => {
  it('modifica solo los campos enviados', async () => {
    const created = await createProduct()

    const response = await request(app)
      .patch(`/api/products/${created.id}`)
      .send({ name: 'Robot actualizado' })

    expect(response.status).toBe(200)
    expect(response.body).toMatchObject({
      id: created.id,
      name: 'Robot actualizado',
      description: 'Figura articulada',
      priceCents: 2599,
      stock: 4,
    })
  })

  it('rechaza un cuerpo vacío', async () => {
    const created = await createProduct()

    const response = await request(app)
      .patch(`/api/products/${created.id}`)
      .send({})

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('invalid_body')
  })

  it('rechaza valores inválidos', async () => {
    const created = await createProduct()

    const response = await request(app)
      .patch(`/api/products/${created.id}`)
      .send({ stock: 1.5 })

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('invalid_body')
    expect(response.body.details[0].field).toBe('stock')
  })

  it('devuelve 404 si el producto no existe', async () => {
    const response = await request(app)
      .patch(`/api/products/${new Types.ObjectId().toString()}`)
      .send({ name: 'Fantasma' })

    expect(response.status).toBe(404)
    expect(response.body).toEqual({ error: 'not_found' })
  })
})

describe('DELETE /api/products/:id', () => {
  it('borra el producto y devuelve 204', async () => {
    const created = await createProduct()

    const response = await request(app).delete(`/api/products/${created.id}`)
    expect(response.status).toBe(204)
    expect(response.body).toEqual({})

    const afterDelete = await request(app).get(`/api/products/${created.id}`)
    expect(afterDelete.status).toBe(404)
  })

  it('devuelve 404 al borrar dos veces', async () => {
    const created = await createProduct()

    await request(app).delete(`/api/products/${created.id}`).expect(204)
    const response = await request(app).delete(`/api/products/${created.id}`)

    expect(response.status).toBe(404)
    expect(response.body).toEqual({ error: 'not_found' })
  })

  it('devuelve 400 si el id no es válido', async () => {
    const response = await request(app).delete('/api/products/123')

    expect(response.status).toBe(400)
    expect(response.body).toEqual({ error: 'invalid_id' })
  })
})
