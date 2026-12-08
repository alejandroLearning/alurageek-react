import mongoose from 'mongoose'
import { env } from '../config/env'

export type MongoState =
  | 'disconnected'
  | 'connected'
  | 'connecting'
  | 'disconnecting'

const stateByCode: Record<number, MongoState> = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
}

/** Traduce el `readyState` de Mongoose a un texto legible. */
export function getMongoState(): MongoState {
  return stateByCode[mongoose.connection.readyState] ?? 'disconnected'
}

export async function connectToDatabase(uri = env.MONGODB_URI): Promise<void> {
  mongoose.set('strictQuery', true)
  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10_000,
  })
}

export async function disconnectFromDatabase(): Promise<void> {
  await mongoose.disconnect()
}
