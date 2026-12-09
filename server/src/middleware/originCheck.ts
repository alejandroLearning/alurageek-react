import type { RequestHandler } from 'express'

const UNSAFE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])

/**
 * Defensa CSRF sin token: los navegadores mandan `Origin` en toda petición
 * que cambia estado, así que rechazamos los orígenes que no estén permitidos.
 *
 * - Si no hay `Origin` ni `Referer` (curl, scripts, healthchecks) se deja
 *   pasar: esos clientes no llevan cookies ambientales, que es el vector CSRF.
 * - Si el origen no se puede parsear o no está en la lista, se rechaza.
 *
 * Como el frontend vive en el mismo dominio que `/api` (proxy de Vercel), el
 * origen permitido es el del propio frontend.
 */
export function createOriginCheck(allowedOrigins: string[]): RequestHandler {
  const allowed = new Set(allowedOrigins)

  return (req, res, next) => {
    if (!UNSAFE_METHODS.has(req.method)) {
      next()
      return
    }

    const source = req.get('origin') ?? req.get('referer')

    if (!source) {
      next()
      return
    }

    let origin: string

    try {
      origin = new URL(source).origin
    } catch {
      res.status(403).json({ error: 'invalid_origin' })
      return
    }

    if (!allowed.has(origin)) {
      res.status(403).json({ error: 'invalid_origin' })
      return
    }

    next()
  }
}
