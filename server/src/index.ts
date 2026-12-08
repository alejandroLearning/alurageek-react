import { createApp } from './app'
import { env, isProduction } from './config/env'
import { connectToDatabase, disconnectFromDatabase } from './db/mongo'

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
    await connectToDatabase()
    console.log('[api] MongoDB conectado')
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
