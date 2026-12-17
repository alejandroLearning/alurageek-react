import { connectToDatabase, disconnectFromDatabase } from '../db/mongo'
import {
  dropLegacyUserIndexes,
  findLegacyUserIndexes,
} from '../services/legacyIndexes'

/**
 * Borra los índices obsoletos de proveedores OAuth retirados (`githubId_1` y
 * `facebookId_1`) de la colección `users`.
 *
 * Uso contra la base configurada en `server/.env` (o `MONGODB_URI`):
 *   npm --prefix server run db:drop-legacy-indexes
 *   npm --prefix server run db:drop-legacy-indexes -- --dry-run
 */
const dryRun = process.argv.includes('--dry-run')

async function main(): Promise<void> {
  await connectToDatabase()

  if (dryRun) {
    const found = await findLegacyUserIndexes()

    if (found.length === 0) {
      console.log('[legacy-indexes] No hay índices obsoletos que borrar.')
      return
    }

    console.log(
      `[legacy-indexes] (simulación) se borrarían: ${found.join(', ')}`,
    )
    return
  }

  const { found, dropped } = await dropLegacyUserIndexes()

  if (found.length === 0) {
    console.log('[legacy-indexes] No hay índices obsoletos que borrar.')
    return
  }

  console.log(`[legacy-indexes] borrados: ${dropped.join(', ')}`)
}

main()
  .catch((error: unknown) => {
    console.error(
      '[legacy-indexes] error:',
      error instanceof Error ? error.message : error,
    )
    process.exitCode = 1
  })
  .finally(() => disconnectFromDatabase())
