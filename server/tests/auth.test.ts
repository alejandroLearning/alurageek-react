import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createApp } from '../src/app'
import { SESSION_COOKIE_NAME } from '../src/config/session'
import { LoginAttempt } from '../src/models/loginAttempt'
import { Session } from '../src/models/session'
import { User } from '../src/models/user'
import { hashSessionToken } from '../src/services/auth'
import { startTestDatabase, type TestDatabase } from './helpers/testDatabase'

const app = createApp()
let db: TestDatabase

const VALID_CREDENTIALS = {
  email: 'Test@Example.com',
  password: 'correct horse battery staple',
}

beforeAll(async () => {
  db = await startTestDatabase()
  await Promise.all([
    User.init(),
    Session.init(),
    LoginAttempt.init(),
  ])
})

afterAll(async () => {
  await db.stop()
})

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Session.deleteMany({}),
    LoginAttempt.deleteMany({}),
  ])
})

function setCookieHeader(response: request.Response): string {
  const header = response.headers['set-cookie']
  const cookie = Array.isArray(header) ? header[0] : header

  expect(cookie).toBeTypeOf('string')
  return cookie as string
}

function sessionToken(response: request.Response): string {
  return setCookieHeader(response).split(';')[0].split('=')[1]
}

/** Registro con un cliente sin cookies; la cuenta queda creada. */
async function registerAccount() {
  const response = await request(app)
    .post('/api/auth/register')
    .send(VALID_CREDENTIALS)

  expect(response.status).toBe(202)
  return response
}

describe('POST /api/auth/register', () => {
  it('crea el usuario, inicia sesión y responde de forma genérica', async () => {
    const agent = request.agent(app)

    const response = await agent
      .post('/api/auth/register')
      .send(VALID_CREDENTIALS)

    expect(response.status).toBe(202)
    expect(response.body).toEqual({ status: 'accepted' })

    const me = await agent.get('/api/auth/me')

    expect(me.status).toBe(200)
    expect(me.body.user).toMatchObject({
      email: 'test@example.com',
      role: 'user',
    })
    expect(me.body.user.id).toBeTypeOf('string')
    expect(me.body.user.createdAt).toBeTypeOf('string')
    expect(me.body.user.passwordHash).toBeUndefined()

    const user = await User.findOne({ email: 'test@example.com' }).select(
      '+passwordHash',
    )
    expect(user?.passwordHash).toMatch(/^\$argon2id\$/)
    expect(user?.passwordHash).not.toBe(VALID_CREDENTIALS.password)
  })

  it('guarda la cookie httpOnly y el hash de la sesión, nunca el token', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send(VALID_CREDENTIALS)

    const cookie = setCookieHeader(response)
    const token = sessionToken(response)

    expect(cookie).toContain(`${SESSION_COOKIE_NAME}=`)
    expect(cookie).toContain('HttpOnly')
    expect(cookie).toContain('SameSite=Lax')
    expect(cookie).toContain('Path=/')
    expect(cookie).not.toContain('Secure')

    const session = await Session.findOne({})
    expect(session?.tokenHash).toBe(hashSessionToken(token))
    expect(session?.tokenHash).not.toBe(token)
    expect(session?.expiresAt.getTime()).toBeGreaterThan(Date.now())
  })

  it('no revela si el email ya existe y no crea una segunda cuenta', async () => {
    const first = await registerAccount()

    const second = await request(app)
      .post('/api/auth/register')
      .send({ ...VALID_CREDENTIALS, email: 'TEST@example.com' })

    expect(second.status).toBe(202)
    expect(second.body).toEqual(first.body)
    expect(second.headers['set-cookie']).toBeUndefined()
    expect(await User.countDocuments({})).toBe(1)
  })

  it('valida email y contraseña', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({ email: 'no-es-email', password: 'corta' })

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('invalid_body')
    expect(response.body.details).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ field: 'email' }),
        expect.objectContaining({ field: 'password' }),
      ]),
    )
  })

  it('ignora un rol enviado por el cliente', async () => {
    const agent = request.agent(app)

    await agent
      .post('/api/auth/register')
      .send({ ...VALID_CREDENTIALS, role: 'admin' })

    const me = await agent.get('/api/auth/me')
    expect(me.body.user.role).toBe('user')
  })
})

describe('POST /api/auth/login', () => {
  it('acepta el email con otra capitalización y devuelve el usuario', async () => {
    await registerAccount()

    const response = await request(app).post('/api/auth/login').send({
      email: 'TEST@EXAMPLE.COM',
      password: VALID_CREDENTIALS.password,
    })

    expect(response.status).toBe(200)
    expect(response.body.user.email).toBe('test@example.com')
    expect(setCookieHeader(response)).toContain(SESSION_COOKIE_NAME)
  })

  it('rechaza una contraseña incorrecta con un error genérico', async () => {
    await registerAccount()

    const response = await request(app)
      .post('/api/auth/login')
      .send({ ...VALID_CREDENTIALS, password: 'otra contraseña larga' })

    expect(response.status).toBe(401)
    expect(response.body).toEqual({ error: 'invalid_credentials' })
    expect(response.headers['set-cookie']).toBeUndefined()
  })

  it('rechaza un email inexistente con el mismo error', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nadie@example.com', password: VALID_CREDENTIALS.password })

    expect(response.status).toBe(401)
    expect(response.body).toEqual({ error: 'invalid_credentials' })
  })

  it('bloquea de forma progresiva tras varios fallos y se libera al caducar', async () => {
    await registerAccount()

    for (let attempt = 1; attempt <= 4; attempt += 1) {
      const response = await request(app)
        .post('/api/auth/login')
        .send({ ...VALID_CREDENTIALS, password: 'fallo seguro' })

      expect(response.status).toBe(401)
    }

    const fifth = await request(app)
      .post('/api/auth/login')
      .send({ ...VALID_CREDENTIALS, password: 'fallo seguro' })

    expect(fifth.status).toBe(429)
    expect(fifth.body.error).toBe('too_many_attempts')
    expect(fifth.body.retryAfterSeconds).toBeGreaterThan(0)
    expect(fifth.headers['retry-after']).toBeDefined()

    // El bloqueo es por cuenta: cambiar la IP no lo elude.
    const otherIp = await request(app)
      .post('/api/auth/login')
      .set('X-Forwarded-For', '203.0.113.9')
      .send(VALID_CREDENTIALS)

    expect(otherIp.status).toBe(429)

    // Incluso con la contraseña correcta, sigue bloqueado.
    const blocked = await request(app)
      .post('/api/auth/login')
      .send(VALID_CREDENTIALS)

    expect(blocked.status).toBe(429)

    // Simulamos que el bloqueo ya expiró.
    await LoginAttempt.updateMany(
      {},
      { lockedUntil: new Date(Date.now() - 1000) },
    )

    const unlocked = await request(app)
      .post('/api/auth/login')
      .send(VALID_CREDENTIALS)

    expect(unlocked.status).toBe(200)
    expect(await LoginAttempt.countDocuments({})).toBe(0)
  })

  it('rota la sesión: el login descarta la sesión previa de la cookie', async () => {
    const agent = request.agent(app)

    const registered = await agent
      .post('/api/auth/register')
      .send(VALID_CREDENTIALS)
    const firstToken = sessionToken(registered)

    const login = await agent.post('/api/auth/login').send(VALID_CREDENTIALS)

    expect(login.status).toBe(200)
    expect(await Session.countDocuments({})).toBe(1)

    const oldSession = await request(app)
      .get('/api/auth/me')
      .set('Cookie', `${SESSION_COOKIE_NAME}=${firstToken}`)

    expect(oldSession.status).toBe(401)
  })
})

describe('GET /api/auth/me', () => {
  it('devuelve el usuario de la sesión', async () => {
    const agent = request.agent(app)
    await agent.post('/api/auth/register').send(VALID_CREDENTIALS)

    const response = await agent.get('/api/auth/me')

    expect(response.status).toBe(200)
    expect(response.body.user).toMatchObject({
      email: 'test@example.com',
      role: 'user',
    })
  })

  it('devuelve 401 sin cookie o con un token manipulado', async () => {
    const withoutCookie = await request(app).get('/api/auth/me')
    expect(withoutCookie.status).toBe(401)
    expect(withoutCookie.body).toEqual({ error: 'unauthorized' })

    const tampered = await request(app)
      .get('/api/auth/me')
      .set('Cookie', `${SESSION_COOKIE_NAME}=inventado`)

    expect(tampered.status).toBe(401)
    expect(tampered.body).toEqual({ error: 'unauthorized' })
  })

  it('rechaza una sesión caducada y limpia la cookie', async () => {
    const agent = request.agent(app)
    const registered = await agent
      .post('/api/auth/register')
      .send(VALID_CREDENTIALS)

    const token = sessionToken(registered)
    await Session.updateOne(
      { tokenHash: hashSessionToken(token) },
      { expiresAt: new Date(Date.now() - 1000) },
    )

    const response = await agent.get('/api/auth/me')

    expect(response.status).toBe(401)
    expect(response.body).toEqual({ error: 'unauthorized' })
    expect(setCookieHeader(response)).toContain(`${SESSION_COOKIE_NAME}=;`)
  })
})

describe('POST /api/auth/logout', () => {
  it('borra la sesión y deja de reconocer la cookie', async () => {
    const agent = request.agent(app)
    await agent.post('/api/auth/register').send(VALID_CREDENTIALS)

    expect(await Session.countDocuments({})).toBe(1)

    const response = await agent.post('/api/auth/logout')

    expect(response.status).toBe(204)
    expect(await Session.countDocuments({})).toBe(0)

    const me = await agent.get('/api/auth/me')
    expect(me.status).toBe(401)
  })

  it('es idempotente sin cookie', async () => {
    const response = await request(app).post('/api/auth/logout')

    expect(response.status).toBe(204)
  })
})

describe('POST /api/auth/logout-all', () => {
  it('revoca todas las sesiones de la cuenta', async () => {
    const agentA = request.agent(app)
    await agentA.post('/api/auth/register').send(VALID_CREDENTIALS)

    const agentB = request.agent(app)
    await agentB.post('/api/auth/login').send(VALID_CREDENTIALS)

    expect(await Session.countDocuments({})).toBe(2)

    const response = await agentA.post('/api/auth/logout-all')

    expect(response.status).toBe(204)
    expect(await Session.countDocuments({})).toBe(0)

    expect((await agentA.get('/api/auth/me')).status).toBe(401)
    expect((await agentB.get('/api/auth/me')).status).toBe(401)
  })

  it('devuelve 401 sin sesión válida', async () => {
    const withoutCookie = await request(app).post('/api/auth/logout-all')
    expect(withoutCookie.status).toBe(401)

    const tampered = await request(app)
      .post('/api/auth/logout-all')
      .set('Cookie', `${SESSION_COOKIE_NAME}=inventado`)

    expect(tampered.status).toBe(401)
  })
})
