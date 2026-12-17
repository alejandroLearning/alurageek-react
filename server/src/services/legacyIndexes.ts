import { User } from '../models/user'

/**
 * Índices de proveedores OAuth retirados (GitHub y Facebook) que pueden seguir
 * en MongoDB Atlas aunque el esquema ya no declare esos campos. Son sparse e
 * inofensivos, pero conviene borrarlos para que la colección refleje el esquema.
 */
export const LEGACY_USER_INDEXES = ['githubId_1', 'facebookId_1'] as const

export interface LegacyIndexCleanup {
  found: string[]
  dropped: string[]
}

async function userIndexNames(): Promise<string[]> {
  try {
    const indexes = await User.collection.indexes()
    return indexes
      .map((index) => index.name)
      .filter((name): name is string => typeof name === 'string')
  } catch (error) {
    // NamespaceNotFound: la colección aún no existe, así que no hay nada que limpiar.
    if ((error as { code?: number }).code === 26) return []
    throw error
  }
}

export async function findLegacyUserIndexes(): Promise<string[]> {
  const names = await userIndexNames()
  return LEGACY_USER_INDEXES.filter((name) => names.includes(name))
}

export async function dropLegacyUserIndexes(): Promise<LegacyIndexCleanup> {
  const found = await findLegacyUserIndexes()
  const dropped: string[] = []

  for (const name of found) {
    await User.collection.dropIndex(name)
    dropped.push(name)
  }

  return { found, dropped }
}
