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

function providerField(provider: OAuthProviderName): 'googleId' | 'yahooId' {
  return provider === 'google' ? 'googleId' : 'yahooId'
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
 * - Si existe una cuenta local con contraseña y el email ya está verificado, se
 *   vincula el proveedor: el proveedor también demuestra ser el dueño.
 * - Si la cuenta local aún no verificó el email, NO se vincula: el registro no
 *   demuestra ser el dueño y vincularla permitiría el "secuestro previo".
 *   Se devuelve `account_exists`; el usuario debe verificar su email o entrar
 *   con su contraseña y añadir el proveedor desde una cuenta verificada.
 */
export async function findOrCreateOAuthUser({
  provider,
  providerId,
  email,
}: OAuthAccountInput): Promise<OAuthAccountResult> {
  const field = providerField(provider)

  /** El email llega verificado por el proveedor: la cuenta queda confirmada. */
  function markVerified(user: UserDocument): boolean {
    if (user.emailVerifiedAt) return false
    user.emailVerifiedAt = new Date()
    return true
  }

  const linked = await User.findOne({ [field]: providerId })
  if (linked) {
    if (markVerified(linked)) await linked.save()
    return { user: linked }
  }

  const byEmail = await User.findOne({ email }).select('+passwordHash')

  if (byEmail) {
    const existingId = byEmail[field]

    if (existingId && existingId !== providerId) {
      return { user: null, error: 'account_conflict' }
    }

    if (existingId) {
      if (markVerified(byEmail)) await byEmail.save()
      return { user: byEmail }
    }

    if (byEmail.passwordHash && !byEmail.emailVerifiedAt) {
      return { user: null, error: 'account_exists' }
    }

    byEmail[field] = providerId
    markVerified(byEmail)
    await byEmail.save()
    return { user: byEmail }
  }

  try {
    const created = await User.create({
      email,
      [field]: providerId,
      emailVerifiedAt: new Date(),
    })
    return { user: created }
  } catch (error) {
    if (!isDuplicateKeyError(error)) throw error

    // Otra petición simultánea ganó la carrera: recuperamos su usuario.
    const racedByProvider = await User.findOne({ [field]: providerId })
    if (racedByProvider) {
      if (markVerified(racedByProvider)) await racedByProvider.save()
      return { user: racedByProvider }
    }

    const racedByEmail = await User.findOne({ email }).select('+passwordHash')
    if (!racedByEmail) throw error

    const racedId = racedByEmail[field]

    if (racedId && racedId !== providerId) {
      return { user: null, error: 'account_conflict' }
    }

    if (racedId) {
      if (markVerified(racedByEmail)) await racedByEmail.save()
      return { user: racedByEmail }
    }

    if (racedByEmail.passwordHash && !racedByEmail.emailVerifiedAt) {
      return { user: null, error: 'account_exists' }
    }

    racedByEmail[field] = providerId
    markVerified(racedByEmail)
    await racedByEmail.save()
    return { user: racedByEmail }
  }
}
