import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { User } from '../src/models/user'
import {
  dropLegacyUserIndexes,
  findLegacyUserIndexes,
} from '../src/services/legacyIndexes'
import { startTestDatabase, type TestDatabase } from './helpers/testDatabase'

let db: TestDatabase

beforeAll(async () => {
  db = await startTestDatabase()
})

afterAll(async () => {
  await db.stop()
})

beforeEach(async () => {
  await User.collection.drop().catch(() => undefined)
})

async function createLegacyIndexes(): Promise<void> {
  await User.createCollection()
  await User.collection.createIndex(
    { githubId: 1 },
    { unique: true, sparse: true },
  )
  await User.collection.createIndex(
    { facebookId: 1 },
    { unique: true, sparse: true },
  )
}

async function indexNames(): Promise<string[]> {
  const indexes = await User.collection.indexes()
  return indexes
    .map((index) => index.name)
    .filter((name): name is string => typeof name === 'string')
}

describe('limpieza de índices OAuth heredados', () => {
  it('detecta y borra githubId_1 y facebookId_1 sin tocar el resto', async () => {
    await createLegacyIndexes()
    await User.collection.createIndex({ email: 1 }, { unique: true })

    expect((await findLegacyUserIndexes()).sort()).toEqual([
      'facebookId_1',
      'githubId_1',
    ])

    const result = await dropLegacyUserIndexes()
    expect(result.found.sort()).toEqual(['facebookId_1', 'githubId_1'])
    expect(result.dropped.sort()).toEqual(['facebookId_1', 'githubId_1'])

    const remaining = await indexNames()
    expect(remaining).not.toContain('githubId_1')
    expect(remaining).not.toContain('facebookId_1')
    expect(remaining).toContain('email_1')
  })

  it('no falla si la colección todavía no existe', async () => {
    expect(await findLegacyUserIndexes()).toEqual([])
    await expect(dropLegacyUserIndexes()).resolves.toEqual({
      found: [],
      dropped: [],
    })
  })

  it('es idempotente cuando ya no hay índices heredados', async () => {
    await createLegacyIndexes()
    await dropLegacyUserIndexes()

    expect(await findLegacyUserIndexes()).toEqual([])
    await expect(dropLegacyUserIndexes()).resolves.toEqual({
      found: [],
      dropped: [],
    })
  })
})
