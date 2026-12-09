import { Router, type CookieOptions, type Request, type Response } from 'express'
import {
  loginInputSchema,
  registerInputSchema,
} from '../../../shared/auth'
import { isProduction } from '../config/env'
import { SESSION_COOKIE_NAME, SESSION_TTL_MS } from '../config/session'
import { User, toAuthUserDto } from '../models/user'
import {
  DUMMY_PASSWORD_HASH,
  createSession,
  deleteSessionByToken,
  deleteSessionsForUser,
  findUserBySessionToken,
  hashPassword,
  verifyPassword,
} from '../services/auth'
import {
  getLockRemainingMs,
  registerFailedLogin,
  resetLoginAttempts,
} from '../services/loginAttempts'
import { sendInvalidBody } from './helpers'

export const authRouter = Router()

/** Respuesta idéntica para email nuevo y email ya registrado. */
const REGISTER_ACCEPTED = { status: 'accepted' } as const

function cookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_TTL_MS,
  }
}

function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/',
  })
}

function getSessionToken(req: Request): string | undefined {
  const token: unknown = req.cookies?.[SESSION_COOKIE_NAME]
  return typeof token === 'string' && token.length > 0 ? token : undefined
}

/**
 * IP para el bloqueo progresivo. Con el proxy de Vercel/Render `req.ip` ya
 * viene resuelta gracias a `trust proxy`; si no existe, usamos un marcador
 * común para que el bloqueo siga funcionando.
 */
function clientIp(req: Request): string {
  return req.ip ?? 'unknown'
}

/** Evita fijación de sesión: al autenticarse se descarta la sesión previa. */
async function revokeCurrentSession(req: Request): Promise<void> {
  const token = getSessionToken(req)
  if (token) await deleteSessionByToken(token)
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === 11000
  )
}

/** Crea el usuario y traduce la carrera del índice único a null. */
async function createUser(email: string, passwordHash: string) {
  try {
    return await User.create({ email, passwordHash })
  } catch (error) {
    if (isDuplicateKeyError(error)) return null
    throw error
  }
}

function sendTooManyAttempts(res: Response, retryAfterMs: number): void {
  const retryAfterSeconds = Math.max(1, Math.ceil(retryAfterMs / 1000))
  res.setHeader('Retry-After', String(retryAfterSeconds))
  res.status(429).json({ error: 'too_many_attempts', retryAfterSeconds })
}

// Las respuestas de auth no deben quedar en cachés intermedias.
authRouter.use((_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store')
  next()
})

authRouter.post('/register', async (req, res) => {
  const parsed = registerInputSchema.safeParse(req.body)

  if (!parsed.success) {
    sendInvalidBody(res, parsed.error)
    return
  }

  const { email, password } = parsed.data

  // Se hashea siempre, incluso si el email ya existe, para que el tiempo de
  // respuesta no delate qué emails están registrados.
  const passwordHash = await hashPassword(password)

  if (await User.exists({ email })) {
    res.status(202).json(REGISTER_ACCEPTED)
    return
  }

  const user = await createUser(email, passwordHash)

  if (!user) {
    // Otro registro simultáneo ganó la carrera: misma respuesta genérica.
    res.status(202).json(REGISTER_ACCEPTED)
    return
  }

  await revokeCurrentSession(req)
  const { token } = await createSession(user._id)
  res.cookie(SESSION_COOKIE_NAME, token, cookieOptions())

  res.status(202).json(REGISTER_ACCEPTED)
})

authRouter.post('/login', async (req, res) => {
  const parsed = loginInputSchema.safeParse(req.body)

  if (!parsed.success) {
    sendInvalidBody(res, parsed.error)
    return
  }

  const { email, password } = parsed.data
  const ip = clientIp(req)

  const lockRemainingMs = await getLockRemainingMs(email, ip)

  if (lockRemainingMs > 0) {
    sendTooManyAttempts(res, lockRemainingMs)
    return
  }

  const user = await User.findOne({ email }).select('+passwordHash')

  // Verificamos siempre, exista o no el email, para no filtrar por tiempo.
  const passwordHash = user?.passwordHash ?? DUMMY_PASSWORD_HASH
  const passwordIsValid = await verifyPassword(passwordHash, password)

  if (!user || !passwordIsValid) {
    const newLockMs = await registerFailedLogin(email, ip)

    if (newLockMs > 0) {
      sendTooManyAttempts(res, newLockMs)
      return
    }

    res.status(401).json({ error: 'invalid_credentials' })
    return
  }

  await resetLoginAttempts(email, ip)
  await revokeCurrentSession(req)

  const { token } = await createSession(user._id)
  res.cookie(SESSION_COOKIE_NAME, token, cookieOptions())

  res.json({ user: toAuthUserDto(user) })
})

authRouter.post('/logout', async (req, res) => {
  const token = getSessionToken(req)

  if (token) await deleteSessionByToken(token)

  clearSessionCookie(res)
  res.status(204).end()
})

authRouter.post('/logout-all', async (req, res) => {
  const token = getSessionToken(req)
  const user = token ? await findUserBySessionToken(token) : null

  if (!user) {
    clearSessionCookie(res)
    res.status(401).json({ error: 'unauthorized' })
    return
  }

  await deleteSessionsForUser(user._id.toString())
  clearSessionCookie(res)
  res.status(204).end()
})

authRouter.get('/me', async (req, res) => {
  const token = getSessionToken(req)

  if (!token) {
    res.status(401).json({ error: 'unauthorized' })
    return
  }

  const user = await findUserBySessionToken(token)

  if (!user) {
    clearSessionCookie(res)
    res.status(401).json({ error: 'unauthorized' })
    return
  }

  res.json({ user: toAuthUserDto(user) })
})
