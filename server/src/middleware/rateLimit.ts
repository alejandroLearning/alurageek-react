import type { RequestHandler } from 'express'
import { rateLimit } from 'express-rate-limit'

export interface RateLimitConfig {
  /** Ventana en milisegundos. */
  windowMs: number
  /** Peticiones permitidas por ventana y cliente. */
  limit: number
  /** Si es true, solo cuentan las respuestas con error. */
  skipSuccessfulRequests?: boolean
}

/**
 * Envuelve express-rate-limit para que todas las rutas devuelvan el mismo
 * error JSON. Sin `legacyHeaders`: usamos solo los `RateLimit-*` estándar.
 */
export function createRateLimiter(config: RateLimitConfig): RequestHandler {
  return rateLimit({
    windowMs: config.windowMs,
    limit: config.limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    skipSuccessfulRequests: config.skipSuccessfulRequests ?? false,
    handler: (_req, res) => {
      res.status(429).json({ error: 'rate_limited' })
    },
  })
}
