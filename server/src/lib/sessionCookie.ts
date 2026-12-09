import type { CookieOptions, Request, Response } from 'express'
import { isProduction } from '../config/env'
import { SESSION_COOKIE_NAME, SESSION_TTL_MS } from '../config/session'

/** Opciones comunes para la cookie de sesión y la de OAuth. */
function secureCookieOptions(path: string, maxAge: number): CookieOptions {
  return {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path,
    maxAge,
  }
}

export function sessionCookieOptions(): CookieOptions {
  return secureCookieOptions('/', SESSION_TTL_MS)
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE_NAME, {
    httpOnly: true,
    secure: isProduction,
    sameSite: 'lax',
    path: '/',
  })
}

/** Token de sesión de la cookie, si existe. */
export function getSessionToken(req: Request): string | undefined {
  const token: unknown = req.cookies?.[SESSION_COOKIE_NAME]
  return typeof token === 'string' && token.length > 0 ? token : undefined
}
