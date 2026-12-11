import type { Express } from 'express'
import { Types } from 'mongoose'
import request from 'supertest'
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest'
import type { CreateOrderResponse, OrderDto } from '../../shared/orders'
import { createApp } from '../src/app'
import { Cart } from '../src/models/cart'
import { Order } from '../src/models/order'
import { Product } from '../src/models/product'
import { Session } from '../src/models/session'
import { User } from '../src/models/user'
import type {
  CreateCheckoutInput,
  PaymentGateway,
} from '../src/services/payments'
import { authenticatedAgent } from './helpers/auth'
import { startTestDatabase, type TestDatabase } from './helpers/testDatabase'

type Agent = Awaited<ReturnType<typeof authenticatedAgent>>

/** Pasarela falsa: no llama a Stripe y permite decidir cuándo está pagada. */
class FakePayments implements PaymentGateway {
  readonly calls: CreateCheckoutInput[] = []
  private readonly sessions = new Map<
    string,
    { orderId: string; paymentStatus: string }
  >()

  reset(): void {
    this.calls.length = 0
    this.sessions.clear()
  }

  async createCheckout(input: CreateCheckoutInput) {
    this.calls.push(input)
    const id = `cs_test_${this.sessions.size + 1}`
    this.sessions.set(id, {
      orderId: input.orderId,
      paymentStatus: 'unpaid',
    })
    return { id, url: `https://checkout.stripe.test/${id}` }
  }

  async retrieveCheckout(sessionId: string) {
    const session = this.sessions.get(sessionId)

    if (!session) throw new Error(`Sesión desconocida: ${sessionId}`)

    return { id: sessionId, ...session }
  }

  pay(sessionId: string): void {
    const session = this.sessions.get(sessionId)
    if (!session) throw new Error(`Sesión desconocida: ${sessionId}`)
    session.paymentStatus = 'paid'
  }
}

const payments = new FakePayments()
const app = createApp({ payments })
const appWithoutPayments = createApp({ payments: null })

let db: TestDatabase

beforeAll(async () => {
  db = await startTestDatabase()
  await Promise.all([
    User.init(),
    Session.init(),
    Cart.init(),
    Order.init(),
  ])
})

afterAll(async () => {
  await db.stop()
})

beforeEach(async () => {
  payments.reset()
  await Promise.all([
    Product.deleteMany({}),
    User.deleteMany({}),
    Session.deleteMany({}),
    Cart.deleteMany({}),
    Order.deleteMany({}),
  ])
})

afterEach(() => {
  vi.restoreAllMocks()
})

function userAgent(email = 'cliente@example.com', application: Express = app) {
  return authenticatedAgent(application, email, 'user')
}

function createProduct(overrides: Record<string, unknown> = {}) {
  return Product.create({
    name: 'Robot de prueba',
    description: 'Figura articulada',
    priceCents: 2500,
    imageUrl: 'https://example.com/robot.png',
    stock: 5,
    ...overrides,
  })
}

async function addToCart(agent: Agent, productId: string, quantity = 1) {
  const response = await agent
    .post('/api/cart/items')
    .send({ productId, quantity })

  expect(response.status).toBe(200)
}

async function placeOrder(agent: Agent): Promise<CreateOrderResponse> {
  const response = await agent.post('/api/orders')

  expect(response.status).toBe(201)
  return response.body as CreateOrderResponse
}

async function storedOrder(orderId: string) {
  const order = await Order.findById(orderId)
  if (!order) throw new Error('Pedido no encontrado en la base')
  return order
}

describe('POST /api/orders', () => {
  it('exige sesión', async () => {
    const response = await request(app).post('/api/orders')

    expect(response.status).toBe(401)
    expect(response.body).toEqual({ error: 'unauthorized' })
  })

  it('rechaza un carrito vacío', async () => {
    const agent = await userAgent()

    const response = await agent.post('/api/orders')

    expect(response.status).toBe(409)
    expect(response.body).toEqual({ error: 'cart_empty' })
  })

  it('responde 503 si Stripe no está configurado', async () => {
    const agent = await userAgent(
      'sin-pagos@example.com',
      appWithoutPayments,
    )

    const response = await agent.post('/api/orders')

    expect(response.status).toBe(503)
    expect(response.body).toEqual({ error: 'payments_not_configured' })
  })

  it('crea un pedido pendiente con snapshot y sesión de Stripe', async () => {
    const agent = await userAgent()
    const product = await createProduct()
    await addToCart(agent, product._id.toString(), 2)

    const response = await agent.post('/api/orders')

    expect(response.status).toBe(201)
    expect(response.body.order).toMatchObject({
      status: 'pending',
      totalItems: 2,
      totalPriceCents: 5000,
      currency: 'usd',
      paidAt: null,
      items: [
        {
          productId: product._id.toString(),
          name: 'Robot de prueba',
          priceCents: 2500,
          quantity: 2,
          lineTotalCents: 5000,
        },
      ],
    })
    expect(response.body.checkoutUrl).toMatch(
      /^https:\/\/checkout\.stripe\.test\//,
    )

    const stored = await storedOrder(response.body.order.id)
    expect(stored.stripeSessionId).toBe('cs_test_1')
    expect(payments.calls).toHaveLength(1)
    expect(payments.calls[0]).toMatchObject({
      orderId: response.body.order.id,
      items: [{ name: 'Robot de prueba', priceCents: 2500, quantity: 2 }],
    })
    expect(payments.calls[0].successUrl).toContain(
      `/pedido/${response.body.order.id}?session_id={CHECKOUT_SESSION_ID}`,
    )
  })

  it('rechaza el pedido si el stock bajó después de añadir', async () => {
    const agent = await userAgent()
    const product = await createProduct({ stock: 5 })
    await addToCart(agent, product._id.toString(), 2)

    await Product.updateOne(
      { _id: product._id },
      { $set: { stock: 1 } },
    )

    const response = await agent.post('/api/orders')

    expect(response.status).toBe(409)
    expect(response.body).toEqual({
      error: 'insufficient_stock',
      productId: product._id.toString(),
      available: 1,
    })
    expect(await Order.countDocuments({})).toBe(0)
  })
})

describe('GET /api/orders', () => {
  it('exige sesión', async () => {
    const response = await request(app).get('/api/orders')

    expect(response.status).toBe(401)
  })

  it('devuelve solo los pedidos del usuario, del más nuevo al más antiguo', async () => {
    const ana = await userAgent('ana@example.com')
    const luis = await userAgent('luis@example.com')
    const product = await createProduct()

    await addToCart(ana, product._id.toString(), 1)
    const first = await placeOrder(ana)
    const second = await placeOrder(ana)

    await addToCart(luis, product._id.toString(), 1)
    await placeOrder(luis)

    const response = await ana.get('/api/orders')

    expect(response.status).toBe(200)
    expect(response.body.items).toHaveLength(2)
    expect(response.body.items.map((order: OrderDto) => order.id)).toEqual([
      second.order.id,
      first.order.id,
    ])
  })

  it('no deja ver el pedido de otra cuenta', async () => {
    const ana = await userAgent('ana@example.com')
    const luis = await userAgent('luis@example.com')
    const product = await createProduct()

    await addToCart(ana, product._id.toString(), 1)
    const order = await placeOrder(ana)

    const response = await luis.get(`/api/orders/${order.order.id}`)

    expect(response.status).toBe(404)
    expect(response.body).toEqual({ error: 'order_not_found' })
  })

  it('valida el id', async () => {
    const agent = await userAgent()

    const response = await agent.get('/api/orders/no-es-un-id')

    expect(response.status).toBe(400)
    expect(response.body).toEqual({ error: 'invalid_id' })
  })
})

describe('POST /api/orders/:id/confirm', () => {
  it('no confirma si el pago no está completado', async () => {
    const agent = await userAgent()
    const product = await createProduct()
    await addToCart(agent, product._id.toString(), 1)
    const created = await placeOrder(agent)
    const stored = await storedOrder(created.order.id)

    const response = await agent
      .post(`/api/orders/${created.order.id}/confirm`)
      .send({ sessionId: stored.stripeSessionId })

    expect(response.status).toBe(409)
    expect(response.body).toEqual({ error: 'payment_not_completed' })
  })

  it('responde 502 si Stripe no puede verificar la sesión', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const agent = await userAgent()
    const product = await createProduct()
    await addToCart(agent, product._id.toString(), 1)
    const created = await placeOrder(agent)

    const response = await agent
      .post(`/api/orders/${created.order.id}/confirm`)
      .send({ sessionId: 'cs_test_desconocida' })

    expect(response.status).toBe(502)
    expect(response.body).toEqual({ error: 'payment_failed' })

    const stored = await storedOrder(created.order.id)
    expect(stored.status).toBe('pending')
  })

  it('confirma el pago, descuenta stock y vacía el carrito', async () => {
    const agent = await userAgent()
    const product = await createProduct({ stock: 5 })
    await addToCart(agent, product._id.toString(), 2)
    const created = await placeOrder(agent)
    const stored = await storedOrder(created.order.id)

    payments.pay(stored.stripeSessionId!)
    const response = await agent
      .post(`/api/orders/${created.order.id}/confirm`)
      .send({ sessionId: stored.stripeSessionId })

    expect(response.status).toBe(200)
    expect(response.body.status).toBe('paid')
    expect(response.body.paidAt).toMatch(
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/,
    )

    const updated = await Product.findById(product._id)
    expect(updated?.stock).toBe(3)

    const cart = await agent.get('/api/cart')
    expect(cart.body.items).toEqual([])

    // Repetir la confirmación no vuelve a descontar.
    const repeated = await agent
      .post(`/api/orders/${created.order.id}/confirm`)
      .send({ sessionId: stored.stripeSessionId })
    expect(repeated.status).toBe(200)
    expect(repeated.body.status).toBe('paid')

    const afterRepeat = await Product.findById(product._id)
    expect(afterRepeat?.stock).toBe(3)
  })

  it('descuenta el stock una sola vez con confirmaciones simultáneas', async () => {
    const agent = await userAgent()
    const product = await createProduct({ stock: 5 })
    await addToCart(agent, product._id.toString(), 1)
    const created = await placeOrder(agent)
    const stored = await storedOrder(created.order.id)

    payments.pay(stored.stripeSessionId!)
    const confirm = () =>
      agent
        .post(`/api/orders/${created.order.id}/confirm`)
        .send({ sessionId: stored.stripeSessionId })

    const responses = await Promise.all([confirm(), confirm()])

    expect(responses.map((response) => response.status)).toEqual([200, 200])
    expect(responses.every((response) => response.body.status === 'paid')).toBe(
      true,
    )

    const updated = await Product.findById(product._id)
    expect(updated?.stock).toBe(4)
  })

  it('mantiene el precio del snapshot aunque el producto cambie', async () => {
    const agent = await userAgent()
    const product = await createProduct({ priceCents: 2500 })
    await addToCart(agent, product._id.toString(), 1)
    const created = await placeOrder(agent)
    const stored = await storedOrder(created.order.id)

    await Product.updateOne(
      { _id: product._id },
      { $set: { priceCents: 9999, name: 'Robot nuevo' } },
    )

    payments.pay(stored.stripeSessionId!)
    const response = await agent
      .post(`/api/orders/${created.order.id}/confirm`)
      .send({ sessionId: stored.stripeSessionId })

    expect(response.body.items[0]).toMatchObject({
      name: 'Robot de prueba',
      priceCents: 2500,
    })
  })

  it('rechaza una sesión de Stripe de otro pedido', async () => {
    const agent = await userAgent()
    const product = await createProduct()
    await addToCart(agent, product._id.toString(), 1)

    const first = await placeOrder(agent)
    const second = await placeOrder(agent)
    const secondStored = await storedOrder(second.order.id)

    const response = await agent
      .post(`/api/orders/${first.order.id}/confirm`)
      .send({ sessionId: secondStored.stripeSessionId })

    expect(response.status).toBe(409)
    expect(response.body).toEqual({ error: 'payment_mismatch' })
  })

  it('valida el cuerpo y el id', async () => {
    const agent = await userAgent()

    const invalidId = await agent
      .post('/api/orders/no-es-un-id/confirm')
      .send({ sessionId: 'cs_test_1' })
    expect(invalidId.status).toBe(400)

    const invalidBody = await agent
      .post(`/api/orders/${new Types.ObjectId().toString()}/confirm`)
      .send({ sessionId: '' })
    expect(invalidBody.status).toBe(400)
    expect(invalidBody.body.error).toBe('invalid_body')
  })
})

describe('POST /api/orders/:id/cancel', () => {
  it('cancela un pedido pendiente y no permite confirmarlo', async () => {
    const agent = await userAgent()
    const product = await createProduct()
    await addToCart(agent, product._id.toString(), 1)
    const created = await placeOrder(agent)
    const stored = await storedOrder(created.order.id)

    const cancelled = await agent.post(
      `/api/orders/${created.order.id}/cancel`,
    )
    expect(cancelled.status).toBe(200)
    expect(cancelled.body.status).toBe('cancelled')

    payments.pay(stored.stripeSessionId!)
    const confirm = await agent
      .post(`/api/orders/${created.order.id}/confirm`)
      .send({ sessionId: stored.stripeSessionId })

    expect(confirm.status).toBe(409)
    expect(confirm.body).toEqual({ error: 'order_cancelled' })
  })

  it('no cancela un pedido ya pagado', async () => {
    const agent = await userAgent()
    const product = await createProduct()
    await addToCart(agent, product._id.toString(), 1)
    const created = await placeOrder(agent)
    const stored = await storedOrder(created.order.id)

    payments.pay(stored.stripeSessionId!)
    await agent
      .post(`/api/orders/${created.order.id}/confirm`)
      .send({ sessionId: stored.stripeSessionId })

    const response = await agent.post(
      `/api/orders/${created.order.id}/cancel`,
    )

    expect(response.status).toBe(409)
    expect(response.body).toEqual({ error: 'order_paid' })
  })
})
