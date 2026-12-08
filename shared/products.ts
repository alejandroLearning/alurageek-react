import { z } from 'zod'

/** Parámetros aceptados por GET /api/products. */
export const productListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(48).default(12),
  search: z.string().trim().max(100).optional(),
})

export type ProductListQuery = z.infer<typeof productListQuerySchema>

export interface ProductDto {
  id: string
  name: string
  description: string
  priceCents: number
  imageUrl: string
  stock: number
  createdAt: string
  updatedAt: string
}

export interface ProductListResponse {
  items: ProductDto[]
  pagination: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}
