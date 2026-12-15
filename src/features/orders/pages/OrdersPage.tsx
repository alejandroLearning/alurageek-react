import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import type { OrderDto } from '@shared/orders'
import { formatPrice } from '@/features/products'
import PageLoader from '@/shared/components/PageLoader'
import { itemCountKey, useI18n } from '@/shared/i18n'
import type { TranslationKey } from '@/shared/i18n'
import { fetchOrders } from '../api/ordersApi'
import { formatDateTime } from '../lib/format'

const STATUS_LABELS: Record<OrderDto['status'], TranslationKey> = {
  paid: 'orders.status.paid',
  pending: 'orders.status.pending',
  cancelled: 'orders.status.cancelled',
}

/** Historial de pedidos de la cuenta, del más reciente al más antiguo. */
export default function OrdersPage() {
  const { t, locale } = useI18n()
  const [orders, setOrders] = useState<OrderDto[] | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let active = true

    async function load() {
      try {
        const response = await fetchOrders()
        if (active) setOrders(response.items)
      } catch {
        if (active) setFailed(true)
      }
    }

    void load()
    return () => {
      active = false
    }
  }, [])

  if (!orders && !failed) {
    return <PageLoader label={t('orders.loading')} />
  }

  return (
    <section className="cart-page orders-page" aria-labelledby="orders-title">
      <header className="cart-header">
        <h2 id="orders-title" className="cart-title">
          {t('orders.title')}
        </h2>
        <p className="cart-text">{t('orders.subtitle')}</p>
      </header>

      {failed ? (
        <div className="cart-empty cart-empty--error" role="alert">
          <h3>{t('orders.loadError')}</h3>
          <Link className="cart-button cart-button--ghost" to="/">
            {t('cart.browse')}
          </Link>
        </div>
      ) : orders && orders.length === 0 ? (
        <div className="cart-empty">
          <i className="fa-solid fa-receipt" aria-hidden="true"></i>
          <h3>{t('orders.empty')}</h3>
          <p>{t('orders.emptyHint')}</p>
          <Link className="cart-button cart-button--primary" to="/">
            {t('cart.browse')}
          </Link>
        </div>
      ) : (
        <ul className="orders-list">
          {orders?.map((order) => (
            <li key={order.id} className="order-summary-card">
              <div className="order-summary-card__info">
                <span className="order-card__label">
                  {t('orders.order')}
                </span>
                <strong className="order-card__id">
                  #{order.id.slice(-8).toUpperCase()}
                </strong>
                <span className="order-summary-card__date">
                  {formatDateTime(order.createdAt, locale)}
                </span>
              </div>

              <span className={`order-status order-status--${order.status}`}>
                {t(STATUS_LABELS[order.status])}
              </span>

              <div className="order-summary-card__totals">
                <span>
                  {t(itemCountKey(order.totalItems), {
                    count: order.totalItems,
                  })}
                </span>
                <strong>{formatPrice(order.totalPriceCents, locale)}</strong>
              </div>

              <Link
                className="cart-button cart-button--ghost"
                to={`/pedido/${order.id}`}
              >
                {t('orders.view')}
              </Link>
            </li>
          ))}
        </ul>
      )}

      <div className="orders-actions">
        <Link className="cart-button cart-button--ghost" to="/cuenta">
          {t('orders.backAccount')}
        </Link>
      </div>
    </section>
  )
}
