import { createApp } from './app'
import { env, isProduction } from './config/env'
import { connectToDatabase, disconnectFromDatabase } from './db/mongo'

/** En local el MongoDB puede tardar en arrancar; en producción, un solo intento. */
const CONNECT_ATTEMPTS = isProduction ? 1 : 3

async function connectWithRetry(): Promise<void> {
  for (let attempt = 1; attempt <= CONNECT_ATTEMPTS; attempt += 1) {
    try {
      await connectToDatabase()
      console.log('[api] MongoDB conectado')
      return
    } catch (error) {
      if (attempt === CONNECT_ATTEMPTS) throw error

      const message = error instanceof Error ? error.message : error
      console.warn(
        `[api] MongoDB no disponible (intento ${attempt}/${CONNECT_ATTEMPTS}): ${message}`,
      )
      await new Promise((resolve) => setTimeout(resolve, 2000))
    }
  }
}

async function main(): Promise<void> {
  const app = createApp()

  // Escuchamos primero para que el healthcheck responda aunque Mongo tarde.
  const server = app.listen(env.PORT, () => {
    console.log(`[api] escuchando en http://localhost:${env.PORT}`)
  })

  const shutdown = (signal: string): void => {
    console.log(`[api] ${signal} recibido, cerrando`)
    server.close(() => {
      void disconnectFromDatabase().finally(() => process.exit(0))
    })
  }

  process.on('SIGINT', () => shutdown('SIGINT'))
  process.on('SIGTERM', () => shutdown('SIGTERM'))

  try {
    await connectWithRetry()
  } catch (error) {
    console.error(
      '[api] no se pudo conectar a MongoDB:',
      error instanceof Error ? error.message : error,
    )

    if (isProduction) {
      server.close()
      process.exitCode = 1
    }
  }
}

void main()
