import { useEffect, useRef, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import type { OrderDto, OrderStatus } from '@shared/orders'
import { useCartStore } from '@/features/cart'
import { formatPrice } from '@/features/products'
import PageLoader from '@/shared/components/PageLoader'
import { itemCountKey, useI18n } from '@/shared/i18n'
import type { TranslationKey } from '@/shared/i18n'
import { cancelOrder, confirmOrder, fetchOrder } from '../api/ordersApi'
import { formatDateTime } from '../lib/format'
import { orderErrorMessage, toOrderError } from '../lib/orderErrors'

const STATUS_TITLES: Record<OrderStatus, TranslationKey> = {
  paid: 'orders.paidTitle',
  pending: 'orders.pendingTitle',
  cancelled: 'orders.cancelledTitle',
}

const STATUS_TEXTS: Record<OrderStatus, TranslationKey> = {
  paid: 'orders.paidText',
  pending: 'orders.pendingText',
  cancelled: 'orders.cancelledText',
}

const STATUS_LABELS: Record<OrderStatus, TranslationKey> = {
  paid: 'orders.status.paid',
  pending: 'orders.status.pending',
  cancelled: 'orders.status.cancelled',
}

/**
 * Detalle de un pedido y confirmación del pago.
 *
 * Stripe vuelve a esta página con `?session_id=...`; la API verifica la sesión
 * antes de marcar el pedido como pagado. Si el usuario cancela, vuelve con
 * `?cancelled=1` y el pedido pendiente se cancela.
 */
export default function OrderPage() {
  const { id = '' } = useParams()
  const [searchParams] = useSearchParams()
  const sessionId = searchParams.get('session_id')
  const cancelled = searchParams.get('cancelled') === '1'
  const { t, locale } = useI18n()
  const refreshCart = useCartStore((state) => state.refresh)

  const [order, setOrder] = useState<OrderDto | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const loadedFor = useRef<string | null>(null)

  const loadKey = `${id}|${sessionId ?? ''}|${cancelled ? '1' : '0'}`

  useEffect(() => {
    if (loadedFor.current === loadKey) return
    loadedFor.current = loadKey

    /** Muestra el pedido y, si ya está pagado, resincroniza el carrito. */
    function applyOrder(next: OrderDto) {
      setOrder(next)

      // Al confirmar el pago la API vacía el carrito. Sin esta recarga, la
      // copia que dejó la carga inicial seguiría en el header y en /carrito.
      if (next.status === 'paid') void refreshCart()
    }

    async function load() {
      try {
        if (sessionId) {
          applyOrder(await confirmOrder(id, sessionId))
        } else if (cancelled) {
          applyOrder(await cancelOrder(id))
        } else {
          applyOrder(await fetchOrder(id))
        }
      } catch (caught) {
        const failure = toOrderError(caught)
        setError(orderErrorMessage(t, failure))

        // Un fallo de confirmación no debe ocultar el pedido: se muestra su estado.
        try {
          applyOrder(await fetchOrder(id))
        } catch {
          // El error principal ya está en pantalla.
        }
      } finally {
        setLoading(false)
      }
    }

    void load()
  }, [cancelled, id, loadKey, refreshCart, sessionId, t])

  if (!id) {
    return (
      <section className="cart-page">
        <div className="cart-empty cart-empty--error" role="alert">
          <h3>{t('orders.errorNotFound')}</h3>
          <Link className="cart-button cart-button--ghost" to="/pedidos">
            {t('orders.backOrders')}
          </Link>
        </div>
      </section>
    )
  }

  if (loading) {
    return (
      <PageLoader
        label={sessionId ? t('orders.confirming') : t('orders.loading')}
      />
    )
  }

  if (!order) {
    return (
      <section className="cart-page">
        <div className="cart-empty cart-empty--error" role="alert">
          <h3>{error ?? t('orders.loadError')}</h3>
          <Link className="cart-button cart-button--ghost" to="/pedidos">
            {t('orders.backOrders')}
          </Link>
        </div>
      </section>
    )
  }

  return (
    <section className="cart-page orders-page" aria-labelledby="order-title">
      <header className="cart-header">
        <h2 id="order-title" className="cart-title">
          {t(STATUS_TITLES[order.status])}
        </h2>
        <p className="cart-text">{t(STATUS_TEXTS[order.status])}</p>
        {order.status === 'paid' && (
          <p className="orders-note">{t('orders.testMode')}</p>
        )}
      </header>

      {error && (
        <p className="auth-error" role="alert">
          {error}
        </p>
      )}

      <article className="order-card">
        <header className="order-card__header">
          <div>
            <span className="order-card__label">{t('orders.order')}</span>
            <strong className="order-card__id">
              #{order.id.slice(-8).toUpperCase()}
            </strong>
          </div>
          <span className={`order-status order-status--${order.status}`}>
            {t(STATUS_LABELS[order.status])}
          </span>
        </header>

        <p className="order-card__meta">
          {t('orders.createdAt')}: {formatDateTime(order.createdAt, locale)}
        </p>

        <ul className="order-lines">
          {order.items.map((item) => (
            <li key={item.productId} className="order-line">
              <img
                className="order-line__image"
                src={item.imageUrl}
                alt={item.name}
                loading="lazy"
              />
              <span className="order-line__name">
                {item.name} × {item.quantity}
              </span>
              <span className="order-line__price">
                {formatPrice(item.lineTotalCents, locale)}
              </span>
            </li>
          ))}
        </ul>

        <dl className="order-totals">
          <div>
            <dt>{t('orders.totalItems')}</dt>
            <dd>
              {t(itemCountKey(order.totalItems), {
                count: order.totalItems,
              })}
            </dd>
          </div>
          <div className="order-totals__total">
            <dt>{t('orders.total')}</dt>
            <dd>{formatPrice(order.totalPriceCents, locale)}</dd>
          </div>
        </dl>
      </article>

      <div className="cart-actions orders-actions">
        <Link className="cart-button cart-button--primary" to="/">
          {t('cart.continue')}
        </Link>
        <Link className="cart-button cart-button--ghost" to="/pedidos">
          {t('orders.backOrders')}
        </Link>
      </div>
    </section>
  )
}
