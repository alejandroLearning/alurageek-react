import { Types } from 'mongoose'
import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createApp } from '../src/app'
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
  await Promise.all([User.init(), Session.init()])
})

afterAll(async () => {
  await db.stop()
})

beforeEach(async () => {
  await Promise.all([
    Product.deleteMany({}),
    User.deleteMany({}),
    Session.deleteMany({}),
  ])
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

async function createProduct(agent: Agent) {
  const response = await agent.post('/api/admin/products').send(validBody())

  expect(response.status).toBe(201)
  return response.body as { id: string }
}

describe('POST /api/admin/products', () => {
  it('exige sesión: 401 sin cookie', async () => {
    const response = await request(app)
      .post('/api/admin/products')
      .send(validBody())

    expect(response.status).toBe(401)
    expect(response.body).toEqual({ error: 'unauthorized' })
  })

  it('rechaza a un cliente con 403', async () => {
    const agent = await authenticatedAgent(
      app,
      'cliente@example.com',
      'user',
    )

    const response = await agent
      .post('/api/admin/products')
      .send(validBody())

    expect(response.status).toBe(403)
    expect(response.body).toEqual({ error: 'forbidden' })
  })

  it('crea un producto como admin y devuelve Location', async () => {
    const agent = await authenticatedAgent(
      app,
      'admin@example.com',
      'admin',
    )

    const response = await agent
      .post('/api/admin/products')
      .send(validBody())

    expect(response.status).toBe(201)
    expect(response.headers.location).toBe(
      `/api/admin/products/${response.body.id}`,
    )
    expect(response.body).toMatchObject(validBody())
  })

  it('un superadmin también puede escribir', async () => {
    const agent = await authenticatedAgent(app, 'root@example.com', 'superadmin')

    const response = await agent
      .post('/api/admin/products')
      .send(validBody())

    expect(response.status).toBe(201)
  })

  it('rechaza nombres e imágenes repetidos con 409', async () => {
    const agent = await authenticatedAgent(
      app,
      'admin@example.com',
      'admin',
    )

    await createProduct(agent)

    const sameName = await agent.post('/api/admin/products').send({
      ...validBody(),
      name: '  robot DE prueba ',
      imageUrl: 'https://example.com/otra.png',
    })

    expect(sameName.status).toBe(409)
    expect(sameName.body).toEqual({ error: 'product_name_exists' })

    const sameImage = await agent.post('/api/admin/products').send({
      ...validBody(),
      name: 'Otro robot',
    })

    expect(sameImage.status).toBe(409)
    expect(sameImage.body).toEqual({ error: 'product_image_exists' })
  })

  it('mantiene la validación del cuerpo con sesión admin', async () => {
    const agent = await authenticatedAgent(
      app,
      'admin@example.com',
      'admin',
    )

    const response = await agent.post('/api/admin/products').send({
      name: 'A',
      priceCents: 10.5,
      imageUrl: 'ftp://example.com/no.png',
      stock: -1,
    })

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('invalid_body')
  })

  it('ya no acepta escrituras en la ruta pública', async () => {
    const agent = await authenticatedAgent(
      app,
      'admin@example.com',
      'admin',
    )

    const response = await agent.post('/api/products').send(validBody())

    expect(response.status).toBe(404)
    expect(response.body).toEqual({ error: 'not_found' })
  })
})

describe('PUT/PATCH/DELETE /api/admin/products', () => {
  it('reemplaza, modifica y borra como admin', async () => {
    const agent = await authenticatedAgent(
      app,
      'admin@example.com',
      'admin',
    )
    const created = await createProduct(agent)

    const replaced = await agent
      .put(`/api/admin/products/${created.id}`)
      .send({
        name: 'Robot reemplazado',
        priceCents: 999,
        imageUrl: 'https://example.com/nuevo.png',
      })

    expect(replaced.status).toBe(200)
    expect(replaced.body).toMatchObject({
      id: created.id,
      name: 'Robot reemplazado',
      priceCents: 999,
      stock: 0,
    })

    const patched = await agent
      .patch(`/api/admin/products/${created.id}`)
      .send({ stock: 2 })

    expect(patched.status).toBe(200)
    expect(patched.body.stock).toBe(2)

    const deleted = await agent.delete(`/api/admin/products/${created.id}`)
    expect(deleted.status).toBe(204)

    const afterDelete = await request(app).get(`/api/products/${created.id}`)
    expect(afterDelete.status).toBe(404)
  })

  it('impide que una edición repita el nombre de otro producto', async () => {
    const agent = await authenticatedAgent(
      app,
      'admin@example.com',
      'admin',
    )
    const first = await createProduct(agent)

    const secondResponse = await agent.post('/api/admin/products').send({
      name: 'Robot dos',
      priceCents: 100,
      imageUrl: 'https://example.com/dos.png',
      stock: 1,
    })
    expect(secondResponse.status).toBe(201)

    const conflict = await agent
      .put(`/api/admin/products/${secondResponse.body.id}`)
      .send({
        name: 'robot de prueba',
        priceCents: 100,
        imageUrl: 'https://example.com/dos.png',
      })

    expect(conflict.status).toBe(409)
    expect(conflict.body).toEqual({ error: 'product_name_exists' })

    // Editar el propio producto conservando su nombre sí está permitido.
    const same = await agent
      .patch(`/api/admin/products/${first.id}`)
      .send({ name: 'Robot de prueba' })

    expect(same.status).toBe(200)
  })

  it('devuelve 400 con ids inválidos y 404 si no existe', async () => {
    const agent = await authenticatedAgent(
      app,
      'admin@example.com',
      'admin',
    )

    expect(
      (await agent.patch('/api/admin/products/123').send({ stock: 1 })).status,
    ).toBe(400)

    const missing = await agent
      .patch(`/api/admin/products/${new Types.ObjectId().toString()}`)
      .send({ stock: 1 })

    expect(missing.status).toBe(404)
    expect(missing.body).toEqual({ error: 'not_found' })
  })
})
