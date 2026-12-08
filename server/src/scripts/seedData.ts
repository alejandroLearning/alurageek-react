import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

export interface SeedProduct {
  name: string
  description: string
  priceCents: number
  imageUrl: string
  stock: number
}

interface LegacyProduct {
  productName?: unknown
  productPrice?: unknown
  productUrl?: unknown
}

export const defaultSeedPath = fileURLToPath(
  new URL('../../db.json', import.meta.url),
)

/** Lee db.json y lo convierte al formato del modelo Product. */
export async function loadSeedProducts(
  path: string = defaultSeedPath,
): Promise<SeedProduct[]> {
  const raw = JSON.parse(await readFile(path, 'utf8')) as {
    products?: LegacyProduct[]
  }

  return (raw.products ?? []).flatMap((item) => {
    const name =
      typeof item.productName === 'string' ? item.productName.trim() : ''
    const imageUrl =
      typeof item.productUrl === 'string' ? item.productUrl.trim() : ''
    const price = Number(item.productPrice)

    if (
      !name ||
      !imageUrl ||
      !Number.isFinite(price) ||
      price < 0
    ) {
      return []
    }

    return [
      {
        name,
        description: '',
        priceCents: Math.round(price * 100),
        imageUrl,
        stock: 10,
      },
    ]
  })
}
