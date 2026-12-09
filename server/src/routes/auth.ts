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
  findUserBySessionToken,
  hashPassword,
  verifyPassword,
} from '../services/auth'
import { sendInvalidBody } from './helpers'

export const authRouter = Router()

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

  if (await User.exists({ email })) {
    res.status(409).json({ error: 'email_taken' })
    return
  }

  const passwordHash = await hashPassword(password)
  const user = await createUser(email, passwordHash)

  if (!user) {
    // Dos registros simultáneos con el mismo email: el índice único decide.
    res.status(409).json({ error: 'email_taken' })
    return
  }

  const { token } = await createSession(user._id)
  res.cookie(SESSION_COOKIE_NAME, token, cookieOptions())

  res.status(201).json({ user: toAuthUserDto(user) })
})

authRouter.post('/login', async (req, res) => {
  const parsed = loginInputSchema.safeParse(req.body)

  if (!parsed.success) {
    sendInvalidBody(res, parsed.error)
    return
  }

  const { email, password } = parsed.data
  const user = await User.findOne({ email }).select('+passwordHash')

  // Verificamos siempre, exista o no el email, para no filtrar por tiempo.
  const passwordHash = user?.passwordHash ?? DUMMY_PASSWORD_HASH
  const passwordIsValid = await verifyPassword(passwordHash, password)

  if (!user || !passwordIsValid) {
    res.status(401).json({ error: 'invalid_credentials' })
    return
  }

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
