import { describe, expect, it } from 'vitest'
import { registerInputSchema } from '@shared/auth'
import { ApiError } from '@/shared/lib/http'
import { authErrorMessage, fieldErrorsOf } from './errors'

function apiError(payload: unknown, status = 400): ApiError {
  return new ApiError('error de prueba', status, payload)
}

describe('authErrorMessage', () => {
  it('traduce credenciales incorrectas', () => {
    expect(authErrorMessage(apiError({ error: 'invalid_credentials' }, 401))).toBe(
      'Email o contraseña incorrectos.',
    )
  })

  it('incluye los segundos de espera del bloqueo', () => {
    const message = authErrorMessage(
      apiError({ error: 'too_many_attempts', retryAfterSeconds: 42 }, 429),
    )

    expect(message).toContain('42 segundos')
  })

  it('traduce el rate limit general', () => {
    expect(authErrorMessage(apiError({ error: 'rate_limited' }, 429))).toBe(
      'Demasiadas peticiones. Espera un momento e inténtalo otra vez.',
    )
  })

  it('traduce un origen no permitido', () => {
    expect(authErrorMessage(apiError({ error: 'invalid_origin' }, 403))).toBe(
      'La petición no viene de un origen permitido.',
    )
  })

  it('usa un mensaje genérico para errores desconocidos', () => {
    expect(authErrorMessage(new Error('boom'))).toBe(
      'No se pudo completar la operación. Inténtalo de nuevo.',
    )
  })
})

describe('fieldErrorsOf', () => {
  it('asocia cada mensaje de Zod con su campo', () => {
    const parsed = registerInputSchema.safeParse({
      email: 'no-es-email',
      password: 'corta',
    })

    expect(parsed.success).toBe(false)

    if (!parsed.success) {
      const errors = fieldErrorsOf(parsed.error)

      expect(errors.email).toBeTypeOf('string')
      expect(errors.password).toContain('12 caracteres')
    }
  })
})
