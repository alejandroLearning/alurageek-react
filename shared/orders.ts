import { z } from 'zod'

export const ORDER_STATUSES = ['pending', 'paid', 'cancelled'] as const

export type OrderStatus = (typeof ORDER_STATUSES)[number]

/** Línea congelada del pedido: nombre y precio del momento de la compra. */
export interface OrderItemDto {
  productId: string
  name: string
  imageUrl: string
  priceCents: number
  quantity: number
  lineTotalCents: number
}

/** Pedido completo. Los importes son un snapshot y no cambian si el producto sube. */
export interface OrderDto {
  id: string
  status: OrderStatus
  items: OrderItemDto[]
  totalItems: number
  totalPriceCents: number
  currency: string
  createdAt: string
  paidAt: string | null
}

/** Respuesta de POST /api/orders. `checkoutUrl` es la página de Stripe. */
export interface CreateOrderResponse {
  order: OrderDto
  checkoutUrl: string | null
}

/** Respuesta de GET /api/orders. */
export interface OrderListResponse {
  items: OrderDto[]
}

/** Cuerpo de POST /api/orders/:id/confirm. */
export const orderConfirmSchema = z.object({
  sessionId: z.string().trim().min(1).max(200),
})

export type OrderConfirmInput = z.infer<typeof orderConfirmSchema>
