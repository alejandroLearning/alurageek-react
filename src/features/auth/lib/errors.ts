import type { ZodError } from 'zod'
import { ApiError } from '@/shared/lib/http'

interface ErrorPayload {
  error?: string
  retryAfterSeconds?: number
}

function payloadOf(error: unknown): ErrorPayload {
  if (!(error instanceof ApiError)) return {}
  if (!error.payload || typeof error.payload !== 'object') return {}
  return error.payload as ErrorPayload
}

/** Mensaje listo para mostrar al usuario a partir del error de la API. */
export function authErrorMessage(error: unknown): string {
  const payload = payloadOf(error)

  switch (payload.error) {
    case 'invalid_credentials':
      return 'Email o contraseña incorrectos.'
    case 'too_many_attempts': {
      const seconds = payload.retryAfterSeconds ?? 60
      return `Demasiados intentos fallidos. Prueba de nuevo en ${seconds} segundos.`
    }
    case 'rate_limited':
      return 'Demasiadas peticiones. Espera un momento e inténtalo otra vez.'
    case 'invalid_origin':
      return 'La petición no viene de un origen permitido.'
    case 'invalid_body':
      return 'Revisa el email y la contraseña.'
    case 'unauthorized':
      return 'Tu sesión ha caducado. Inicia sesión de nuevo.'
    default:
      return 'No se pudo completar la operación. Inténtalo de nuevo.'
  }
}

/** Convierte los errores de Zod en un mapa campo -> primer mensaje. */
export function fieldErrorsOf(error: ZodError): Record<string, string> {
  const errors: Record<string, string> = {}

  for (const issue of error.issues) {
    const field = issue.path.join('.') || 'form'
    errors[field] ??= issue.message
  }

  return errors
}

const OAUTH_ERROR_MESSAGES: Record<string, string> = {
  invalid_state:
    'El acceso externo caducó o se abrió en otra pestaña. Inténtalo de nuevo.',
  access_denied: 'Cancelaste el acceso en el proveedor.',
  missing_code: 'El proveedor no devolvió el código de acceso. Inténtalo de nuevo.',
  exchange_failed:
    'No se pudo completar el acceso con el proveedor. Inténtalo de nuevo.',
  profile_failed:
    'No se pudo leer tu perfil del proveedor. Inténtalo de nuevo.',
  email_unverified:
    'El proveedor no ha verificado tu email, así que no podemos crear la cuenta.',
  email_missing:
    'El proveedor no compartió un email. Usa otro método de acceso.',
  account_exists:
    'Ya existe una cuenta con ese email. Entra con tu contraseña.',
  account_conflict:
    'Ese email ya está vinculado a otra cuenta. Entra con tu contraseña.',
  provider_error: 'El proveedor rechazó el acceso. Inténtalo de nuevo.',
}

/**
 * Mensaje para los errores que el callback de OAuth devuelve en
 * `/login?oauth=error&reason=...`. Devuelve null si no hay error.
 */
export function oauthErrorMessage(reason: string | null): string | null {
  if (!reason) return null

  return (
    OAUTH_ERROR_MESSAGES[reason] ??
    'No se pudo completar el acceso con el proveedor. Inténtalo de nuevo.'
  )
}
