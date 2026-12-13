import { createHash } from 'node:crypto'
import request from 'supertest'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { createApp } from '../src/app'
import {
  OAUTH_STATE_COOKIE,
  type OAuthConfig,
  type OAuthProviderName,
} from '../src/config/oauth'
import { SESSION_COOKIE_NAME } from '../src/config/session'
import { OAuthState } from '../src/models/oauthState'
import { Session } from '../src/models/session'
import { User } from '../src/models/user'
import { hashSessionToken } from '../src/services/auth'
import { startTestDatabase, type TestDatabase } from './helpers/testDatabase'

const WEB_ORIGIN = 'http://localhost:5173'
const GOOGLE_TOKEN = 'https://oauth2.googleapis.com/token'
const GOOGLE_USERINFO = 'https://openidconnect.googleapis.com/v1/userinfo'
const YAHOO_TOKEN = 'https://api.login.yahoo.com/oauth2/get_token'
const YAHOO_USERINFO = 'https://api.login.yahoo.com/openid/v1/userinfo'

const googleProvider = {
  name: 'google' as const,
  clientId: 'google-client',
  clientSecret: 'google-secret',
  authorizeUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
  tokenUrl: GOOGLE_TOKEN,
  userinfoUrl: GOOGLE_USERINFO,
  scope: 'openid email profile',
  pkce: true,
}

const yahooProvider = {
  name: 'yahoo' as const,
  clientId: 'yahoo-client',
  clientSecret: 'yahoo-secret',
  authorizeUrl: 'https://api.login.yahoo.com/oauth2/request_auth',
  tokenUrl: YAHOO_TOKEN,
  userinfoUrl: YAHOO_USERINFO,
  scope: 'openid email profile',
  pkce: true,
  nonce: true,
}

const fullConfig: OAuthConfig = {
  providers: { google: googleProvider, yahoo: yahooProvider },
}

const app = createApp({ oauth: fullConfig })
let db: TestDatabase

const fetchMock = vi.fn()

beforeAll(async () => {
  db = await startTestDatabase()
  await Promise.all([User.init(), Session.init(), OAuthState.init()])
})

afterAll(async () => {
  await db.stop()
})

beforeEach(async () => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
  await Promise.all([
    User.deleteMany({}),
    Session.deleteMany({}),
    OAuthState.deleteMany({}),
  ])
})

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function setCookies(response: request.Response): string[] {
  const header = response.headers['set-cookie'] as unknown as
    | string[]
    | string
    | undefined
  if (!header) return []
  return Array.isArray(header) ? header : [header]
}

function cookieValue(response: request.Response, name: string): string | null {
  const entry = setCookies(response).find((cookie) =>
    cookie.startsWith(`${name}=`),
  )
  return entry ? entry.split(';')[0].slice(name.length + 1) : null
}

async function begin(provider: OAuthProviderName, redirect?: string) {
  const query = redirect ? `?redirect=${encodeURIComponent(redirect)}` : ''
  const response = await request(app)
    .get(`/api/auth/oauth/${provider}${query}`)
    .set('Referer', `${WEB_ORIGIN}/login`)

  expect(response.status).toBe(302)

  const location = new URL(response.headers.location as string)
  const state = location.searchParams.get('state')
  const cookie = cookieValue(response, OAUTH_STATE_COOKIE)

  expect(state).toBeTruthy()
  expect(cookie).toBeTruthy()

  return { response, location, state: state as string, cookie: cookie as string }
}

interface CallbackOptions {
  code?: boolean
  extraQuery?: string
  sessionCookie?: string
}

function callback(
  provider: OAuthProviderName,
  state: string,
  stateCookie: string,
  { code = true, extraQuery = '', sessionCookie }: CallbackOptions = {},
) {
  const params = new URLSearchParams({ state })
  if (code) params.set('code', 'code-123')

  const cookies = [`${OAUTH_STATE_COOKIE}=${stateCookie}`]
  if (sessionCookie) cookies.push(`${SESSION_COOKIE_NAME}=${sessionCookie}`)

  return request(app)
    .get(`/api/auth/oauth/${provider}/callback?${params}${extraQuery}`)
    .set('Cookie', cookies.join('; '))
}

function mockGoogle(
  profile: Record<string, unknown> = {
    sub: 'google-1',
    email: 'Ana@Example.com',
    email_verified: true,
  },
) {
  fetchMock.mockImplementation(async (input: unknown) => {
    const url = String(input)

    if (url === GOOGLE_TOKEN) return json({ access_token: 'google-access' })
    if (url === GOOGLE_USERINFO) return json(profile)

    throw new Error(`fetch inesperado: ${url}`)
  })
}

function mockYahoo(
  profile: Record<string, unknown> = {
    sub: 'yahoo-1',
    email: 'Ana@Example.com',
    email_verified: true,
  },
) {
  fetchMock.mockImplementation(async (input: unknown) => {
    const url = String(input)

    if (url === YAHOO_TOKEN) return json({ access_token: 'yahoo-access' })
    if (url === YAHOO_USERINFO) return json(profile)

    throw new Error(`fetch inesperado: ${url}`)
  })
}

function redirectParams(response: request.Response): URLSearchParams {
  return new URL(response.headers.location as string).searchParams
}

describe('GET /api/auth/oauth/providers', () => {
  it('lista solo los proveedores configurados', async () => {
    const both = await request(app).get('/api/auth/oauth/providers')

    expect(both.status).toBe(200)
    expect(both.body).toEqual({ providers: ['google', 'yahoo'] })
    expect(both.headers['cache-control']).toContain('no-store')

    const onlyGoogle = createApp({
      oauth: { providers: { google: googleProvider } },
    })

    const response = await request(onlyGoogle).get('/api/auth/oauth/providers')

    expect(response.body).toEqual({ providers: ['google'] })
  })

  it('responde 404 para un proveedor desconocido', async () => {
    const response = await request(app).get('/api/auth/oauth/twitter')

    expect(response.status).toBe(404)
    expect(response.body).toEqual({ error: 'not_found' })
  })

  it('responde 503 si el proveedor no está configurado', async () => {
    const onlyGoogle = createApp({
      oauth: { providers: { google: googleProvider } },
    })

    const response = await request(onlyGoogle).get('/api/auth/oauth/yahoo')

    expect(response.status).toBe(503)
    expect(response.body).toEqual({ error: 'oauth_not_configured' })
  })
})

describe('GET /api/auth/oauth/:provider', () => {
  it('redirige a Google con state, PKCE y la callback del proxy', async () => {
    const { response, location, state } = await begin('google')

    expect(location.origin).toBe('https://accounts.google.com')
    expect(location.searchParams.get('client_id')).toBe('google-client')
    expect(location.searchParams.get('response_type')).toBe('code')
    expect(location.searchParams.get('scope')).toBe('openid email profile')
    expect(location.searchParams.get('state')).toBe(state)
    expect(location.searchParams.get('code_challenge_method')).toBe('S256')
    expect(location.searchParams.get('code_challenge')).toBeTruthy()
    expect(location.searchParams.get('nonce')).toBeNull()
    expect(location.searchParams.get('redirect_uri')).toBe(
      `${WEB_ORIGIN}/api/auth/oauth/google/callback`,
    )

    const cookie = setCookies(response).find((entry) =>
      entry.startsWith(`${OAUTH_STATE_COOKIE}=`),
    )

    expect(cookie).toContain('HttpOnly')
    expect(cookie).toContain('Path=/api/auth/oauth')
    expect(cookie).toContain('Max-Age=600')
    expect(cookie).toContain('SameSite=Lax')
  })

  it('redirige a Yahoo con PKCE, nonce y los scopes OIDC', async () => {
    const { location, state } = await begin('yahoo')

    expect(location.origin).toBe('https://api.login.yahoo.com')
    expect(location.pathname).toBe('/oauth2/request_auth')
    expect(location.searchParams.get('client_id')).toBe('yahoo-client')
    expect(location.searchParams.get('scope')).toBe('openid email profile')
    expect(location.searchParams.get('code_challenge_method')).toBe('S256')
    expect(location.searchParams.get('code_challenge')).toBeTruthy()
    expect(location.searchParams.get('nonce')).toBeTruthy()
    expect(location.searchParams.get('nonce')).not.toBe(state)
    expect(location.searchParams.get('redirect_uri')).toBe(
      `${WEB_ORIGIN}/api/auth/oauth/yahoo/callback`,
    )
  })

  it('guarda solo el hash del state y el verifier de PKCE', async () => {
    const { state, location } = await begin('google')
    const record = await OAuthState.findOne({})

    expect(record).not.toBeNull()
    expect(record?.stateHash).not.toBe(state)
    expect(record?.stateHash).toBe(
      createHash('sha256').update(state).digest('hex'),
    )
    expect(record?.provider).toBe('google')
    expect(record?.webOrigin).toBe(WEB_ORIGIN)
    expect(record?.returnTo).toBe('/cuenta')
    expect(record?.codeVerifier).toBeTruthy()

    // El challenge enviado a Google sale del verifier guardado.
    const expected = createHash('sha256')
      .update(record?.codeVerifier as string)
      .digest('base64url')

    expect(location.searchParams.get('code_challenge')).toBe(expected)
  })

  it('descarta redirects externos y conserva solo rutas internas', async () => {
    const external = await begin('google', 'https://evil.example/robo')
    mockGoogle()
    const externalCallback = await callback('google', external.state, external.cookie)

    expect(externalCallback.status).toBe(302)
    expect(externalCallback.headers.location).toBe(`${WEB_ORIGIN}/cuenta`)

    const internal = await begin('google', '/carrito?paso=2')
    mockGoogle()
    const internalCallback = await callback('google', internal.state, internal.cookie)

    expect(internalCallback.headers.location).toBe(
      `${WEB_ORIGIN}/carrito?paso=2`,
    )
  })
})

describe('GET /api/auth/oauth/:provider/callback', () => {
  it('crea la cuenta con Google, inicia sesión y consume el state', async () => {
    mockGoogle()
    const { state, cookie } = await begin('google')

    const response = await callback('google', state, cookie)

    expect(response.status).toBe(302)
    expect(response.headers.location).toBe(`${WEB_ORIGIN}/cuenta`)

    const user = await User.findOne({ email: 'ana@example.com' })
    expect(user?.googleId).toBe('google-1')
    expect(user?.passwordHash).toBeUndefined()
    expect(user?.emailVerifiedAt).toBeInstanceOf(Date)
    expect(await OAuthState.countDocuments({})).toBe(0)

    const sessionCookie = cookieValue(response, SESSION_COOKIE_NAME)
    expect(sessionCookie).toBeTruthy()

    const me = await request(app)
      .get('/api/auth/me')
      .set('Cookie', `${SESSION_COOKIE_NAME}=${sessionCookie}`)

    expect(me.status).toBe(200)
    expect(me.body.user).toMatchObject({
      email: 'ana@example.com',
      emailVerified: true,
    })
  })

  it('manda al administrador a /admin tras el callback OAuth', async () => {
    await User.create({
      email: 'admin@example.com',
      googleId: 'google-admin',
      role: 'admin',
      emailVerifiedAt: new Date(),
    })
    mockGoogle({
      sub: 'google-admin',
      email: 'admin@example.com',
      email_verified: true,
    })
    const { state, cookie } = await begin('google', '/')

    const response = await callback('google', state, cookie)

    expect(response.status).toBe(302)
    expect(response.headers.location).toBe(`${WEB_ORIGIN}/admin`)
  })

  it('crea la cuenta con Yahoo usando el email normalizado', async () => {
    mockYahoo({ sub: 'yahoo-1', email: 'Ana@Example.com', email_verified: true })
    const { state, cookie } = await begin('yahoo')

    const response = await callback('yahoo', state, cookie)

    expect(response.status).toBe(302)
    expect(response.headers.location).toBe(`${WEB_ORIGIN}/cuenta`)

    const user = await User.findOne({ email: 'ana@example.com' })
    expect(user?.yahooId).toBe('yahoo-1')
    expect(user?.googleId).toBeUndefined()
    expect(user?.passwordHash).toBeUndefined()
  })

  it('verifica el code_verifier que se envía al canjear el código de Google', async () => {
    mockGoogle()
    const { state, cookie, location } = await begin('google')

    await callback('google', state, cookie)

    const tokenCall = fetchMock.mock.calls.find(
      ([url]) => String(url) === GOOGLE_TOKEN,
    )

    if (!tokenCall) throw new Error('no se llamó al endpoint de token')

    const body = new URLSearchParams(String((tokenCall[1] as RequestInit).body))
    const verifier = body.get('code_verifier')

    expect(verifier).toBeTruthy()
    expect(createHash('sha256').update(verifier as string).digest('base64url')).toBe(
      location.searchParams.get('code_challenge'),
    )
    expect(body.get('redirect_uri')).toBe(
      `${WEB_ORIGIN}/api/auth/oauth/google/callback`,
    )
  })

  it('canjea el código de Yahoo con su verifier y redirect exacto', async () => {
    mockYahoo()
    const { state, cookie, location } = await begin('yahoo')

    await callback('yahoo', state, cookie)

    const tokenCall = fetchMock.mock.calls.find(
      ([url]) => String(url) === YAHOO_TOKEN,
    )

    if (!tokenCall) throw new Error('no se llamó al endpoint de token')

    const body = new URLSearchParams(String((tokenCall[1] as RequestInit).body))
    const verifier = body.get('code_verifier')

    expect(body.get('client_id')).toBe('yahoo-client')
    expect(body.get('code')).toBe('code-123')
    expect(body.get('redirect_uri')).toBe(
      `${WEB_ORIGIN}/api/auth/oauth/yahoo/callback`,
    )
    expect(verifier).toBeTruthy()
    expect(createHash('sha256').update(verifier as string).digest('base64url')).toBe(
      location.searchParams.get('code_challenge'),
    )
    expect((tokenCall[1] as RequestInit).method).toBe('POST')
  })

  it('rechaza un email de Google no verificado', async () => {
    mockGoogle({ sub: 'google-1', email: 'ana@example.com', email_verified: false })
    const { state, cookie } = await begin('google')

    const response = await callback('google', state, cookie)

    expect(redirectParams(response).get('reason')).toBe('email_unverified')
    expect(await User.countDocuments({})).toBe(0)
    expect(cookieValue(response, SESSION_COOKIE_NAME)).toBeNull()
  })

  it('rechaza un email de Yahoo no verificado', async () => {
    mockYahoo({ sub: 'yahoo-1', email: 'ana@example.com', email_verified: false })
    const { state, cookie } = await begin('yahoo')

    const response = await callback('yahoo', state, cookie)

    expect(redirectParams(response).get('reason')).toBe('email_unverified')
    expect(await User.countDocuments({})).toBe(0)
  })

  it('rechaza Yahoo si el usuario no comparte email', async () => {
    mockYahoo({ sub: 'yahoo-1', email_verified: true })
    const { state, cookie } = await begin('yahoo')

    const response = await callback('yahoo', state, cookie)

    expect(redirectParams(response).get('reason')).toBe('email_missing')
    expect(await User.countDocuments({})).toBe(0)
    expect(cookieValue(response, SESSION_COOKIE_NAME)).toBeNull()
  })

  it('rechaza el callback si la cookie no coincide con el state', async () => {
    mockGoogle()
    const { state } = await begin('google')

    const response = await callback('google', state, 'otro-state')

    expect(redirectParams(response).get('reason')).toBe('invalid_state')
    expect(fetchMock).not.toHaveBeenCalled()
    expect(await User.countDocuments({})).toBe(0)
  })

  it('no permite reutilizar un state', async () => {
    mockGoogle()
    const { state, cookie } = await begin('google')

    const first = await callback('google', state, cookie)
    expect(first.headers.location).toBe(`${WEB_ORIGIN}/cuenta`)

    const second = await callback('google', state, cookie)

    expect(redirectParams(second).get('reason')).toBe('invalid_state')
    expect(await User.countDocuments({})).toBe(1)
  })

  it('rechaza un state caducado aunque el TTL no lo haya borrado', async () => {
    mockGoogle()
    const { state, cookie } = await begin('google')

    await OAuthState.updateOne({}, { expiresAt: new Date(Date.now() - 1000) })

    const response = await callback('google', state, cookie)

    expect(redirectParams(response).get('reason')).toBe('invalid_state')
    expect(await User.countDocuments({})).toBe(0)
  })

  it('respeta la cancelación del usuario en el proveedor', async () => {
    const { state, cookie } = await begin('google')

    const response = await callback('google', state, cookie, {
      code: false,
      extraQuery: '&error=access_denied',
    })

    expect(redirectParams(response).get('reason')).toBe('access_denied')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('informa de un fallo al canjear el código', async () => {
    fetchMock.mockResolvedValue(json({ error: 'invalid_grant' }, 400))
    const { state, cookie } = await begin('google')

    const response = await callback('google', state, cookie)

    expect(redirectParams(response).get('reason')).toBe('exchange_failed')
    expect(await User.countDocuments({})).toBe(0)
  })

  it('no vincula automáticamente una cuenta local con contraseña', async () => {
    const register = await request(app)
      .post('/api/auth/register')
      .send({ email: 'ana@example.com', password: 'correct horse battery staple' })

    expect(register.status).toBe(202)

    const oldSession = cookieValue(register, SESSION_COOKIE_NAME) as string

    mockGoogle({ sub: 'google-1', email: 'ana@example.com', email_verified: true })
    const { state, cookie } = await begin('google')

    const response = await callback('google', state, cookie, {
      sessionCookie: oldSession,
    })

    expect(redirectParams(response).get('reason')).toBe('account_exists')
    expect(cookieValue(response, SESSION_COOKIE_NAME)).toBeNull()

    expect(await User.countDocuments({})).toBe(1)
    const user = await User.findOne({ email: 'ana@example.com' })
    expect(user?.googleId).toBeUndefined()

    // La sesión local sigue siendo válida: no se ha tocado la cuenta.
    const me = await request(app)
      .get('/api/auth/me')
      .set('Cookie', `${SESSION_COOKIE_NAME}=${oldSession}`)

    expect(me.status).toBe(200)
  })

  it('vincula Google a una cuenta local con el email ya verificado', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ email: 'ana@example.com', password: 'correct horse battery staple' })

    await User.updateOne(
      { email: 'ana@example.com' },
      { $set: { emailVerifiedAt: new Date() } },
    )

    mockGoogle({ sub: 'google-1', email: 'ana@example.com', email_verified: true })
    const { state, cookie } = await begin('google')

    const response = await callback('google', state, cookie)

    expect(response.headers.location).toBe(`${WEB_ORIGIN}/cuenta`)

    const user = await User.findOne({ email: 'ana@example.com' })
    expect(user?.googleId).toBe('google-1')
    expect(user?.emailVerifiedAt).toBeInstanceOf(Date)
  })

  it('vincula un segundo proveedor a una cuenta creada con OAuth y rota la sesión', async () => {
    mockGoogle()
    const first = await begin('google')
    const firstCallback = await callback('google', first.state, first.cookie)
    const firstSession = cookieValue(
      firstCallback,
      SESSION_COOKIE_NAME,
    ) as string
    const original = await User.findOne({ email: 'ana@example.com' })

    mockYahoo()
    const second = await begin('yahoo')
    const response = await callback('yahoo', second.state, second.cookie, {
      sessionCookie: firstSession,
    })

    expect(response.headers.location).toBe(`${WEB_ORIGIN}/cuenta`)

    expect(await User.countDocuments({})).toBe(1)
    const linked = await User.findOne({ email: 'ana@example.com' })
    expect(linked?._id.toString()).toBe(original?._id.toString())
    expect(linked?.googleId).toBe('google-1')
    expect(linked?.yahooId).toBe('yahoo-1')

    const oldToken = await Session.findOne({
      tokenHash: hashSessionToken(firstSession),
    })
    expect(oldToken).toBeNull()
    expect(await Session.countDocuments({})).toBe(1)
  })

  it('no sobrescribe un vínculo de Google existente para el mismo email', async () => {
    await User.create({
      email: 'ana@example.com',
      googleId: 'otra-google',
      passwordHash: 'hash-irrelevante',
    })

    mockGoogle({ sub: 'google-1', email: 'ana@example.com', email_verified: true })
    const { state, cookie } = await begin('google')

    const response = await callback('google', state, cookie)

    expect(redirectParams(response).get('reason')).toBe('account_conflict')
    expect(await User.countDocuments({})).toBe(1)
    expect(cookieValue(response, SESSION_COOKIE_NAME)).toBeNull()
  })

  it('una cuenta creada con OAuth no puede entrar con contraseña', async () => {
    mockYahoo()
    const { state, cookie } = await begin('yahoo')
    await callback('yahoo', state, cookie)

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ana@example.com', password: 'cualquier contraseña' })

    expect(login.status).toBe(401)
    expect(login.body).toEqual({ error: 'invalid_credentials' })
  })
})
