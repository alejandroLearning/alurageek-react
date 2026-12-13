import { Router, type Request, type Response } from 'express'
import { randomBytes, timingSafeEqual } from 'node:crypto'
import {
  OAUTH_ERROR_PATH,
  OAUTH_STATE_COOKIE,
  OAUTH_STATE_TTL_MS,
  oauthProviderNames,
  type OAuthConfig,
  type OAuthProviderName,
} from '../config/oauth'
import { SESSION_COOKIE_NAME } from '../config/session'
import { isProduction } from '../config/env'
import {
  getSessionToken,
  sessionCookieOptions,
} from '../lib/sessionCookie'
import { OAuthState } from '../models/oauthState'
import { createSession, deleteSessionByToken } from '../services/auth'
import {
  OAuthError,
  buildAuthorizeUrl,
  createPkcePair,
  exchangeCode,
  fetchOAuthProfile,
  hashOAuthState,
} from '../services/oauth'
import { findOrCreateOAuthUser } from '../services/oauthAccounts'

const DEFAULT_RETURN_TO = '/cuenta'
const MAX_RETURN_TO_LENGTH = 300

function stateCookieOptions() {
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax' as const,
    path: '/api/auth/oauth',
    maxAge: OAUTH_STATE_TTL_MS,
  }
}

function clearStateCookie(res: Response): void {
  res.clearCookie(OAUTH_STATE_COOKIE, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/api/auth/oauth',
  })
}

function providerOf(req: Request): OAuthProviderName | null {
  const raw: string | string[] | undefined = req.params.provider
  const value = Array.isArray(raw) ? raw[0] : raw

  return value && (oauthProviderNames as readonly string[]).includes(value)
    ? (value as OAuthProviderName)
    : null
}

function callbackUrl(webOrigin: string, provider: OAuthProviderName): string {
  return `${webOrigin}/api/auth/oauth/${provider}/callback`
}

/**
 * El origen del frontend que inició el flujo. Se toma de `Origin`/`Referer`
 * para que funcione igual en local (5173/4173) y en producción, sin configurar
 * una URL más. Si no hay cabecera válida se usa el primer origen permitido.
 */
function resolveWebOrigin(req: Request, allowedOrigins: string[]): string | null {
  for (const candidate of [req.get('origin'), req.get('referer')]) {
    if (!candidate) continue

    try {
      const origin = new URL(candidate).origin
      if (allowedOrigins.includes(origin)) return origin
    } catch {
      // Cabecera mal formada: probamos la siguiente.
    }
  }

  return allowedOrigins[0] ?? null
}

/** Solo rutas internas: evita redirecciones abiertas tras el callback. */
function safeReturnTo(value: unknown): string {
  if (typeof value !== 'string' || value.length > MAX_RETURN_TO_LENGTH) {
    return DEFAULT_RETURN_TO
  }

  const base = 'http://internal.invalid'

  try {
    const url = new URL(value, base)
    return url.origin === base && url.pathname.startsWith('/')
      ? `${url.pathname}${url.search}`
      : DEFAULT_RETURN_TO
  } catch {
    return DEFAULT_RETURN_TO
  }
}

/** `/admin` y sus subrutas, sin confundirlas con `/administracion`. */
function isAdminPath(path: string): boolean {
  return path === '/admin' || path.startsWith('/admin/')
}

function redirectError(res: Response, webOrigin: string, reason: string): void {
  const params = new URLSearchParams({ oauth: 'error', reason })
  res.redirect(302, `${webOrigin}${OAUTH_ERROR_PATH}?${params.toString()}`)
}

function safeEqual(left: string, right: string): boolean {
  const a = Buffer.from(left)
  const b = Buffer.from(right)
  return a.length === b.length && timingSafeEqual(a, b)
}

/** Valida cookie + query y consume el state (un solo uso). */
async function consumeState(
  req: Request,
  provider: OAuthProviderName,
) {
  const queryState = typeof req.query.state === 'string' ? req.query.state : ''
  const cookieState: unknown = req.cookies?.[OAUTH_STATE_COOKIE]

  if (
    !queryState ||
    typeof cookieState !== 'string' ||
    !safeEqual(queryState, cookieState)
  ) {
    return null
  }

  const record = await OAuthState.findOneAndDelete({
    stateHash: hashOAuthState(queryState),
    provider,
    expiresAt: { $gt: new Date() },
  })

  return record
}

export function createOAuthRouter(
  config: OAuthConfig,
  allowedOrigins: string[],
): Router {
  const router = Router()

  router.use((_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store')
    next()
  })

  // El frontend usa esta lista para mostrar solo los proveedores disponibles.
  router.get('/providers', (_req, res) => {
    res.json({
      providers: oauthProviderNames.filter((name) => config.providers[name]),
    })
  })

  router.get('/:provider', async (req, res) => {
    const provider = providerOf(req)

    if (!provider) {
      res.status(404).json({ error: 'not_found' })
      return
    }

    const providerConfig = config.providers[provider]

    if (!providerConfig) {
      res.status(503).json({ error: 'oauth_not_configured' })
      return
    }

    const webOrigin = resolveWebOrigin(req, allowedOrigins)

    if (!webOrigin) {
      res.status(400).json({ error: 'invalid_origin' })
      return
    }

    const state = randomBytes(32).toString('base64url')
    const pkce = providerConfig.pkce ? createPkcePair() : null
    const nonce = providerConfig.nonce
      ? randomBytes(16).toString('base64url')
      : undefined

    await OAuthState.create({
      stateHash: hashOAuthState(state),
      provider,
      codeVerifier: pkce?.verifier ?? null,
      webOrigin,
      returnTo: safeReturnTo(req.query.redirect),
      expiresAt: new Date(Date.now() + OAUTH_STATE_TTL_MS),
    })

    res.cookie(OAUTH_STATE_COOKIE, state, stateCookieOptions())
    res.redirect(
      302,
      buildAuthorizeUrl(providerConfig, {
        redirectUri: callbackUrl(webOrigin, provider),
        state,
        codeChallenge: pkce?.challenge,
        nonce,
      }),
    )
  })

  router.get('/:provider/callback', async (req, res) => {
    const provider = providerOf(req)

    if (!provider) {
      res.status(404).json({ error: 'not_found' })
      return
    }

    const providerConfig = config.providers[provider]

    if (!providerConfig) {
      res.status(503).json({ error: 'oauth_not_configured' })
      return
    }

    const fallbackOrigin = allowedOrigins[0] ?? ''
    const stateRecord = await consumeState(req, provider)
    clearStateCookie(res)

    if (!stateRecord) {
      redirectError(res, fallbackOrigin, 'invalid_state')
      return
    }

    const { webOrigin, returnTo } = stateRecord

    if (typeof req.query.error === 'string') {
      redirectError(
        res,
        webOrigin,
        req.query.error === 'access_denied' ? 'access_denied' : 'provider_error',
      )
      return
    }

    const code = typeof req.query.code === 'string' ? req.query.code : ''

    if (!code) {
      redirectError(res, webOrigin, 'missing_code')
      return
    }

    let profile

    try {
      const accessToken = await exchangeCode(providerConfig, {
        code,
        redirectUri: callbackUrl(webOrigin, provider),
        codeVerifier: stateRecord.codeVerifier,
      })

      profile = await fetchOAuthProfile(providerConfig, accessToken)
    } catch (error) {
      const reason = error instanceof OAuthError ? error.code : 'exchange_failed'
      console.error(`[oauth] fallo con ${provider}: ${reason}`)
      redirectError(res, webOrigin, reason)
      return
    }

    if (!profile.email) {
      redirectError(res, webOrigin, 'email_missing')
      return
    }

    if (!profile.emailVerified) {
      redirectError(res, webOrigin, 'email_unverified')
      return
    }

    const { user, error } = await findOrCreateOAuthUser({
      provider,
      providerId: profile.providerId,
      email: profile.email,
    })

    if (!user) {
      redirectError(res, webOrigin, error ?? 'account_conflict')
      return
    }

    // Anti-fijación: la sesión que hubiera en la cookie deja de valer.
    const previousToken = getSessionToken(req)
    if (previousToken) await deleteSessionByToken(previousToken)

    const { token } = await createSession(user._id)
    res.cookie(SESSION_COOKIE_NAME, token, sessionCookieOptions())

    // Mismo criterio que el login con contraseña: el administrador va a su
    // panel salvo que ya viniera de una ruta de administración.
    const isAdmin = user.role === 'admin' || user.role === 'superadmin'
    const destination = isAdminPath(returnTo)
      ? isAdmin
        ? returnTo
        : '/'
      : isAdmin
        ? '/admin'
        : returnTo

    res.redirect(302, `${webOrigin}${destination}`)
  })

  return router
}
