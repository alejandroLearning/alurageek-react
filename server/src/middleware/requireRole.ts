import type { RequestHandler, Response } from 'express'
import type { UserRole } from '../../../shared/auth'
import { clearSessionCookie, getSessionToken } from '../lib/sessionCookie'
import type { UserLike } from '../models/user'
import { findUserBySessionToken } from '../services/auth'

/**
 * Jerarquía acumulativa: un `admin` puede todo lo de un `user`, y un
 * `superadmin` todo lo de un `admin`.
 */
const roleRank: Record<UserRole, number> = {
  user: 0,
  admin: 1,
  superadmin: 2,
}

/** Usuario que dejó `requireRole` en `res.locals`. */
export function sessionUser(res: Response): UserLike {
  const user = res.locals.user as UserLike | undefined

  if (!user) {
    throw new Error('requireRole no se ejecutó antes de este handler')
  }

  return user
}

/**
 * Exige una sesión válida con al menos el rol indicado.
 *
 * - Sin sesión o sesión caducada: 401 `unauthorized`.
 * - Sesión válida pero sin rango suficiente: 403 `forbidden`.
 *
 * El rol se lee de la base en cada petición, así que un cambio de rol se
 * aplica al instante sin invalidar las sesiones abiertas.
 */
export function requireRole(minimum: UserRole): RequestHandler {
  const minimumRank = roleRank[minimum]

  return async (req, res, next) => {
    try {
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

      if (roleRank[user.role] < minimumRank) {
        res.status(403).json({ error: 'forbidden' })
        return
      }

      res.locals.user = user
      next()
    } catch (error) {
      next(error)
    }
  }
}
