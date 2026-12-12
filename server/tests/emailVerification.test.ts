import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { createApp } from '../src/app'
import { Session } from '../src/models/session'
import { User } from '../src/models/user'
import {
  hashVerificationToken,
  EMAIL_VERIFICATION_TTL_MS,
} from '../src/services/emailVerification'
import type { Mailer, VerificationEmail } from '../src/services/mailer'
import { startTestDatabase, type TestDatabase } from './helpers/testDatabase'

const EMAIL = 'verify@example.com'
const PASSWORD = 'correct horse battery staple'

/** Buzón falso: guarda los enlaces en memoria y nunca sale a la red. */
function createFakeMailer(options: { configured?: boolean } = {}) {
  const sent: VerificationEmail[] = []

  const mailer: Mailer = {
    configured: options.configured ?? true,
    async sendVerificationEmail(email) {
      sent.push(email)
    },
  }

  return { mailer, sent }
}

const fake = createFakeMailer()
const app = createApp({ mailer: fake.mailer })

let db: TestDatabase

beforeAll(async () => {
  db = await startTestDatabase()
  await Promise.all([User.init(), Session.init()])
})

afterAll(async () => {
  await db.stop()
})

beforeEach(async () => {
  fake.sent.length = 0
  await Promise.all([User.deleteMany({}), Session.deleteMany({})])
})

function tokenOf(email: VerificationEmail): string {
  const token = new URL(email.url).searchParams.get('token')
  if (!token) throw new Error('El enlace no incluye token')
  return token
}

async function register(agent = request(app)) {
  const response = await agent
    .post('/api/auth/register')
    .send({ email: EMAIL, password: PASSWORD })

  expect(response.status).toBe(202)
  return response
}

function verificationState() {
  return User.findOne({ email: EMAIL }).select(
    '+emailVerificationTokenHash +emailVerificationExpiresAt +emailVerificationSentAt',
  )
}

describe('registro con verificación de email', () => {
  it('crea la cuenta sin verificar y envía un enlace con token hasheado', async () => {
    const agent = request.agent(app)
    await register(agent)

    expect(fake.sent).toHaveLength(1)
    expect(fake.sent[0].to).toBe(EMAIL)

    const token = tokenOf(fake.sent[0])
    const user = await verificationState()

    expect(user?.emailVerifiedAt).toBeNull()
    expect(user?.emailVerificationTokenHash).toBe(hashVerificationToken(token))
    // En la base nunca queda el token en claro.
    expect(user?.emailVerificationTokenHash).not.toBe(token)
    expect(user?.emailVerificationExpiresAt?.getTime()).toBeGreaterThan(
      Date.now() + EMAIL_VERIFICATION_TTL_MS - 60_000,
    )
    expect(fake.sent[0].url).toContain('/verificar-email?token=')

    const me = await agent.get('/api/auth/me')
    expect(me.status).toBe(200)
    expect(me.body.user.emailVerified).toBe(false)
  })

  it('no falla el registro si el envío del correo falla', async () => {
    const broken = createApp({
      mailer: {
        configured: true,
        async sendVerificationEmail() {
          throw new Error('proveedor caído')
        },
      },
    })

    const response = await request(broken)
      .post('/api/auth/register')
      .send({ email: EMAIL, password: PASSWORD })

    expect(response.status).toBe(202)
    expect(await User.countDocuments({ email: EMAIL })).toBe(1)
  })

  it('sin proveedor configurado el registro sigue funcionando', async () => {
    const offline = createApp({ mailer: createFakeMailer({ configured: false }).mailer })

    const response = await request(offline)
      .post('/api/auth/register')
      .send({ email: EMAIL, password: PASSWORD })

    expect(response.status).toBe(202)
    expect(await User.countDocuments({ email: EMAIL })).toBe(1)
  })
})

describe('POST /api/auth/verify-email', () => {
  it('verifica el email y consume el token', async () => {
    const agent = request.agent(app)
    await register(agent)
    const token = tokenOf(fake.sent[0])

    const response = await request(app)
      .post('/api/auth/verify-email')
      .send({ token })

    expect(response.status).toBe(200)
    expect(response.body.user).toMatchObject({
      email: EMAIL,
      emailVerified: true,
    })

    const user = await verificationState()
    expect(user?.emailVerifiedAt).toBeInstanceOf(Date)
    expect(user?.emailVerificationTokenHash).toBeUndefined()
    expect(user?.emailVerificationExpiresAt).toBeUndefined()

    // Un token de un solo uso: el segundo intento ya no vale.
    const reused = await request(app)
      .post('/api/auth/verify-email')
      .send({ token })
    expect(reused.status).toBe(400)
    expect(reused.body.error).toBe('invalid_token')

    const me = await agent.get('/api/auth/me')
    expect(me.body.user.emailVerified).toBe(true)
  })

  it('rechaza un token desconocido', async () => {
    const response = await request(app)
      .post('/api/auth/verify-email')
      .send({ token: 'a'.repeat(43) })

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('invalid_token')
  })

  it('rechaza un token caducado', async () => {
    const agent = request.agent(app)
    await register(agent)
    const token = tokenOf(fake.sent[0])

    await User.updateOne(
      { email: EMAIL },
      { $set: { emailVerificationExpiresAt: new Date(Date.now() - 1000) } },
    )

    const response = await request(app)
      .post('/api/auth/verify-email')
      .send({ token })

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('invalid_token')
  })

  it('valida el cuerpo con Zod', async () => {
    const response = await request(app)
      .post('/api/auth/verify-email')
      .send({ token: 'corto' })

    expect(response.status).toBe(400)
    expect(response.body.error).toBe('invalid_body')
  })
})

describe('POST /api/auth/resend-verification', () => {
  it('exige sesión', async () => {
    const response = await request(app).post('/api/auth/resend-verification')
    expect(response.status).toBe(401)
  })

  it('rechaza reenviar si el email ya está verificado', async () => {
    const agent = request.agent(app)
    await register(agent)

    await User.updateOne(
      { email: EMAIL },
      { $set: { emailVerifiedAt: new Date() } },
    )

    const response = await agent.post('/api/auth/resend-verification')
    expect(response.status).toBe(409)
    expect(response.body.error).toBe('already_verified')
  })

  it('respeta la espera entre reenvíos', async () => {
    const agent = request.agent(app)
    await register(agent)

    const response = await agent.post('/api/auth/resend-verification')
    expect(response.status).toBe(429)
    expect(response.headers['retry-after']).toBeTruthy()
    expect(response.body.error).toBe('email_cooldown')
    expect(response.body.retryAfterSeconds).toBeGreaterThan(0)
    expect(fake.sent).toHaveLength(1)
  })

  it('emite un token nuevo e invalida el anterior', async () => {
    const agent = request.agent(app)
    await register(agent)
    const firstToken = tokenOf(fake.sent[0])

    // Simulamos que pasó el minuto de espera.
    await User.updateOne(
      { email: EMAIL },
      { $set: { emailVerificationSentAt: new Date(Date.now() - 60_000) } },
    )

    const response = await agent.post('/api/auth/resend-verification')
    expect(response.status).toBe(202)
    expect(response.body).toEqual({ status: 'sent' })
    expect(fake.sent).toHaveLength(2)

    const secondToken = tokenOf(fake.sent[1])
    expect(secondToken).not.toBe(firstToken)

    const oldToken = await request(app)
      .post('/api/auth/verify-email')
      .send({ token: firstToken })
    expect(oldToken.status).toBe(400)

    const newToken = await request(app)
      .post('/api/auth/verify-email')
      .send({ token: secondToken })
    expect(newToken.status).toBe(200)
  })

  it('responde 503 si no hay proveedor de correo configurado', async () => {
    const offlineFake = createFakeMailer({ configured: false })
    const offline = createApp({ mailer: offlineFake.mailer })

    const agent = request.agent(offline)
    await register(agent)

    const response = await agent.post('/api/auth/resend-verification')
    expect(response.status).toBe(503)
    expect(response.body.error).toBe('email_not_configured')
  })
})
