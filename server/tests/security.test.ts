import express from 'express'
import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { createOriginCheck } from '../src/middleware/originCheck'
import { createRateLimiter } from '../src/middleware/rateLimit'

const ALLOWED_ORIGIN = 'http://localhost:5173'

function buildOriginApp() {
  const app = express()
  app.use(express.json())
  app.use(createOriginCheck([ALLOWED_ORIGIN]))
  app.post('/state', (_req, res) => {
    res.json({ ok: true })
  })
  app.get('/read', (_req, res) => {
    res.json({ ok: true })
  })
  return app
}

describe('createOriginCheck', () => {
  const app = buildOriginApp()

  it('permite una petición sin Origin ni Referer (clientes no navegador)', async () => {
    const response = await request(app).post('/state').send({})

    expect(response.status).toBe(200)
  })

  it('permite el origen del frontend', async () => {
    const response = await request(app)
      .post('/state')
      .set('Origin', ALLOWED_ORIGIN)
      .send({})

    expect(response.status).toBe(200)
  })

  it('acepta el Referer cuando no hay Origin', async () => {
    const response = await request(app)
      .post('/state')
      .set('Referer', `${ALLOWED_ORIGIN}/login`)
      .send({})

    expect(response.status).toBe(200)
  })

  it('rechaza un origen ajeno', async () => {
    const response = await request(app)
      .post('/state')
      .set('Origin', 'https://evil.example')
      .send({})

    expect(response.status).toBe(403)
    expect(response.body).toEqual({ error: 'invalid_origin' })
  })

  it('rechaza un origen mal formado', async () => {
    const response = await request(app)
      .post('/state')
      .set('Origin', 'no-es-una-url')
      .send({})

    expect(response.status).toBe(403)
    expect(response.body).toEqual({ error: 'invalid_origin' })
  })

  it('no limita los métodos seguros', async () => {
    const response = await request(app)
      .get('/read')
      .set('Origin', 'https://evil.example')

    expect(response.status).toBe(200)
  })
})

describe('createRateLimiter', () => {
  it('devuelve 429 con el error JSON al superar el límite', async () => {
    const app = express()
    app.use(createRateLimiter({ windowMs: 60_000, limit: 2 }))
    app.get('/x', (_req, res) => {
      res.json({ ok: true })
    })

    expect((await request(app).get('/x')).status).toBe(200)
    expect((await request(app).get('/x')).status).toBe(200)

    const blocked = await request(app).get('/x')

    expect(blocked.status).toBe(429)
    expect(blocked.body).toEqual({ error: 'rate_limited' })
    expect(blocked.headers['ratelimit-policy']).toBeDefined()
  })

  it('no cuenta las respuestas correctas si skipSuccessfulRequests está activo', async () => {
    const app = express()
    app.use(
      createRateLimiter({
        windowMs: 60_000,
        limit: 1,
        skipSuccessfulRequests: true,
      }),
    )
    app.get('/ok', (_req, res) => {
      res.json({ ok: true })
    })
    app.get('/fail', (_req, res) => {
      res.status(400).json({ error: 'fail' })
    })

    expect((await request(app).get('/ok')).status).toBe(200)
    expect((await request(app).get('/ok')).status).toBe(200)

    expect((await request(app).get('/fail')).status).toBe(400)
    expect((await request(app).get('/fail')).status).toBe(429)
  })
})
