import cookieParser from 'cookie-parser'
import cors from 'cors'
import express, { type ErrorRequestHandler } from 'express'
import helmet from 'helmet'
import mongoose from 'mongoose'
import { env, isProduction } from './config/env'
import { buildOAuthConfig, type OAuthConfig } from './config/oauth'
import { createOriginCheck } from './middleware/originCheck'
import { createRateLimiter } from './middleware/rateLimit'
import { requireRole } from './middleware/requireRole'
import { adminProductsRouter } from './routes/adminProducts'
import { adminUsersRouter } from './routes/adminUsers'
import { createAuthRouter } from './routes/auth'
import { cartRouter } from './routes/cart'
import { healthRouter } from './routes/health'
import { createOAuthRouter } from './routes/oauth'
import { createOrdersRouter } from './routes/orders'
import { productsRouter } from './routes/products'
import { createMailer, type Mailer } from './services/mailer'
import { createStripeGateway, type PaymentGateway } from './services/payments'

// Los tests no deben chocar con los límites; el middleware se prueba aparte.
const limitScale = env.NODE_ENV === 'test' ? 1000 : 1

export interface CreateAppOptions {
  /** Permite probar OAuth con proveedores falsos sin tocar process.env. */
  oauth?: OAuthConfig
  /** Permite probar pedidos con una pasarela falsa; `null` simula no configurada. */
  payments?: PaymentGateway | null
  /** Permite probar la verificación de email con un buzón falso. */
  mailer?: Mailer
}

export function createApp(options: CreateAppOptions = {}): express.Express {
  const app = express()
  const oauth = options.oauth ?? buildOAuthConfig(env)
  const payments =
    options.payments === undefined
      ? createStripeGateway(env.STRIPE_SECRET_KEY)
      : options.payments
  const mailer = options.mailer ?? createMailer(env)

  app.disable('x-powered-by')
  app.set('trust proxy', 1)

  // Limitadores propios de esta app: memoria aislada por instancia.
  const generalLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    limit: 1000 * limitScale,
  })
  const registerLimiter = createRateLimiter({
    windowMs: 60 * 60 * 1000,
    limit: 30 * limitScale,
  })
  const loginLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    limit: 20 * limitScale,
    skipSuccessfulRequests: true,
  })
  const oauthLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    limit: 60 * limitScale,
  })
  const emailLimiter = createRateLimiter({
    windowMs: 60 * 60 * 1000,
    limit: 60 * limitScale,
  })

  // La API solo devuelve JSON y redirecciones OAuth: no necesita scripts,
  // estilos ni recursos embebidos. La CSP del frontend vive en vercel.json.
  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: false,
        directives: {
          defaultSrc: ["'none'"],
          baseUri: ["'none'"],
          frameAncestors: ["'none'"],
          formAction: ["'none'"],
        },
      },
      referrerPolicy: { policy: 'no-referrer' },
    }),
  )
  app.use(
    cors({
      origin: env.CORS_ORIGIN,
      credentials: true,
    }),
  )
  app.use(express.json({ limit: '100kb' }))
  app.use(cookieParser())

  // CSRF: solo se aceptan peticiones que cambian estado desde el frontend.
  app.use(createOriginCheck(env.CORS_ORIGIN))

  app.use('/api', generalLimiter)
  app.use('/api/auth/register', registerLimiter)
  app.use('/api/auth/login', loginLimiter)
  app.use('/api/auth/oauth', oauthLimiter)
  app.use('/api/auth/verify-email', emailLimiter)
  app.use('/api/auth/resend-verification', emailLimiter)

  // Render comprueba la raíz; el frontend usa /api a través del proxy de Vercel.
  app.use('/health', healthRouter)
  app.use('/api/health', healthRouter)
  app.use('/api/auth/oauth', createOAuthRouter(oauth, env.CORS_ORIGIN))
  app.use('/api/auth', createAuthRouter(mailer))
  // Carrito privado: cualquier cuenta con sesión (rol `user` o superior).
  app.use('/api/cart', requireRole('user'), cartRouter)
  // Pedidos y checkout de Stripe (modo test), también solo con sesión.
  app.use('/api/orders', requireRole('user'), createOrdersRouter(payments))
  // Lectura pública del catálogo; escritura solo para administradores.
  app.use('/api/products', productsRouter)
  app.use('/api/admin/products', requireRole('admin'), adminProductsRouter)
  app.use('/api/admin/users', requireRole('admin'), adminUsersRouter)

  app.use((_req, res) => {
    res.status(404).json({ error: 'not_found' })
  })

  const handleError: ErrorRequestHandler = (error, _req, res, _next) => {
    // JSON mal formado: body-parser lanza un SyntaxError con este tipo.
    if (
      error instanceof SyntaxError &&
      (error as { type?: string }).type === 'entity.parse.failed'
    ) {
      res.status(400).json({ error: 'invalid_json' })
      return
    }

    if (error instanceof mongoose.Error.ValidationError) {
      res.status(400).json({
        error: 'invalid_body',
        details: Object.entries(error.errors).map(([field, issue]) => ({
          field,
          message: issue.message,
        })),
      })
      return
    }

    if (error instanceof mongoose.Error.CastError) {
      res.status(400).json({ error: 'invalid_id' })
      return
    }

    if (isProduction) {
      console.error('[api] error no controlado:', (error as Error).message)
    } else {
      console.error('[api] error no controlado:', error)
    }

    res.status(500).json({ error: 'internal_error' })
  }

  app.use(handleError)

  return app
}
