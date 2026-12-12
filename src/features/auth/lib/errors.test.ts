import { describe, expect, it } from 'vitest'
import { registerInputSchema } from '@shared/auth'
import { ApiError } from '@/shared/lib/http'
import { authErrorMessage, fieldErrorsOf, oauthErrorMessage } from './errors'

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

  it('responde en inglés cuando se le pide', () => {
    expect(
      authErrorMessage(apiError({ error: 'invalid_credentials' }, 401), 'en'),
    ).toBe('Incorrect email or password.')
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

  it('traduce los mensajes de Zod al inglés', () => {
    const parsed = registerInputSchema.safeParse({
      email: 'no-es-email',
      password: 'corta',
    })

    if (!parsed.success) {
      const errors = fieldErrorsOf(parsed.error, 'en')

      expect(errors.email).toBe('Invalid email')
      expect(errors.password).toContain('12 characters')
    }
  })
})

describe('oauthErrorMessage', () => {
  it('no devuelve mensaje si no hay error', () => {
    expect(oauthErrorMessage(null)).toBeNull()
  })

  it('explica que la cuenta local debe verificar el email o entrar con contraseña', () => {
    expect(oauthErrorMessage('account_exists')).toBe(
      'Ya existe una cuenta con ese email. Verifica tu email o entra con tu contraseña.',
    )
  })

  it('explica la cancelación en el proveedor', () => {
    expect(oauthErrorMessage('access_denied')).toBe(
      'Cancelaste el acceso en el proveedor.',
    )
  })

  it('avisa cuando el proveedor no comparte email', () => {
    expect(oauthErrorMessage('email_missing')).toBe(
      'El proveedor no compartió un email. Usa otro método de acceso.',
    )
  })

  it('usa un mensaje genérico para un motivo desconocido', () => {
    expect(oauthErrorMessage('motivo-nuevo')).toBe(
      'No se pudo completar el acceso con el proveedor. Inténtalo de nuevo.',
    )
  })

  it('responde en inglés cuando se le pide', () => {
    expect(oauthErrorMessage('access_denied', 'en')).toBe(
      'You cancelled access at the provider.',
    )
  })
})
