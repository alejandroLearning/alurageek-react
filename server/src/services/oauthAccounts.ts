import type { OAuthProviderName } from '../config/oauth'
import { User, type UserDocument } from '../models/user'

export interface OAuthAccountInput {
  provider: OAuthProviderName
  providerId: string
  email: string
}

/** Motivos por los que no se puede usar la cuenta encontrada. */
export type OAuthAccountError = 'account_exists' | 'account_conflict'

export interface OAuthAccountResult {
  user: UserDocument | null
  error?: OAuthAccountError
}

function providerField(provider: OAuthProviderName): 'googleId' | 'facebookId' {
  return provider === 'google' ? 'googleId' : 'facebookId'
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === 11000
  )
}

/**
 * Busca la cuenta del proveedor, la vincula por email o crea una nueva.
 *
 * Solo se llama con un email verificado por el proveedor.
 *
 * Política de vinculación:
 * - Si el id del proveedor ya existe, inicia sesión con esa cuenta.
 * - Si existe una cuenta creada con OAuth (sin contraseña) con el mismo email,
 *   se añade el segundo proveedor: ambos han verificado el email.
 * - Si existe una cuenta local con contraseña, NO se vincula sola. Como el
 *   registro local no verifica el email, vincularla permitiría el "secuestro
 *   previo": alguien registra el email de otra persona y espera a que entre con
 *   Google. Se devuelve `account_exists` y el usuario debe entrar con su
 *   contraseña; el vínculo explícito llegará con la verificación de email.
 */
export async function findOrCreateOAuthUser({
  provider,
  providerId,
  email,
}: OAuthAccountInput): Promise<OAuthAccountResult> {
  const field = providerField(provider)

  const linked = await User.findOne({ [field]: providerId })
  if (linked) return { user: linked }

  const byEmail = await User.findOne({ email }).select('+passwordHash')

  if (byEmail) {
    const existingId = byEmail[field]

    if (existingId && existingId !== providerId) {
      return { user: null, error: 'account_conflict' }
    }

    if (existingId) return { user: byEmail }

    if (byEmail.passwordHash) {
      return { user: null, error: 'account_exists' }
    }

    byEmail[field] = providerId
    await byEmail.save()
    return { user: byEmail }
  }

  try {
    const created = await User.create({ email, [field]: providerId })
    return { user: created }
  } catch (error) {
    if (!isDuplicateKeyError(error)) throw error

    // Otra petición simultánea ganó la carrera: recuperamos su usuario.
    const racedByProvider = await User.findOne({ [field]: providerId })
    if (racedByProvider) return { user: racedByProvider }

    const racedByEmail = await User.findOne({ email }).select('+passwordHash')
    if (!racedByEmail) throw error

    const racedId = racedByEmail[field]

    if (racedId && racedId !== providerId) {
      return { user: null, error: 'account_conflict' }
    }

    if (racedId) return { user: racedByEmail }

    if (racedByEmail.passwordHash) {
      return { user: null, error: 'account_exists' }
    }

    racedByEmail[field] = providerId
    await racedByEmail.save()
    return { user: racedByEmail }
  }
}
