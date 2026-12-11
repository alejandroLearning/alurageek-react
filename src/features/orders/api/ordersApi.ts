import type {
  CreateOrderResponse,
  OrderDto,
  OrderListResponse,
} from '@shared/orders'
import { requestJson } from '@/shared/lib/http'

const ORDERS_PATH = '/api/orders'

export function createOrder(): Promise<CreateOrderResponse> {
  return requestJson<CreateOrderResponse>('', ORDERS_PATH, { method: 'POST' })
}

export function fetchOrders(): Promise<OrderListResponse> {
  return requestJson<OrderListResponse>('', ORDERS_PATH)
}

export function fetchOrder(id: string): Promise<OrderDto> {
  return requestJson<OrderDto>(
    '',
    `${ORDERS_PATH}/${encodeURIComponent(id)}`,
  )
}

export function confirmOrder(
  id: string,
  sessionId: string,
): Promise<OrderDto> {
  return requestJson<OrderDto>(
    '',
    `${ORDERS_PATH}/${encodeURIComponent(id)}/confirm`,
    { method: 'POST', body: { sessionId } },
  )
}

export function cancelOrder(id: string): Promise<OrderDto> {
  return requestJson<OrderDto>(
    '',
    `${ORDERS_PATH}/${encodeURIComponent(id)}/cancel`,
    { method: 'POST' },
  )
}
