import 'dotenv/config'
import { z } from 'zod'

/** Origen de variables: `process.env` en la app y un objeto en los tests. */
export type EnvSource = Record<string, string | undefined>

function splitOrigins(value: string): string[] {
  return value
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean)
}

function isValidOrigin(origin: string): boolean {
  try {
    const url = new URL(origin)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

/** Una variable opcional: el string vacío cuenta como no configurada. */
const optionalSecret = z
  .string()
  .trim()
  .optional()
  .transform((value) => (value ? value : undefined))

/**
 * Variables de entorno de la API.
 * Se validan al arrancar para fallar rápido si falta algo.
 */
const envSchema = z
  .object({
    NODE_ENV: z
      .enum(['development', 'test', 'production'])
      .default('development'),
    PORT: z.coerce.number().int().positive().max(65_535).default(4000),
    MONGODB_URI: z
      .string()
      .min(1)
      .refine(
        (value) => /^mongodb(\+srv)?:\/\//.test(value),
        'Debe empezar por mongodb:// o mongodb+srv://',
      )
      .default('mongodb://127.0.0.1:27017/alurageek'),
    CORS_ORIGIN: z
      .string()
      .default('http://localhost:5173,http://localhost:4173')
      .transform(splitOrigins)
      .refine(
        (origins) => origins.length > 0 && origins.every(isValidOrigin),
        'Debe contener URLs http(s) separadas por comas',
      ),
    // OAuth es opcional: si un proveedor no está configurado, sus rutas
    // responden 503 y el frontend no muestra su botón.
    GOOGLE_CLIENT_ID: optionalSecret,
    GOOGLE_CLIENT_SECRET: optionalSecret,
    YAHOO_CLIENT_ID: optionalSecret,
    YAHOO_CLIENT_SECRET: optionalSecret,
    // Pagos opcionales: sin clave, el checkout responde 503 y el resto sigue.
    // Debe ser una clave de Stripe en modo test (sk_test_...).
    STRIPE_SECRET_KEY: optionalSecret,
    // Verificación de email opcional (Resend, plan gratuito).
    // Sin clave, el registro funciona pero no se envían enlaces.
    RESEND_API_KEY: optionalSecret,
    EMAIL_FROM: optionalSecret,
  })
  .superRefine((value, ctx) => {
    const pairs = [
      ['GOOGLE', value.GOOGLE_CLIENT_ID, value.GOOGLE_CLIENT_SECRET],
      ['YAHOO', value.YAHOO_CLIENT_ID, value.YAHOO_CLIENT_SECRET],
    ] as const

    for (const [provider, clientId, clientSecret] of pairs) {
      if (Boolean(clientId) === Boolean(clientSecret)) continue

      ctx.addIssue({
        code: 'custom',
        path: [`${provider}_CLIENT_SECRET`],
        message: `${provider}_CLIENT_ID y ${provider}_CLIENT_SECRET deben configurarse juntos`,
      })
    }

    // Nunca se permite una clave real: este proyecto solo cobra en modo test.
    if (
      value.STRIPE_SECRET_KEY &&
      !value.STRIPE_SECRET_KEY.startsWith('sk_test_')
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['STRIPE_SECRET_KEY'],
        message: 'Debe ser una clave de Stripe en modo test (sk_test_...)',
      })
    }
  })

export type Env = z.infer<typeof envSchema>

/**
 * En producción no aceptamos los valores locales por defecto: es mejor que el
 * despliegue falle al arrancar a que Render se conecte a un Mongo inexistente.
 */
function productionIssues(source: EnvSource, value: Env): string[] {
  if (value.NODE_ENV !== 'production') return []

  const issues: string[] = []

  if (!source.MONGODB_URI?.trim()) {
    issues.push('  - MONGODB_URI: obligatoria en producción (cadena de Atlas)')
  }

  if (!source.CORS_ORIGIN?.trim()) {
    issues.push('  - CORS_ORIGIN: obligatoria en producción (dominio de Vercel)')
  }

  if (/mongodb(\+srv)?:\/\/.*(localhost|127\.0\.0\.1)/i.test(value.MONGODB_URI)) {
    issues.push('  - MONGODB_URI: no puede apuntar a localhost en producción')
  }

  return issues
}

export function parseEnv(source: EnvSource = process.env): Env {
  const parsed = envSchema.safeParse(source)

  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n')

    throw new Error(`Variables de entorno inválidas:\n${details}`)
  }

  const issues = productionIssues(source, parsed.data)
  if (issues.length > 0) {
    throw new Error(`Variables de entorno inválidas:\n${issues.join('\n')}`)
  }

  return parsed.data
}

export const env = parseEnv()

export const isProduction = env.NODE_ENV === 'production'
export const isTest = env.NODE_ENV === 'test'
