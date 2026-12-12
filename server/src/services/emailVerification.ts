import { createHash, randomBytes } from 'node:crypto'
import type { Types } from 'mongoose'
import { User, type UserDocument } from '../models/user'

/** El enlace caduca a las 24 h; pasado ese tiempo hay que pedir otro. */
export const EMAIL_VERIFICATION_TTL_MS = 24 * 60 * 60 * 1000

/** Espera mínima entre reenvíos para no convertirlo en un amplificador. */
export const EMAIL_VERIFICATION_COOLDOWN_MS = 60 * 1000

/** En Mongo solo se guarda el hash; el token real viaja únicamente por email. */
export function hashVerificationToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

/**
 * Genera un token nuevo, lo guarda hasheado y devuelve el valor en claro.
 *
 * Cada llamada invalida el token anterior: solo el último enlace funciona.
 */
export async function issueVerificationToken(
  userId: Types.ObjectId | string,
): Promise<string> {
  const token = randomBytes(32).toString('base64url')
  const now = new Date()

  await User.updateOne(
    { _id: userId },
    {
      $set: {
        emailVerificationTokenHash: hashVerificationToken(token),
        emailVerificationExpiresAt: new Date(
          now.getTime() + EMAIL_VERIFICATION_TTL_MS,
        ),
        emailVerificationSentAt: now,
      },
    },
  )

  return token
}

/** Carga los campos de verificación, ocultos en las consultas normales. */
export function loadVerificationState(
  userId: Types.ObjectId | string,
): Promise<UserDocument | null> {
  return User.findById(userId).select(
    '+emailVerificationTokenHash +emailVerificationExpiresAt +emailVerificationSentAt',
  )
}

/** Milisegundos que faltan para poder reenviar; 0 si ya se puede. */
export function resendCooldownRemainingMs(sentAt?: Date | null): number {
  if (!sentAt) return 0

  const elapsed = Date.now() - sentAt.getTime()
  return Math.max(0, EMAIL_VERIFICATION_COOLDOWN_MS - elapsed)
}

/**
 * Consume un token: lo busca por hash, comprueba la caducidad, marca el email
 * como verificado y borra el token para que no se pueda reutilizar.
 *
 * Devuelve null si el token no existe o ya caducó; el cliente recibe el mismo
 * error en ambos casos para no dar pistas.
 */
export async function consumeVerificationToken(
  token: string,
): Promise<UserDocument | null> {
  const now = new Date()

  const user = await User.findOne({
    emailVerificationTokenHash: hashVerificationToken(token),
    emailVerificationExpiresAt: { $gt: now },
  }).select('+emailVerificationTokenHash +emailVerificationExpiresAt')

  if (!user) return null

  user.emailVerifiedAt = now
  user.emailVerificationTokenHash = undefined
  user.emailVerificationExpiresAt = undefined
  await user.save()

  return user
}
