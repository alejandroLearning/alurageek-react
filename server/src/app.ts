import cookieParser from 'cookie-parser'
import cors from 'cors'
import express, { type ErrorRequestHandler } from 'express'
import helmet from 'helmet'
import mongoose from 'mongoose'
import { env, isProduction } from './config/env'
import { authRouter } from './routes/auth'
import { healthRouter } from './routes/health'
import { productsRouter } from './routes/products'

export function createApp(): express.Express {
  const app = express()

  app.disable('x-powered-by')
  app.set('trust proxy', 1)

  app.use(helmet())
  app.use(
    cors({
      origin: env.CORS_ORIGIN,
      credentials: true,
    }),
  )
  app.use(express.json({ limit: '100kb' }))
  app.use(cookieParser())

  // Render comprueba la raíz; el frontend usa /api a través del proxy de Vercel.
  app.use('/health', healthRouter)
  app.use('/api/health', healthRouter)
  app.use('/api/auth', authRouter)
  app.use('/api/products', productsRouter)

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
