import { z } from 'zod'

/** Parámetros aceptados por GET /api/products. */
export const productListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(48).default(12),
  search: z.string().trim().max(100).optional(),
})

const productName = z.string().trim().min(2).max(120)
const productDescription = z.string().trim().max(2000)
const productPriceCents = z.number().int().min(0).max(100_000_000)
const productImageUrl = z
  .string()
  .trim()
  .max(2048)
  .regex(/^https?:\/\/\S+$/i, 'Debe ser una URL http(s) válida')
const productStock = z.number().int().min(0).max(1_000_000)

/** Cuerpo completo para crear (POST) o reemplazar (PUT) un producto. */
export const productInputSchema = z.object({
  name: productName,
  description: productDescription.default(''),
  priceCents: productPriceCents,
  imageUrl: productImageUrl,
  stock: productStock.default(0),
})

/** Cuerpo parcial para PATCH: solo los campos enviados se modifican. */
export const productPatchSchema = z
  .object({
    name: productName.optional(),
    description: productDescription.optional(),
    priceCents: productPriceCents.optional(),
    imageUrl: productImageUrl.optional(),
    stock: productStock.optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: 'Envía al menos un campo para actualizar',
  })

export type ProductListQuery = z.infer<typeof productListQuerySchema>
export type ProductInput = z.infer<typeof productInputSchema>
export type ProductPatch = z.infer<typeof productPatchSchema>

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
    /** Suma de unidades en stock de todos los productos que cumplen el filtro. */
    stockTotal: number
    totalPages: number
  }
}
