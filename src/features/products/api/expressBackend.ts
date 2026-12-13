import type { ProductDto, ProductListResponse } from '@shared/products'
import { API_URL } from '@/shared/config'
import { requestJson } from '@/shared/lib/http'
import type { Product, ProductInput } from '../types'

export interface ProductPage {
  products: Product[]
  totalItems: number
  stockTotal: number
}

/** Traduce el DTO de la API al modelo que usan los componentes. */
export function toProduct(dto: ProductDto): Product {
  return {
    id: dto.id,
    name: dto.name,
    priceCents: dto.priceCents,
    imageUrl: dto.imageUrl,
    stock: dto.stock,
  }
}

// El formulario todavía no edita stock ni descripción. Los productos nuevos
// nacen con stock para que el carrito pueda venderlos en el bloque 15.
const DEFAULT_STOCK = 10

/**
 * Backend contra la API Express.
 * `baseUrl` debe incluir el prefijo `/api`, por ejemplo http://localhost:4000/api.
 */
export function createExpressBackend(baseUrl: string) {
  return {
    listProducts: async (page: number, limit: number): Promise<ProductPage> => {
      const data = await requestJson<ProductListResponse>(
        baseUrl,
        `/products?page=${page}&limit=${limit}`,
      )

      return {
        products: data.items.map(toProduct),
        totalItems: data.pagination.total,
        stockTotal: data.pagination.stockTotal,
      }
    },

    getTotalCount: async (): Promise<number> => {
      const data = await requestJson<ProductListResponse>(
        baseUrl,
        '/products?page=1&limit=1',
      )

      return data.pagination.total
    },

    searchProducts: async (term: string): Promise<ProductPage> => {
      const data = await requestJson<ProductListResponse>(
        baseUrl,
        `/products?search=${encodeURIComponent(term)}&limit=48&page=1`,
      )

      return {
        products: data.items.map(toProduct),
        totalItems: data.pagination.total,
        stockTotal: data.pagination.stockTotal,
      }
    },

    createProduct: async (input: ProductInput): Promise<Product> => {
      const dto = await requestJson<ProductDto>(baseUrl, '/admin/products', {
        method: 'POST',
        body: {
          ...input,
          description: '',
          stock: input.stock ?? DEFAULT_STOCK,
        },
      })

      return toProduct(dto)
    },

    // PATCH para no pisar stock ni descripción, que el formulario no edita.
    updateProduct: async (
      id: string,
      input: ProductInput,
    ): Promise<Product> => {
      const dto = await requestJson<ProductDto>(
        baseUrl,
        `/admin/products/${id}`,
        {
          method: 'PATCH',
          body: input,
        },
      )

      return toProduct(dto)
    },

    setProductStock: async (id: string, stock: number): Promise<Product> => {
      const dto = await requestJson<ProductDto>(
        baseUrl,
        `/admin/products/${id}`,
        {
          method: 'PATCH',
          body: { stock },
        },
      )

      return toProduct(dto)
    },

    deleteProduct: async (id: string): Promise<void> => {
      await requestJson<void>(baseUrl, `/admin/products/${id}`, {
        method: 'DELETE',
      })
    },
  }
}

/** API Express local o desplegada; la URL incluye el prefijo /api. */
export const expressBackend = createExpressBackend(API_URL)
