import { createHash, randomBytes } from 'node:crypto'
import { z } from 'zod'
import {
  FACEBOOK_GRAPH_VERSION,
  type OAuthProviderConfig,
  type OAuthProviderName,
} from '../config/oauth'

const FETCH_TIMEOUT_MS = 10_000
const GOOGLE_USERINFO = 'https://openidconnect.googleapis.com/v1/userinfo'
const FACEBOOK_API = `https://graph.facebook.com/${FACEBOOK_GRAPH_VERSION}`

/** Error controlado del flujo OAuth; `code` viaja al frontend. */
export class OAuthError extends Error {
  constructor(readonly code: string) {
    super(code)
    this.name = 'OAuthError'
  }
}

export interface PkcePair {
  verifier: string
  challenge: string
}

/** Genera el par PKCE S256 (RFC 7636). */
export function createPkcePair(): PkcePair {
  const verifier = randomBytes(32).toString('base64url')
  const challenge = createHash('sha256').update(verifier).digest('base64url')
  return { verifier, challenge }
}

/** El state real vive en la cookie; en Mongo solo su SHA-256. */
export function hashOAuthState(state: string): string {
  return createHash('sha256').update(state).digest('hex')
}

interface AuthorizationParams {
  redirectUri: string
  state: string
  codeChallenge?: string
}

export function buildAuthorizeUrl(
  provider: OAuthProviderConfig,
  { redirectUri, state, codeChallenge }: AuthorizationParams,
): string {
  const url = new URL(provider.authorizeUrl)
  url.searchParams.set('client_id', provider.clientId)
  url.searchParams.set('redirect_uri', redirectUri)
  url.searchParams.set('response_type', 'code')
  url.searchParams.set('scope', provider.scope)
  url.searchParams.set('state', state)

  if (provider.pkce && codeChallenge) {
    url.searchParams.set('code_challenge', codeChallenge)
    url.searchParams.set('code_challenge_method', 'S256')
  }

  // Google: permite elegir cuenta aunque ya haya una sesión abierta.
  if (provider.name === 'google') {
    url.searchParams.set('prompt', 'select_account')
  }

  return url.toString()
}

const tokenResponseSchema = z.object({
  access_token: z.string().min(1).optional(),
  error: z.string().optional(),
})

interface ExchangeParams {
  code: string
  redirectUri: string
  codeVerifier?: string | null
}

async function postForm(
  url: string,
  body: URLSearchParams,
  headers: Record<string, string>,
): Promise<Response> {
  return fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
      ...headers,
    },
    body: body.toString(),
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  })
}

async function getWithParams(url: string, params: URLSearchParams): Promise<Response> {
  return fetch(`${url}?${params.toString()}`, {
    headers: {
      Accept: 'application/json',
      'User-Agent': 'alurageek-api',
    },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  })
}

/** Canjea el código de autorización por un access token. */
export async function exchangeCode(
  provider: OAuthProviderConfig,
  { code, redirectUri, codeVerifier }: ExchangeParams,
): Promise<string> {
  const body = new URLSearchParams({
    client_id: provider.clientId,
    client_secret: provider.clientSecret,
    code,
    redirect_uri: redirectUri,
    grant_type: 'authorization_code',
  })

  if (provider.pkce && codeVerifier) {
    body.set('code_verifier', codeVerifier)
  }

  const response =
    provider.tokenMethod === 'GET'
      ? await getWithParams(provider.tokenUrl, body)
      : await postForm(provider.tokenUrl, body, {
          'User-Agent': 'alurageek-api',
        })

  if (!response.ok) throw new OAuthError('exchange_failed')

  const parsed = tokenResponseSchema.safeParse(
    await response.json().catch(() => null),
  )

  if (!parsed.success || parsed.data.error || !parsed.data.access_token) {
    throw new OAuthError('exchange_failed')
  }

  return parsed.data.access_token
}

const googleUserSchema = z.object({
  sub: z.string().min(1),
  email: z.string().optional(),
  email_verified: z.boolean().optional(),
})

const facebookUserSchema = z.object({
  id: z.union([z.number(), z.string()]),
  email: z.string().optional(),
})

export interface OAuthProfile {
  providerId: string
  /** Email normalizado o null si el proveedor no ofrece uno. */
  email: string | null
  emailVerified: boolean
}

async function getJson(
  url: string,
  headers: Record<string, string> = {},
): Promise<unknown> {
  const response = await fetch(url, {
    headers: {
      Accept: 'application/json',
      'User-Agent': 'alurageek-api',
      ...headers,
    },
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  })

  if (!response.ok) throw new OAuthError('profile_failed')

  return response.json().catch(() => null)
}

async function fetchGoogleProfile(accessToken: string): Promise<OAuthProfile> {
  const data = await getJson(GOOGLE_USERINFO, {
    Authorization: `Bearer ${accessToken}`,
  })
  const parsed = googleUserSchema.safeParse(data)

  if (!parsed.success) throw new OAuthError('profile_failed')

  return {
    providerId: parsed.data.sub,
    email: parsed.data.email?.trim().toLowerCase() || null,
    emailVerified: parsed.data.email_verified === true,
  }
}

async function fetchFacebookProfile(accessToken: string): Promise<OAuthProfile> {
  const url = new URL(`${FACEBOOK_API}/me`)
  url.searchParams.set('fields', 'id,email')
  url.searchParams.set('access_token', accessToken)

  const data = await getJson(url.toString())
  const parsed = facebookUserSchema.safeParse(data)

  if (!parsed.success) throw new OAuthError('profile_failed')

  // Facebook no expone un flag de verificación: si devuelve email es que el
  // usuario lo confirmó en su cuenta. Si entró con teléfono, no habrá email.
  const email = parsed.data.email?.trim().toLowerCase() || null

  return {
    providerId: String(parsed.data.id),
    email,
    emailVerified: Boolean(email),
  }
}

export async function fetchOAuthProfile(
  provider: OAuthProviderName,
  accessToken: string,
): Promise<OAuthProfile> {
  switch (provider) {
    case 'google':
      return fetchGoogleProfile(accessToken)
    case 'facebook':
      return fetchFacebookProfile(accessToken)
  }
}
