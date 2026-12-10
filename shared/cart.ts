import { z } from 'zod'

/** Máximo de unidades de un mismo producto en el carrito. */
export const CART_MAX_QUANTITY = 99

const objectIdSchema = z
  .string()
  .regex(/^[a-f\d]{24}$/i, 'ID inválido')

/** Cuerpo de POST /api/cart/items. Si faltan unidades, se añade una. */
export const cartItemInputSchema = z.object({
  productId: objectIdSchema,
  quantity: z
    .number()
    .int()
    .min(1)
    .max(CART_MAX_QUANTITY)
    .default(1),
})

/** Cuerpo de PATCH /api/cart/items/:productId. `0` elimina la línea. */
export const cartQuantitySchema = z.object({
  quantity: z.number().int().min(0).max(CART_MAX_QUANTITY),
})

export type CartItemInput = z.infer<typeof cartItemInputSchema>
export type CartQuantityInput = z.infer<typeof cartQuantitySchema>

/** Línea del carrito con el estado actual del producto. */
export interface CartItemDto {
  productId: string
  name: string
  imageUrl: string
  priceCents: number
  quantity: number
  stock: number
  lineTotalCents: number
  /** false si el stock actual ya no cubre la cantidad pedida. */
  inStock: boolean
}

/** Carrito completo. Los totales se calculan en la API, nunca en el cliente. */
export interface CartDto {
  items: CartItemDto[]
  /** Suma de unidades, no de líneas distintas. */
  totalItems: number
  totalPriceCents: number
  updatedAt: string | null
}
