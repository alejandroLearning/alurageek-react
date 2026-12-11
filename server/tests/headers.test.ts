import request from 'supertest'
import { describe, expect, it } from 'vitest'
import { createApp } from '../src/app'

// La pasarela se desactiva: estas pruebas no hablan con Stripe ni con Mongo.
const app = createApp({ payments: null })

describe('cabeceras de seguridad de la API', () => {
  it('no revela el servidor y responde JSON', async () => {
    const response = await request(app).get('/api/health')

    expect(response.status).toBe(200)
    expect(response.headers['x-powered-by']).toBeUndefined()
    expect(response.headers['content-type']).toMatch(/application\/json/)
  })

  it('aplica una CSP cerrada, propia de una API', async () => {
    const response = await request(app).get('/api/health')
    const csp = response.headers['content-security-policy']

    expect(csp).toContain("default-src 'none'")
    expect(csp).toContain("frame-ancestors 'none'")
    expect(csp).toContain("form-action 'none'")
    expect(csp).not.toContain('unsafe-inline')
  })

  it('añade nosniff y una política de referrer estricta', async () => {
    const response = await request(app).get('/api/health')

    expect(response.headers['x-content-type-options']).toBe('nosniff')
    expect(response.headers['referrer-policy']).toBe('no-referrer')
  })

  it('mantiene las mismas cabeceras en los 404', async () => {
    const response = await request(app).get('/api/ruta-inexistente')

    expect(response.status).toBe(404)
    expect(response.body).toEqual({ error: 'not_found' })
    expect(response.headers['x-content-type-options']).toBe('nosniff')
    expect(response.headers['content-security-policy']).toContain(
      "default-src 'none'",
    )
  })
})
