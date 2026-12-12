import type { ZodError } from 'zod'
import { translate, type Language, type TranslationKey } from '@/shared/i18n'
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
export function authErrorMessage(
  error: unknown,
  language: Language = 'es',
): string {
  const payload = payloadOf(error)

  switch (payload.error) {
    case 'invalid_credentials':
      return translate(language, 'errors.invalidCredentials')
    case 'too_many_attempts': {
      const seconds = payload.retryAfterSeconds ?? 60
      return translate(language, 'errors.tooManyAttempts', { seconds })
    }
    case 'rate_limited':
      return translate(language, 'errors.rateLimited')
    case 'invalid_origin':
      return translate(language, 'errors.invalidOrigin')
    case 'invalid_body':
      return translate(language, 'errors.invalidAuthBody')
    case 'unauthorized':
      return translate(language, 'errors.unauthorized')
    case 'invalid_token':
      return translate(language, 'errors.invalidToken')
    case 'already_verified':
      return translate(language, 'errors.alreadyVerified')
    case 'email_not_configured':
      return translate(language, 'errors.emailNotConfigured')
    case 'email_delivery_failed':
      return translate(language, 'errors.emailDeliveryFailed')
    case 'email_cooldown': {
      const seconds = payload.retryAfterSeconds ?? 60
      return translate(language, 'errors.emailCooldown', { seconds })
    }
    default:
      return translate(language, 'errors.generic')
  }
}

/**
 * Convierte los errores de Zod en un mapa campo -> mensaje traducido.
 * No mostramos `issue.message` porque los esquemas compartidos están en
 * español; el campo y el código bastan para elegir la traducción correcta.
 */
export function fieldErrorsOf(
  error: ZodError,
  language: Language = 'es',
): Record<string, string> {
  const errors: Record<string, string> = {}

  for (const issue of error.issues) {
    const field = issue.path.join('.') || 'form'

    if (errors[field]) continue

    if (field === 'email') {
      errors[field] = translate(language, 'validation.email')
      continue
    }

    if (field === 'password') {
      if (issue.code === 'too_big') {
        errors[field] = translate(language, 'validation.passwordTooLong')
        continue
      }

      if (issue.code === 'too_small') {
        const minimum =
          'minimum' in issue && typeof issue.minimum === 'number'
            ? issue.minimum
            : 12

        errors[field] = translate(
          language,
          minimum > 1
            ? 'validation.passwordTooShort'
            : 'validation.passwordRequired',
        )
        continue
      }
    }

    errors[field] = issue.message
  }

  return errors
}

const OAUTH_ERROR_KEYS: Record<string, TranslationKey> = {
  invalid_state: 'errors.oauth.invalidState',
  access_denied: 'errors.oauth.accessDenied',
  missing_code: 'errors.oauth.missingCode',
  exchange_failed: 'errors.oauth.exchangeFailed',
  profile_failed: 'errors.oauth.profileFailed',
  email_unverified: 'errors.oauth.emailUnverified',
  email_missing: 'errors.oauth.emailMissing',
  account_exists: 'errors.oauth.accountExists',
  account_conflict: 'errors.oauth.accountConflict',
  provider_error: 'errors.oauth.providerError',
}

/**
 * Mensaje para los errores que el callback de OAuth devuelve en
 * `/login?oauth=error&reason=...`. Devuelve null si no hay error.
 */
export function oauthErrorMessage(
  reason: string | null,
  language: Language = 'es',
): string | null {
  if (!reason) return null

  return translate(
    language,
    OAUTH_ERROR_KEYS[reason] ?? 'errors.oauth.generic',
  )
}
