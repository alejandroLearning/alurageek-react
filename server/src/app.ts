import cors from 'cors'
import express, { type ErrorRequestHandler } from 'express'
import helmet from 'helmet'
import { env, isProduction } from './config/env'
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

  // Render comprueba la raíz; el frontend usa /api a través del proxy de Vercel.
  app.use('/health', healthRouter)
  app.use('/api/health', healthRouter)
  app.use('/api/products', productsRouter)

  app.use((_req, res) => {
    res.status(404).json({ error: 'not_found' })
  })

  const handleError: ErrorRequestHandler = (error, _req, res, _next) => {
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
