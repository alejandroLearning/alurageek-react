import { Router } from 'express'
import type { Response } from 'express'
import { orderConfirmSchema } from '../../../shared/orders'
import { env } from '../config/env'
import { isValidId } from '../lib/objectId'
import { Cart } from '../models/cart'
import { Order } from '../models/order'
import { sessionUser } from '../middleware/requireRole'
import { hydrateCart } from '../services/cart'
import {
  clearCart,
  decrementStock,
  findStockProblem,
  orderItemsFromCart,
  toOrderDto,
} from '../services/orders'
import type {
  PaymentGateway,
  RetrievedCheckoutSession,
} from '../services/payments'
import { sendInvalidBody } from './helpers'

/**
 * Pedidos del usuario autenticado. `app.ts` monta este router detrás de
 * `requireRole('user')`.
 *
 * El pedido guarda un snapshot del carrito. Stripe Checkout (modo test) cobra
 * ese snapshot y, al volver, se confirma la sesión antes de descontar stock y
 * vaciar el carrito. Sin clave de Stripe el historial sigue visible, pero el
 * checkout responde 503.
 */
export function createOrdersRouter(
  payments: PaymentGateway | null,
): Router {
  const router = Router()

  function currentUserId(res: Response): string {
    return sessionUser(res)._id.toString()
  }

  router.post('/', async (_req, res) => {
    if (!payments) {
      res.status(503).json({ error: 'payments_not_configured' })
      return
    }

    const userId = currentUserId(res)
    const cart = await Cart.findOne({ userId })

    if (!cart || cart.items.length === 0) {
      res.status(409).json({ error: 'cart_empty' })
      return
    }

    // Revalidación final: precios, nombres y stock salen de la base ahora.
    const hydrated = await hydrateCart(cart)

    if (hydrated.items.length === 0) {
      res.status(409).json({ error: 'cart_empty' })
      return
    }

    const problem = findStockProblem(hydrated.items)

    if (problem) {
      res.status(409).json({ error: 'insufficient_stock', ...problem })
      return
    }

    const items = orderItemsFromCart(hydrated.items)
    const order = await Order.create({
      userId,
      status: 'pending',
      items,
      totalItems: hydrated.totalItems,
      totalPriceCents: hydrated.totalPriceCents,
      currency: 'usd',
    })

    const orderId = order._id.toString()
    const webUrl = env.CORS_ORIGIN[0]

    try {
      const session = await payments.createCheckout({
        orderId,
        userId,
        items: items.map(({ name, priceCents, quantity }) => ({
          name,
          priceCents,
          quantity,
        })),
        successUrl: `${webUrl}/pedido/${orderId}?session_id={CHECKOUT_SESSION_ID}`,
        cancelUrl: `${webUrl}/pedido/${orderId}?cancelled=1`,
      })

      order.stripeSessionId = session.id
      await order.save()

      res.status(201).json({
        order: toOrderDto(order),
        checkoutUrl: session.url,
      })
    } catch (error) {
      // No dejamos pedidos pendientes huérfanos si Stripe no responde.
      await Order.deleteOne({ _id: order._id })
      console.error(
        '[orders] no se pudo crear el checkout:',
        (error as Error).message,
      )
      res.status(502).json({ error: 'payment_failed' })
    }
  })

  router.get('/', async (_req, res) => {
    const orders = await Order.find({ userId: currentUserId(res) })
      .sort({ createdAt: -1, _id: -1 })
      .limit(50)

    res.json({ items: orders.map(toOrderDto) })
  })

  router.get('/:id', async (req, res) => {
    const { id } = req.params

    if (!isValidId(id)) {
      res.status(400).json({ error: 'invalid_id' })
      return
    }

    const order = await Order.findOne({
      _id: id,
      userId: currentUserId(res),
    })

    if (!order) {
      res.status(404).json({ error: 'order_not_found' })
      return
    }

    res.json(toOrderDto(order))
  })

  router.post('/:id/confirm', async (req, res) => {
    const { id } = req.params

    if (!isValidId(id)) {
      res.status(400).json({ error: 'invalid_id' })
      return
    }

    const parsed = orderConfirmSchema.safeParse(req.body)

    if (!parsed.success) {
      sendInvalidBody(res, parsed.error)
      return
    }

    const userId = currentUserId(res)
    const order = await Order.findOne({ _id: id, userId })

    if (!order) {
      res.status(404).json({ error: 'order_not_found' })
      return
    }

    // Idempotente: volver a cargar la página no descuenta stock dos veces.
    if (order.status === 'paid') {
      res.json(toOrderDto(order))
      return
    }

    if (order.status === 'cancelled') {
      res.status(409).json({ error: 'order_cancelled' })
      return
    }

    if (!payments) {
      res.status(503).json({ error: 'payments_not_configured' })
      return
    }

    if (!order.stripeSessionId) {
      res.status(409).json({ error: 'payment_not_started' })
      return
    }

    let session: RetrievedCheckoutSession

    try {
      session = await payments.retrieveCheckout(parsed.data.sessionId)
    } catch (error) {
      console.error(
        '[orders] no se pudo verificar la sesión de pago:',
        (error as Error).message,
      )
      res.status(502).json({ error: 'payment_failed' })
      return
    }

    if (session.orderId !== id) {
      res.status(409).json({ error: 'payment_mismatch' })
      return
    }

    if (session.paymentStatus !== 'paid') {
      res.status(409).json({ error: 'payment_not_completed' })
      return
    }

    // Transición atómica: si dos peticiones confirman a la vez, solo una pasa
    // de `pending` a `paid`, así el stock se descuenta una única vez.
    const paidOrder = await Order.findOneAndUpdate(
      { _id: id, userId, status: 'pending' },
      { $set: { status: 'paid', paidAt: new Date() } },
      { returnDocument: 'after' },
    )

    if (!paidOrder) {
      const current = await Order.findOne({ _id: id, userId })

      if (!current) {
        res.status(404).json({ error: 'order_not_found' })
        return
      }

      if (current.status === 'paid') {
        res.json(toOrderDto(current))
        return
      }

      res.status(409).json({ error: 'order_cancelled' })
      return
    }

    const dto = toOrderDto(paidOrder)
    await decrementStock(dto.items)
    await clearCart(userId)

    res.json(dto)
  })

  router.post('/:id/cancel', async (req, res) => {
    const { id } = req.params

    if (!isValidId(id)) {
      res.status(400).json({ error: 'invalid_id' })
      return
    }

    const userId = currentUserId(res)

    // Solo `pending` puede cancelarse. La transición atómica evita pisar un
    // pago que se confirme al mismo tiempo.
    const cancelled = await Order.findOneAndUpdate(
      { _id: id, userId, status: 'pending' },
      { $set: { status: 'cancelled' } },
      { returnDocument: 'after' },
    )

    if (cancelled) {
      res.json(toOrderDto(cancelled))
      return
    }

    const order = await Order.findOne({ _id: id, userId })

    if (!order) {
      res.status(404).json({ error: 'order_not_found' })
      return
    }

    if (order.status === 'paid') {
      res.status(409).json({ error: 'order_paid' })
      return
    }

    // Ya estaba cancelado: la operación es idempotente.
    res.json(toOrderDto(order))
  })

  return router
}
