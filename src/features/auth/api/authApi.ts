import type {
  AuthResponse,
  AuthUserDto,
  LoginInput,
  OAuthProvider,
  RegisterInput,
  RegisterResponse,
} from '@shared/auth'
import { oauthProvidersResponseSchema } from '@shared/auth'
import { API_URL } from '@/shared/config'
import { ApiError, requestJson } from '@/shared/lib/http'

/**
 * Cliente de los endpoints de auth.
 *
 * Todas las peticiones van a `/api` (mismo origen), así que la cookie de
 * sesión `httpOnly` viaja automáticamente y no hay que leerla desde JS.
 */
export async function fetchCurrentUser(): Promise<AuthUserDto | null> {
  try {
    const data = await requestJson<AuthResponse>(API_URL, '/auth/me')
    return data.user
  } catch (error) {
    // Sin sesión, `me` responde 401: para la UI eso es "no hay usuario".
    if (error instanceof ApiError && error.status === 401) return null
    throw error
  }
}

export async function login(input: LoginInput): Promise<AuthUserDto> {
  const data = await requestJson<AuthResponse>(API_URL, '/auth/login', {
    method: 'POST',
    body: input,
  })

  return data.user
}

export async function register(input: RegisterInput): Promise<RegisterResponse> {
  return requestJson<RegisterResponse>(API_URL, '/auth/register', {
    method: 'POST',
    body: input,
  })
}

export async function logout(): Promise<void> {
  await requestJson<void>(API_URL, '/auth/logout', { method: 'POST' })
}

export async function logoutAll(): Promise<void> {
  await requestJson<void>(API_URL, '/auth/logout-all', { method: 'POST' })
}

/** Confirma el email con el token del enlace; devuelve el usuario actualizado. */
export async function verifyEmail(token: string): Promise<AuthUserDto> {
  const data = await requestJson<AuthResponse>(API_URL, '/auth/verify-email', {
    method: 'POST',
    body: { token },
  })

  return data.user
}

/** Pide un enlace nuevo para la cuenta con sesión. */
export async function resendVerification(): Promise<void> {
  await requestJson<void>(API_URL, '/auth/resend-verification', {
    method: 'POST',
  })
}

/** Proveedores OAuth habilitados en la API (puede ser una lista vacía). */
export async function fetchOAuthProviders(): Promise<OAuthProvider[]> {
  const data = await requestJson<unknown>(API_URL, '/auth/oauth/providers')
  return oauthProvidersResponseSchema.parse(data).providers
}
