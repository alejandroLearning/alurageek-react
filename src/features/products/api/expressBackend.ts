import type { ProductDto, ProductListResponse } from '@shared/products'
import type { Product } from '../types'
import type { ProductBackend, ProductPage } from './backends'
import { requestJson } from './http'

/** Traduce el DTO de la API al modelo que usan los componentes. */
export function toProduct(dto: ProductDto): Product {
  return {
    id: dto.id,
    productName: dto.name,
    productPrice: dto.priceCents / 100,
    productUrl: dto.imageUrl,
  }
}

// La escritura contra la API se conecta en el bloque 5.
function notAvailableInThisBlock(): never {
  throw new Error('La escritura contra la API estará disponible en el bloque 5')
}

/**
 * Backend contra la API Express.
 * `baseUrl` debe incluir el prefijo `/api`, por ejemplo http://localhost:4000/api.
 */
export function createExpressBackend(baseUrl: string): ProductBackend {
  return {
    listProducts: async (page, limit): Promise<ProductPage> => {
      const data = await requestJson<ProductListResponse>(
        baseUrl,
        `/products?page=${page}&limit=${limit}`,
      )

      return {
        products: data.items.map(toProduct),
        totalItems: data.pagination.total,
      }
    },

    getTotalCount: async () => {
      const data = await requestJson<ProductListResponse>(
        baseUrl,
        '/products?page=1&limit=1',
      )

      return data.pagination.total
    },

    searchProducts: async (term) => {
      const data = await requestJson<ProductListResponse>(
        baseUrl,
        `/products?search=${encodeURIComponent(term)}&limit=48&page=1`,
      )

      return data.items.map(toProduct)
    },

    createProduct: notAvailableInThisBlock,
    updateProduct: notAvailableInThisBlock,
    deleteProduct: notAvailableInThisBlock,
  }
}
