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

/** Versión de Graph API; subir cuando Meta retire esta. */
export const FACEBOOK_GRAPH_VERSION = 'v23.0'

export interface OAuthProviderConfig {
  name: OAuthProviderName
  clientId: string
  clientSecret: string
  authorizeUrl: string
  tokenUrl: string
  scope: string
  /** Google soporta PKCE S256; Facebook no lo documenta para el flujo web. */
  pkce: boolean
  /** Cómo espera el proveedor el canje del código. */
  tokenMethod: 'POST' | 'GET'
}

export interface OAuthConfig {
  providers: Partial<Record<OAuthProviderName, OAuthProviderConfig>>
}

/** Solo las variables que necesita OAuth; facilita probarlo aislado. */
export type OAuthEnv = Pick<
  Env,
  | 'GOOGLE_CLIENT_ID'
  | 'GOOGLE_CLIENT_SECRET'
  | 'FACEBOOK_CLIENT_ID'
  | 'FACEBOOK_CLIENT_SECRET'
>

const GOOGLE = {
  authorizeUrl: 'https://accounts.google.com/o/oauth2/v2/auth',
  tokenUrl: 'https://oauth2.googleapis.com/token',
  scope: 'openid email profile',
  pkce: true,
  tokenMethod: 'POST',
} as const

const FACEBOOK = {
  authorizeUrl: `https://www.facebook.com/${FACEBOOK_GRAPH_VERSION}/dialog/oauth`,
  tokenUrl: `https://graph.facebook.com/${FACEBOOK_GRAPH_VERSION}/oauth/access_token`,
  scope: 'email',
  // Facebook Login no documenta PKCE para el flujo web; el `state` ligado a
  // cookie y el client secret siguen protegiendo el flujo.
  pkce: false,
  tokenMethod: 'GET',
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

  if (env.FACEBOOK_CLIENT_ID && env.FACEBOOK_CLIENT_SECRET) {
    providers.facebook = {
      name: 'facebook',
      clientId: env.FACEBOOK_CLIENT_ID,
      clientSecret: env.FACEBOOK_CLIENT_SECRET,
      ...FACEBOOK,
    }
  }

  return { providers }
}
