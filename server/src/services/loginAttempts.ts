import { createHash } from 'node:crypto'
import { LoginAttempt } from '../models/loginAttempt'

/** Los intentos se recuerdan 24 h desde el último fallo. */
export const ATTEMPT_WINDOW_MS = 24 * 60 * 60 * 1000

/**
 * Bloqueo progresivo: a partir de N fallos acumulados en la ventana, la
 * pareja (email, IP) queda bloqueada X tiempo. Los umbrales se evalúan de
 * mayor a menor.
 */
const LOCK_STEPS = [
  { failures: 15, lockMs: 30 * 60 * 1000 },
  { failures: 10, lockMs: 5 * 60 * 1000 },
  { failures: 5, lockMs: 60 * 1000 },
] as const

/** Nunca guardamos el email ni la IP en claro como clave. */
export function loginAttemptKey(email: string, ip: string): string {
  return createHash('sha256').update(`${email}|${ip}`).digest('hex')
}

/** Milisegundos que quedan de bloqueo; 0 si no está bloqueado. */
export async function getLockRemainingMs(
  email: string,
  ip: string,
): Promise<number> {
  const attempt = await LoginAttempt.findOne({
    key: loginAttemptKey(email, ip),
  }).lean()

  if (!attempt?.lockedUntil) return 0

  return Math.max(0, attempt.lockedUntil.getTime() - Date.now())
}

/**
 * Suma un fallo y devuelve los milisegundos de bloqueo si se alcanzó un
 * umbral (0 si el intento es el primero, el segundo, ...). La clave es la
 * pareja email+IP, así que nadie puede bloquear la cuenta de otra persona
 * desde otra IP.
 */
export async function registerFailedLogin(
  email: string,
  ip: string,
): Promise<number> {
  const now = new Date()
  const expiresAt = new Date(now.getTime() + ATTEMPT_WINDOW_MS)

  const attempt = await LoginAttempt.findOneAndUpdate(
    { key: loginAttemptKey(email, ip) },
    {
      $inc: { failures: 1 },
      $set: { expiresAt },
    },
    { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true },
  )

  const step = LOCK_STEPS.find(({ failures }) => attempt.failures >= failures)

  if (!step) return 0

  const lockedUntil = new Date(now.getTime() + step.lockMs)
  attempt.lockedUntil = lockedUntil
  await attempt.save()

  return lockedUntil.getTime() - now.getTime()
}

/** Un login correcto limpia el contador de esa pareja. */
export async function resetLoginAttempts(
  email: string,
  ip: string,
): Promise<void> {
  await LoginAttempt.deleteOne({ key: loginAttemptKey(email, ip) })
}
