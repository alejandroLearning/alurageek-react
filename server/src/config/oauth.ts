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
  userinfoUrl: string
  scope: string
  /** Google y Yahoo soportan PKCE S256. */
  pkce: boolean
  /** Yahoo exige `nonce` en la petición de autorización. */
  nonce?: boolean
}

export interface OAuthConfig {
  providers: Partial<Record<OAuthProviderName, OAuthProviderConfig>>
}

/** Solo las variables que necesita OAuth; facilita probarlo aislado. */
export type OAuthEnv = Pick<
  Env,
  | 'GOOGLE_CLIENT_ID'
  | 'GOOGLE_CLIENT_SECRET'
  | 'YAHOO_CLIENT_ID'
  | 'YAHOO_CLIENT_SECRET'
>

const GOOGLE = {
  authorizeUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
  tokenUrl: 'https://oauth2.googleapis.com/token',
  userinfoUrl: 'https://openidconnect.googleapis.com/v1/userinfo',
  scope: 'openid email profile',
  pkce: true,
} as const

const YAHOO = {
  authorizeUrl: 'https://api.login.yahoo.com/oauth2/request_auth',
  tokenUrl: 'https://api.login.yahoo.com/oauth2/get_token',
  userinfoUrl: 'https://api.login.yahoo.com/openid/v1/userinfo',
  scope: 'openid email profile',
  pkce: true,
  nonce: true,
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

  if (env.YAHOO_CLIENT_ID && env.YAHOO_CLIENT_SECRET) {
    providers.yahoo = {
      name: 'yahoo',
      clientId: env.YAHOO_CLIENT_ID,
      clientSecret: env.YAHOO_CLIENT_SECRET,
      ...YAHOO,
    }
  }

  return { providers }
}
