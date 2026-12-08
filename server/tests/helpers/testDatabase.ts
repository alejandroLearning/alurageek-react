import { MongoMemoryServer } from 'mongodb-memory-server'
import mongoose from 'mongoose'

export interface TestDatabase {
  uri: string
  stop: () => Promise<void>
}

/** Arranca un MongoDB efímero y conecta Mongoose. */
export async function startTestDatabase(): Promise<TestDatabase> {
  const mongod = await MongoMemoryServer.create()
  const uri = mongod.getUri()
  await mongoose.connect(uri)

  return {
    uri,
    stop: async () => {
      await mongoose.connection.dropDatabase()
      await mongoose.disconnect()
      await mongod.stop()
    },
  }
}
