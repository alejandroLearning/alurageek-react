import { mkdir } from 'node:fs/promises'
import { createConnection } from 'node:net'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { MongoMemoryServer } from 'mongodb-memory-server'

/**
 * MongoDB local para desarrollo, sin instalar ni configurar nada.
 * Usa el binario que `mongodb-memory-server` ya cachea para los tests y
 * conserva los datos en `server/.data/mongo` entre reinicios.
 */
const serverRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../..',
)
const dataDir = path.join(serverRoot, '.data', 'mongo')
const port = Number(process.env.DEV_MONGO_PORT ?? 27017)
const uri = `mongodb://127.0.0.1:${port}/alurageek`

function isPortOpen(targetPort: number): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = createConnection({ host: '127.0.0.1', port: targetPort })

    socket.once('connect', () => {
      socket.destroy()
      resolve(true)
    })
    socket.once('error', () => resolve(false))
  })
}

/** Espera a que el puerto se libere para poder arrancar nuestro MongoDB. */
async function waitUntilPortIsFree(): Promise<void> {
  while (await isPortOpen(port)) {
    await new Promise((resolve) => setTimeout(resolve, 2000))
  }
}

async function startLocalMongo(): Promise<void> {
  await mkdir(dataDir, { recursive: true })

  const mongod = await MongoMemoryServer.create({
    binary: {
      // Reutiliza el binario que ya descargaron los tests.
      downloadDir: path.join(serverRoot, '.cache', 'mongodb-binaries'),
    },
    instance: {
      port,
      dbPath: dataDir,
      storageEngine: 'wiredTiger',
    },
  })

  console.log(`[dev-db] MongoDB local en ${uri}`)
  console.log(`[dev-db] datos persistentes en ${dataDir}`)

  const stop = async (): Promise<void> => {
    // No borrar `.data/mongo`: los productos y usuarios deben sobrevivir.
    await mongod.stop({ doCleanup: false })
    process.exit(0)
  }

  process.on('SIGINT', () => void stop())
  process.on('SIGTERM', () => void stop())
}

async function main(): Promise<void> {
  if (await isPortOpen(port)) {
    console.log(
      `[dev-db] ya hay un MongoDB escuchando en ${uri}; lo usaré y esperaré si se cierra`,
    )
    await waitUntilPortIsFree()
    console.log('[dev-db] el MongoDB externo se cerró; arrancando uno local')
  }

  await startLocalMongo()
}

main().catch((error: unknown) => {
  console.error(
    '[dev-db] error:',
    error instanceof Error ? error.message : error,
  )
  process.exitCode = 1
})
