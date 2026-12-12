import { z } from 'zod'

export const userRoles = ['user', 'admin', 'superadmin'] as const
export type UserRole = (typeof userRoles)[number]

const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email('Email inválido')
  .max(254)

// La longitud es la defensa principal; no imponemos reglas de composición.
const passwordSchema = z
  .string()
  .min(12, 'La contraseña debe tener al menos 12 caracteres')
  .max(128, 'La contraseña no puede superar 128 caracteres')

/** Cuerpo de POST /api/auth/register. */
export const registerInputSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
})

/** Cuerpo de POST /api/auth/login. */
export const loginInputSchema = z.object({
  email: emailSchema,
  password: z
    .string()
    .min(1, 'Escribe tu contraseña')
    .max(128, 'La contraseña no puede superar 128 caracteres'),
})

export type RegisterInput = z.infer<typeof registerInputSchema>
export type LoginInput = z.infer<typeof loginInputSchema>

/** Cuerpo de POST /api/auth/verify-email. */
export const verifyEmailInputSchema = z.object({
  token: z
    .string()
    .trim()
    .min(20, 'El enlace de verificación no es válido')
    .max(200, 'El enlace de verificación no es válido'),
})

export type VerifyEmailInput = z.infer<typeof verifyEmailInputSchema>

/** Usuario tal como se expone al cliente; nunca incluye el hash. */
export interface AuthUserDto {
  id: string
  email: string
  role: UserRole
  /** true si el email se confirmó (enlace propio o proveedor OAuth). */
  emailVerified: boolean
  createdAt: string
}

export interface AuthResponse {
  user: AuthUserDto
}

/** Respuesta genérica de registro: no revela si el email ya existía. */
export interface RegisterResponse {
  status: 'accepted'
}

/** Proveedores OAuth que la API puede habilitar por configuración. */
export const oauthProviders = ['google', 'yahoo'] as const
export type OAuthProvider = (typeof oauthProviders)[number]

/** GET /api/auth/oauth/providers: solo aparecen los configurados. */
export interface OAuthProvidersResponse {
  providers: OAuthProvider[]
}

export const oauthProvidersResponseSchema = z.object({
  providers: z.array(z.enum(oauthProviders)),
})
