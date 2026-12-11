import Stripe from 'stripe'

/** Línea que se envía a Stripe. El precio ya viene congelado en el pedido. */
export interface CheckoutItemInput {
  name: string
  priceCents: number
  quantity: number
}

export interface CreateCheckoutInput {
  orderId: string
  userId: string
  items: CheckoutItemInput[]
  successUrl: string
  cancelUrl: string
}

export interface CheckoutSessionResult {
  id: string
  url: string
}

export interface RetrievedCheckoutSession {
  id: string
  paymentStatus: string
  /** Id del pedido guardado en `metadata` al crear la sesión. */
  orderId: string | null
}

/**
 * Abstracción mínima de la pasarela. Los tests inyectan una implementación
 * falsa y la app real usa Stripe. Así el resto del código no depende del SDK.
 */
export interface PaymentGateway {
  createCheckout(input: CreateCheckoutInput): Promise<CheckoutSessionResult>
  retrieveCheckout(sessionId: string): Promise<RetrievedCheckoutSession>
}

/**
 * Stripe Checkout alojado, siempre en modo test: la clave debe empezar por
 * `sk_test_`. Sin clave, la app arranca pero el checkout responde 503.
 */
export function createStripeGateway(
  secretKey: string | undefined,
): PaymentGateway | null {
  if (!secretKey) return null

  const stripe = new Stripe(secretKey)

  return {
    async createCheckout(input) {
      const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] =
        input.items.map((item) => ({
          quantity: item.quantity,
          price_data: {
            currency: 'usd',
            unit_amount: item.priceCents,
            product_data: { name: item.name },
          },
        }))

      const session = await stripe.checkout.sessions.create({
        mode: 'payment',
        line_items: lineItems,
        success_url: input.successUrl,
        cancel_url: input.cancelUrl,
        client_reference_id: input.orderId,
        metadata: {
          orderId: input.orderId,
          userId: input.userId,
        },
      })

      if (!session.url) {
        throw new Error('Stripe no devolvió una URL de checkout')
      }

      return { id: session.id, url: session.url }
    },

    async retrieveCheckout(sessionId) {
      const session = await stripe.checkout.sessions.retrieve(sessionId)

      return {
        id: session.id,
        paymentStatus: session.payment_status,
        orderId: session.metadata?.orderId ?? session.client_reference_id ?? null,
      }
    },
  }
}
