import { MongoMemoryServer } from 'mongodb-memory-server'
import mongoose from 'mongoose'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createApp } from '../src/app'

const app = createApp()

describe('GET /api/health', () => {
  let mongod: MongoMemoryServer

  beforeAll(async () => {
    mongod = await MongoMemoryServer.create()
    await mongoose.connect(mongod.getUri())
  })

  afterAll(async () => {
    await mongoose.disconnect()
    await mongod.stop()
  })

  it('responde ok e indica que la base de datos está conectada', async () => {
    const response = await request(app).get('/api/health')

    expect(response.status).toBe(200)
    expect(response.body).toMatchObject({
      status: 'ok',
      db: 'connected',
    })
    expect(response.body.uptime).toBeTypeOf('number')
    expect(response.body.timestamp).toBeTypeOf('string')
  })

  it('también responde en /health, que es lo que mira Render', async () => {
    const response = await request(app).get('/health')

    expect(response.status).toBe(200)
    expect(response.body.status).toBe('ok')
  })
})

describe('rutas desconocidas', () => {
  it('devuelven 404 en JSON', async () => {
    const response = await request(app).get('/api/no-existe')

    expect(response.status).toBe(404)
    expect(response.body).toEqual({ error: 'not_found' })
  })
})
