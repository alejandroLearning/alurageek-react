import type { CartItemDto } from '../../../shared/cart'
import type { OrderDto, OrderItemDto, OrderStatus } from '../../../shared/orders'
import { Cart } from '../models/cart'
import { Product } from '../models/product'

interface OrderItemLike {
  productId: { toString(): string }
  name: string
  imageUrl: string
  priceCents: number
  quantity: number
  lineTotalCents: number
}

interface OrderLike {
  _id: { toString(): string }
  status: OrderStatus
  items: OrderItemLike[]
  totalItems: number
  totalPriceCents: number
  currency: string
  createdAt: Date
  paidAt?: Date | null
}

/** DTO público del pedido. */
export function toOrderDto(order: OrderLike): OrderDto {
  return {
    id: order._id.toString(),
    status: order.status,
    items: order.items.map((item) => ({
      productId: item.productId.toString(),
      name: item.name,
      imageUrl: item.imageUrl,
      priceCents: item.priceCents,
      quantity: item.quantity,
      lineTotalCents: item.lineTotalCents,
    })),
    totalItems: order.totalItems,
    totalPriceCents: order.totalPriceCents,
    currency: order.currency,
    createdAt: order.createdAt.toISOString(),
    paidAt: order.paidAt ? order.paidAt.toISOString() : null,
  }
}

/** Congela las líneas del carrito para que el pedido no dependa del producto. */
export function orderItemsFromCart(items: CartItemDto[]): OrderItemDto[] {
  return items.map((item) => ({
    productId: item.productId,
    name: item.name,
    imageUrl: item.imageUrl,
    priceCents: item.priceCents,
    quantity: item.quantity,
    lineTotalCents: item.lineTotalCents,
  }))
}

/** Primer producto sin stock suficiente, o null si todo se puede comprar. */
export function findStockProblem(
  items: CartItemDto[],
): { productId: string; available: number } | null {
  const problem = items.find((item) => item.quantity > item.stock)

  if (!problem) return null

  return { productId: problem.productId, available: problem.stock }
}

/**
 * Descuenta el stock al confirmar el pago. Si otro pedido se adelantó y ya no
 * queda suficiente, se deja en 0 en vez de permitir valores negativos.
 */
export async function decrementStock(items: OrderItemDto[]): Promise<void> {
  for (const item of items) {
    const result = await Product.updateOne(
      { _id: item.productId, stock: { $gte: item.quantity } },
      { $inc: { stock: -item.quantity } },
    )

    if (result.modifiedCount === 0) {
      await Product.updateOne(
        { _id: item.productId },
        { $set: { stock: 0 } },
      )
    }
  }
}

/** El carrito se vacía cuando el pago ya está confirmado. */
export async function clearCart(userId: string): Promise<void> {
  await Cart.updateOne({ userId }, { $set: { items: [] } })
}
