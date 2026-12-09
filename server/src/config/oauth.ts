import { oauthProviders, type OAuthProvider } from '../../../shared/auth'
import type { Env } from './env'

/** Nombre de la cookie que liga el `state` de OAuth a este navegador. */
export const OAUTH_STATE_COOKIE = 'alurageek_oauth'

/** El usuario tiene 10 minutos para completar el consentimiento. */
export const OAUTH_STATE_TTL_MS = 10 * 60 * 1000

/** Ruta del frontend donde se explican los errores de OAuth. */
export const OAUTH_ERROR_PATH = '/login'

export const oauthProviderNames = oauthProviders

export type OAuthProviderName = OAuthProvider

export interface OAuthProviderConfig {
  name: OAuthProviderName
  clientId: string
  clientSecret: string
  authorizeUrl: string
  tokenUrl: string
  scope: string
  /** GitHub no soporta PKCE en sus OAuth Apps; Google sí. */
  pkce: boolean
}

export interface OAuthConfig {
  providers: Partial<Record<OAuthProviderName, OAuthProviderConfig>>
}

/** Solo las variables que necesita OAuth; facilita probarlo aislado. */
export type OAuthEnv = Pick<
  Env,
  | 'GOOGLE_CLIENT_ID'
  | 'GOOGLE_CLIENT_SECRET'
  | 'GITHUB_CLIENT_ID'
  | 'GITHUB_CLIENT_SECRET'
>

const GOOGLE = {
  authorizeUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
  tokenUrl: 'https://oauth2.googleapis.com/token',
  scope: 'openid email profile',
  pkce: true,
} as const

const GITHUB = {
  authorizeUrl: 'https://github.com/login/oauth/authorize',
  tokenUrl: 'https://github.com/login/oauth/access_token',
  scope: 'user:email',
  // GitHub no acepta code_challenge en OAuth Apps; el `state` ligado a cookie
  // y el client secret siguen protegiendo el flujo.
  pkce: false,
} as const

/** Construye la configuración solo con los proveedores completos. */
export function buildOAuthConfig(env: OAuthEnv): OAuthConfig {
  const providers: OAuthConfig['providers'] = {}

  if (env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) {
    providers.google = {
      name: 'google',
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
      ...GOOGLE,
    }
  }

  if (env.GITHUB_CLIENT_ID && env.GITHUB_CLIENT_SECRET) {
    providers.github = {
      name: 'github',
      clientId: env.GITHUB_CLIENT_ID,
      clientSecret: env.GITHUB_CLIENT_SECRET,
      ...GITHUB,
    }
  }

  return { providers }
}
