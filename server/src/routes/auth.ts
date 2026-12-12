import { Router, type Request, type Response } from 'express'
import {
  loginInputSchema,
  registerInputSchema,
  verifyEmailInputSchema,
} from '../../../shared/auth'
import { env } from '../config/env'
import { SESSION_COOKIE_NAME } from '../config/session'
import {
  clearSessionCookie,
  getSessionToken,
  sessionCookieOptions,
} from '../lib/sessionCookie'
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
  consumeVerificationToken,
  issueVerificationToken,
  loadVerificationState,
  resendCooldownRemainingMs,
} from '../services/emailVerification'
import {
  getLockRemainingMs,
  registerFailedLogin,
  resetLoginAttempts,
} from '../services/loginAttempts'
import {
  verificationUrl,
  type Mailer,
} from '../services/mailer'
import { sendInvalidBody } from './helpers'

/** Respuesta idéntica para email nuevo y email ya registrado. */
const REGISTER_ACCEPTED = { status: 'accepted' } as const

interface EmailOwner {
  _id: { toString(): string }
  email: string
}

/**
 * Evita fijación de sesión: al autenticarse se descarta la sesión previa.
 */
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

export function createAuthRouter(mailer: Mailer): Router {
  const authRouter = Router()

  /**
   * Emite un token nuevo y lo envía por correo.
   *
   * El token anterior queda invalidado. El registro ignora los fallos de
   * entrega para no revelar si el email existía ni romper el alta.
   */
  async function sendVerification(user: EmailOwner): Promise<void> {
    const token = await issueVerificationToken(user._id.toString())
    await mailer.sendVerificationEmail({
      to: user.email,
      url: verificationUrl(env.CORS_ORIGIN[0], token),
    })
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

    if (mailer.configured) {
      try {
        await sendVerification(user)
      } catch (error) {
        console.error(
          '[mail] no se pudo enviar la verificación:',
          (error as Error).message,
        )
      }
    }

    await revokeCurrentSession(req)
    const { token } = await createSession(user._id)
    res.cookie(SESSION_COOKIE_NAME, token, sessionCookieOptions())

    res.status(202).json(REGISTER_ACCEPTED)
  })

  authRouter.post('/login', async (req, res) => {
    const parsed = loginInputSchema.safeParse(req.body)

    if (!parsed.success) {
      sendInvalidBody(res, parsed.error)
      return
    }

    const { email, password } = parsed.data

    const lockRemainingMs = await getLockRemainingMs(email)

    if (lockRemainingMs > 0) {
      sendTooManyAttempts(res, lockRemainingMs)
      return
    }

    const user = await User.findOne({ email }).select('+passwordHash')

    // Verificamos siempre, exista o no el email, para no filtrar por tiempo.
    const passwordHash = user?.passwordHash ?? DUMMY_PASSWORD_HASH
    const passwordIsValid = await verifyPassword(passwordHash, password)

    if (!user || !passwordIsValid) {
      const newLockMs = await registerFailedLogin(email)

      if (newLockMs > 0) {
        sendTooManyAttempts(res, newLockMs)
        return
      }

      res.status(401).json({ error: 'invalid_credentials' })
      return
    }

    await resetLoginAttempts(email)
    await revokeCurrentSession(req)

    const { token } = await createSession(user._id)
    res.cookie(SESSION_COOKIE_NAME, token, sessionCookieOptions())

    res.json({ user: toAuthUserDto(user) })
  })

  authRouter.post('/verify-email', async (req, res) => {
    const parsed = verifyEmailInputSchema.safeParse(req.body)

    if (!parsed.success) {
      sendInvalidBody(res, parsed.error)
      return
    }

    const user = await consumeVerificationToken(parsed.data.token)

    if (!user) {
      res.status(400).json({ error: 'invalid_token' })
      return
    }

    res.json({ user: toAuthUserDto(user) })
  })

  authRouter.post('/resend-verification', async (req, res) => {
    const sessionToken = getSessionToken(req)
    const sessionUser = sessionToken
      ? await findUserBySessionToken(sessionToken)
      : null

    if (!sessionUser) {
      res.status(401).json({ error: 'unauthorized' })
      return
    }

    const user = await loadVerificationState(sessionUser._id.toString())

    if (!user) {
      res.status(401).json({ error: 'unauthorized' })
      return
    }

    if (user.emailVerifiedAt) {
      res.status(409).json({ error: 'already_verified' })
      return
    }

    const cooldownMs = resendCooldownRemainingMs(user.emailVerificationSentAt)

    if (cooldownMs > 0) {
      const retryAfterSeconds = Math.max(1, Math.ceil(cooldownMs / 1000))
      res.setHeader('Retry-After', String(retryAfterSeconds))
      res.status(429).json({ error: 'email_cooldown', retryAfterSeconds })
      return
    }

    if (!mailer.configured) {
      res.status(503).json({ error: 'email_not_configured' })
      return
    }

    try {
      await sendVerification(user)
    } catch (error) {
      console.error(
        '[mail] no se pudo reenviar la verificación:',
        (error as Error).message,
      )
      res.status(502).json({ error: 'email_delivery_failed' })
      return
    }

    res.status(202).json({ status: 'sent' })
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

  return authRouter
}
