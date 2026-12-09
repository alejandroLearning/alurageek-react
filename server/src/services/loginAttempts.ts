import { createHash } from 'node:crypto'
import { LoginAttempt } from '../models/loginAttempt'

/** Los intentos se recuerdan 24 h desde el último fallo. */
export const ATTEMPT_WINDOW_MS = 24 * 60 * 60 * 1000

/**
 * Bloqueo progresivo por cuenta: a partir de N fallos acumulados en la
 * ventana, el email queda bloqueado X tiempo. Los umbrales se evalúan de
 * mayor a menor.
 *
 * La clave es solo el email porque el proxy de Vercel no expone una IP de
 * cliente estable: si la clave incluyera la IP, un atacante podría repartir
 * los intentos entre varias IPs (o Vercel lo haría por él). El coste es que
 * alguien puede bloquear temporalmente una cuenta conocida; por eso los
 * bloqueos son cortos y se liberan solos.
 */
const LOCK_STEPS = [
  { failures: 15, lockMs: 30 * 60 * 1000 },
  { failures: 10, lockMs: 5 * 60 * 1000 },
  { failures: 5, lockMs: 60 * 1000 },
] as const

/** Nunca guardamos el email en claro como clave. */
export function loginAttemptKey(email: string): string {
  return createHash('sha256').update(email).digest('hex')
}

/** Milisegundos que quedan de bloqueo; 0 si no está bloqueado. */
export async function getLockRemainingMs(email: string): Promise<number> {
  const attempt = await LoginAttempt.findOne({
    key: loginAttemptKey(email),
  }).lean()

  if (!attempt?.lockedUntil) return 0

  return Math.max(0, attempt.lockedUntil.getTime() - Date.now())
}

/**
 * Suma un fallo y devuelve los milisegundos de bloqueo si se alcanzó un
 * umbral (0 si el intento es el primero, el segundo, ...).
 */
export async function registerFailedLogin(email: string): Promise<number> {
  const now = new Date()
  const expiresAt = new Date(now.getTime() + ATTEMPT_WINDOW_MS)

  const attempt = await LoginAttempt.findOneAndUpdate(
    { key: loginAttemptKey(email) },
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

/** Un login correcto limpia el contador de esa cuenta. */
export async function resetLoginAttempts(email: string): Promise<void> {
  await LoginAttempt.deleteOne({ key: loginAttemptKey(email) })
}
