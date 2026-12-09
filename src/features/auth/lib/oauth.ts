import type { OAuthProvider } from '@shared/auth'
import { API_URL } from '@/shared/config'

/**
 * URL que inicia el flujo OAuth. `redirect` es la ruta interna a la que la API
 * devuelve al usuario; el backend descarta cualquier destino externo.
 */
export function buildOAuthStartUrl(
  provider: OAuthProvider,
  redirect: string,
): string {
  return `${API_URL}/auth/oauth/${provider}?redirect=${encodeURIComponent(redirect)}`
}

/**
 * OAuth necesita una navegación completa al proveedor (no un fetch):
 * `window.location.assign` sale de la SPA y vuelve al callback de la API.
 */
export function startOAuth(provider: OAuthProvider, redirect: string): void {
  window.location.assign(buildOAuthStartUrl(provider, redirect))
}
