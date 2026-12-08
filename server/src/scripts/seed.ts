import { env, isProduction } from '../config/env'
import { connectToDatabase, disconnectFromDatabase } from '../db/mongo'
import { Product } from '../models/product'
import { loadSeedProducts } from './seedData'

const allowProduction = process.argv.includes('--force')

async function main(): Promise<void> {
  if (isProduction && !allowProduction) {
    throw new Error(
      'NODE_ENV=production: usa "npm run seed -- --force" si de verdad quieres borrar y recargar los productos.',
    )
  }

  const products = await loadSeedProducts()

  await connectToDatabase(env.MONGODB_URI)
  await Product.deleteMany({})
  const inserted = await Product.insertMany(products)

  console.log(`[seed] ${inserted.length} productos insertados desde db.json`)
  await disconnectFromDatabase()
}

main().catch(async (error: unknown) => {
  console.error(
    '[seed] error:',
    error instanceof Error ? error.message : error,
  )
  await disconnectFromDatabase().catch(() => undefined)
  process.exitCode = 1
})
