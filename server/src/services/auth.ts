import { createHash, randomBytes } from 'node:crypto'
import { hash, verify } from '@node-rs/argon2'
import type { Types } from 'mongoose'
import { SESSION_TTL_MS } from '../config/session'
import { Session } from '../models/session'
import { User, type UserLike } from '../models/user'

// Parámetros OWASP para argon2id (19 MiB, 2 pasadas, 1 hilo).
// 2 es Algorithm.Argon2id; el enum del paquete no se puede importar como valor
// con verbatimModuleSyntax, así que usamos su valor numérico.
const ARGON2_OPTIONS = {
  algorithm: 2,
  memoryCost: 19_456,
  timeCost: 2,
  parallelism: 1,
} as const

// Hash válido de una contraseña que nadie usa. Sirve para que un email
// inexistente tarde lo mismo que uno existente al hacer login.
export const DUMMY_PASSWORD_HASH =
  '$argon2id$v=19$m=19456,t=2,p=1$IKzk5rHKA1YGwXVxlCg79Q$J/uSCvJrtejy0Gr+gXVrgoaFlJatuaJoP6FUNWifn20'

export async function hashPassword(password: string): Promise<string> {
  return hash(password, ARGON2_OPTIONS)
}

export async function verifyPassword(
  passwordHash: string,
  password: string,
): Promise<boolean> {
  return verify(passwordHash, password)
}

/** El token real nunca se guarda: solo su SHA-256. */
export function hashSessionToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

export interface CreatedSession {
  token: string
  expiresAt: Date
}

export async function createSession(
  userId: Types.ObjectId,
): Promise<CreatedSession> {
  const token = randomBytes(32).toString('base64url')
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS)

  await Session.create({
    tokenHash: hashSessionToken(token),
    userId,
    expiresAt,
  })

  return { token, expiresAt }
}

export async function deleteSessionByToken(token: string): Promise<void> {
  await Session.deleteOne({ tokenHash: hashSessionToken(token) })
}

/** Revoca todas las sesiones de una cuenta (logout global). */
export async function deleteSessionsForUser(
  userId: Types.ObjectId | string,
): Promise<void> {
  await Session.deleteMany({ userId })
}

/** Devuelve el usuario dueño de una sesión válida, o null. */
export async function findUserBySessionToken(
  token: string,
): Promise<UserLike | null> {
  const session = await Session.findOne({
    tokenHash: hashSessionToken(token),
    expiresAt: { $gt: new Date() },
  })

  if (!session) return null

  const user = await User.findById(session.userId)

  if (!user) {
    // La cuenta se borró pero la sesión quedó: limpiamos la sesión huérfana.
    await Session.deleteOne({ _id: session._id })
    return null
  }

  return user
}
