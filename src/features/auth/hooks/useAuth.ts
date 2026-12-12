import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { AuthUserDto, LoginInput, RegisterInput } from '@shared/auth'
import {
  fetchCurrentUser,
  fetchOAuthProviders,
  login,
  logout,
  logoutAll,
  register,
  resendVerification,
  verifyEmail,
} from '../api/authApi'

export const authKeys = {
  me: ['auth', 'me'] as const,
  oauthProviders: ['auth', 'oauth-providers'] as const,
}

/**
 * Usuario de la sesión actual. `null` significa "no autenticado", no un error.
 * `retry: false` evita reintentos cuando el usuario simplemente no ha entrado.
 */
export function useSession() {
  return useQuery({
    queryKey: authKeys.me,
    queryFn: fetchCurrentUser,
    staleTime: 60_000,
    retry: false,
  })
}

export function useLogin() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: LoginInput) => login(input),
    onSuccess: (user: AuthUserDto) => {
      queryClient.setQueryData(authKeys.me, user)
    },
  })
}

export function useRegister() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (input: RegisterInput) => {
      await register(input)
      // El registro responde siempre 202; la sesión real se confirma con `me`.
      return fetchCurrentUser()
    },
    onSuccess: (user) => {
      queryClient.setQueryData(authKeys.me, user)
    },
  })
}

function useLogoutMutation(mutationFn: () => Promise<void>) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn,
    onSettled: () => {
      queryClient.setQueryData(authKeys.me, null)
    },
  })
}

export function useLogout() {
  return useLogoutMutation(logout)
}

export function useLogoutAll() {
  return useLogoutMutation(logoutAll)
}

/** Verifica el email y deja la sesión al día con el usuario devuelto. */
export function useVerifyEmail() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (token: string) => verifyEmail(token),
    onSuccess: (user: AuthUserDto) => {
      queryClient.setQueryData(authKeys.me, user)
    },
  })
}

export function useResendVerification() {
  return useMutation({
    mutationFn: resendVerification,
  })
}

/**
 * Proveedores OAuth configurados en la API. Si la petición falla, la UI
 * simplemente no muestra botones externos; el login con contraseña sigue.
 */
export function useOAuthProviders() {
  return useQuery({
    queryKey: authKeys.oauthProviders,
    queryFn: fetchOAuthProviders,
    staleTime: 5 * 60_000,
    retry: 1,
  })
}
