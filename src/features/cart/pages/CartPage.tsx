import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CART_MAX_QUANTITY } from '@shared/cart'
import { useSession } from '@/features/auth/hooks/useAuth'
import { createOrder, orderErrorMessage, toOrderError } from '@/features/orders'
import { formatPrice } from '@/features/products'
import PageLoader from '@/shared/components/PageLoader'
import { itemCountKey, useI18n } from '@/shared/i18n'
import { confirmClearCart, showCartError } from '../lib/alerts'
import { cartErrorMessage, type CartError } from '../lib/cartErrors'
import { useCartStore } from '../store/cartStore'

/**
 * Página del carrito. La API es la fuente de verdad: cada cambio devuelve el
 * carrito completo y aquí solo se dibuja. Las cantidades fuera de stock se
 * marcan para que el usuario las corrija antes del checkout.
 */
export default function CartPage() {
  const { t, locale } = useI18n()
  const { data: user } = useSession()
  const navigate = useNavigate()

  const cart = useCartStore((state) => state.cart)
  const isLoading = useCartStore((state) => state.isLoading)
  const isMutating = useCartStore((state) => state.isMutating)
  const error = useCartStore((state) => state.error)
  const ready = useCartStore((state) => state.ready)
  const load = useCartStore((state) => state.load)
  const setQuantity = useCartStore((state) => state.setQuantity)
  const removeItem = useCartStore((state) => state.removeItem)
  const clear = useCartStore((state) => state.clear)
  const [isCheckingOut, setIsCheckingOut] = useState(false)

  useEffect(() => {
    if (!ready) void load()
  }, [ready, load])

  async function run(action: () => Promise<CartError | null>) {
    const failure = await action()
    if (!failure) return

    showCartError(cartErrorMessage(t, failure), {
      title: t('common.error'),
      accept: t('common.accept'),
    })
  }

  async function handleCheckout() {
    setIsCheckingOut(true)

    try {
      const { checkoutUrl, order } = await createOrder()

      if (checkoutUrl) {
        // Stripe Checkout alojado: se sale de la app y se vuelve al confirmar.
        window.location.assign(checkoutUrl)
        return
      }

      // Sin pasarela no debería ocurrir, pero deja la app en un estado válido.
      navigate(`/pedido/${order.id}`)
    } catch (caught) {
      const failure = toOrderError(caught)
      showCartError(orderErrorMessage(t, failure), {
        title: t('common.error'),
        accept: t('common.accept'),
      })
    } finally {
      setIsCheckingOut(false)
    }
  }

  async function handleClear() {
    const confirmed = await confirmClearCart({
      title: t('cart.clearTitle'),
      text: t('cart.clearText'),
      confirm: t('cart.clearConfirm'),
      cancel: t('common.cancel'),
    })

    if (confirmed) await run(clear)
  }

  // Sin sesión no hay carrito que cargar; la ruta ya exige login.
  if (!user) return <PageLoader label={t('guard.checkingSession')} />

  if (!ready || (isLoading && !cart)) {
    return <PageLoader label={t('cart.loading')} />
  }

  return (
    <section className="cart-page" aria-labelledby="cart-title">
      <header className="cart-header">
        <span className="cart-header__icon" aria-hidden="true">
          <i className="fa-solid fa-bag-shopping"></i>
        </span>
        <div className="cart-header__text">
          <p className="cart-header__eyebrow">
            <span className="cart-header__pulse" aria-hidden="true"></span>
            {t('cart.testBadge')}
          </p>
          <h2 id="cart-title" className="cart-title">
            {t('cart.title')}
          </h2>
          <p className="cart-text">{t('cart.text')}</p>
        </div>
      </header>

      {error && !cart ? (
        <div className="cart-empty cart-empty--error" role="alert">
          <h3>{t('cart.loadError')}</h3>
          <button
            type="button"
            className="cart-button cart-button--primary"
            onClick={() => void load()}
          >
            {t('common.retry')}
          </button>
        </div>
      ) : !cart || cart.items.length === 0 ? (
        <div className="cart-empty">
          <span className="cart-empty__icon" aria-hidden="true">
            <i className="fa-solid fa-cart-shopping"></i>
          </span>
          <h3>{t('cart.empty')}</h3>
          <p>{t('cart.emptyHint')}</p>
          <Link className="cart-button cart-button--primary" to="/">
            <i className="fa-solid fa-store" aria-hidden="true"></i>{' '}
            {t('cart.browse')}
          </Link>
        </div>
      ) : (
        <div className="cart-layout">
          <div className="cart-console">
            <div className="cart-console__head">
              <h3 id="cart-list-title" className="cart-console__title">
                <i className="fa-solid fa-layer-group" aria-hidden="true"></i>{' '}
                {t('cart.selection')}
              </h3>
              <span className="cart-console__tag" aria-hidden="true">
                <span className="cart-console__dot"></span>
                {t('cart.live')}
              </span>
            </div>

            <ul className="cart-list" aria-labelledby="cart-list-title">
              {cart.items.map((item, index) => {
                const outOfStock = item.stock < item.quantity

                return (
                  <li
                    key={item.productId}
                    className={`cart-item${outOfStock ? ' cart-item--warning' : ''}`}
                  >
                    <div className="cart-item__media">
                      <span className="cart-item__index" aria-hidden="true">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <img
                        className="cart-item__image"
                        src={item.imageUrl}
                        alt={item.name}
                        loading="lazy"
                      />
                      <span className="cart-item__qty" aria-hidden="true">
                        ×{item.quantity}
                      </span>
                    </div>

                    <div className="cart-item__info">
                      <h3 className="cart-item__name">{item.name}</h3>
                      <p className="cart-item__meta">
                        <span>{t('cart.unitPrice')}</span>
                        <strong>{formatPrice(item.priceCents, locale)}</strong>
                      </p>
                      {outOfStock && (
                        <p className="cart-item__warning" role="status">
                          <i
                            className="fa-solid fa-triangle-exclamation"
                            aria-hidden="true"
                          ></i>{' '}
                          {t('cart.stockWarning', { count: item.stock })}
                        </p>
                      )}
                      <button
                        type="button"
                        className="cart-item__remove"
                        aria-label={t('cart.removeAria', { name: item.name })}
                        disabled={isMutating}
                        onClick={() =>
                          void run(() => removeItem(item.productId))
                        }
                      >
                        <i className="fa-solid fa-trash" aria-hidden="true"></i>{' '}
                        {t('cart.remove')}
                      </button>
                    </div>

                    <div className="cart-item__controls">
                      <div className="cart-quantity">
                        <button
                          type="button"
                          aria-label={t('cart.decrease', { name: item.name })}
                          disabled={isMutating}
                          onClick={() =>
                            void run(() =>
                              item.quantity <= 1
                                ? removeItem(item.productId)
                                : setQuantity(
                                    item.productId,
                                    item.quantity - 1,
                                  ),
                            )
                          }
                        >
                          −
                        </button>
                        <span
                          className="cart-quantity__value"
                          aria-label={t('cart.quantity')}
                        >
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label={t('cart.increase', { name: item.name })}
                          disabled={
                            isMutating ||
                            item.quantity >= item.stock ||
                            item.quantity >= CART_MAX_QUANTITY
                          }
                          onClick={() =>
                            void run(() =>
                              setQuantity(item.productId, item.quantity + 1),
                            )
                          }
                        >
                          +
                        </button>
                      </div>

                      <div className="cart-item__amount">
                        <span className="cart-item__amount-label">
                          {t('cart.lineTotal')}
                        </span>
                        <p className="cart-item__total">
                          {formatPrice(item.lineTotalCents, locale)}
                        </p>
                      </div>
                    </div>
                  </li>
                )
              })}
            </ul>
          </div>

          <aside className="cart-summary" aria-labelledby="cart-summary-title">
            <div className="cart-summary__top">
              <h3 id="cart-summary-title" className="cart-summary__title">
                <i className="fa-solid fa-receipt" aria-hidden="true"></i>{' '}
                {t('cart.summary')}
              </h3>
              <span className="cart-summary__badge">
                <span className="cart-summary__dot" aria-hidden="true"></span>
                {t('cart.testBadge')}
              </span>
            </div>

            <dl className="cart-summary__list">
              <div className="cart-summary__row">
                <dt>{t('cart.quantity')}</dt>
                <dd>
                  {t(itemCountKey(cart.totalItems), {
                    count: cart.totalItems,
                  })}
                </dd>
              </div>
              <div className="cart-summary__row cart-summary__row--total">
                <dt>{t('cart.total')}</dt>
                <dd>{formatPrice(cart.totalPriceCents, locale)}</dd>
              </div>
            </dl>

            <div className="cart-actions">
              <button
                type="button"
                className="cart-button cart-button--primary"
                disabled={isMutating || isCheckingOut}
                onClick={() => void handleCheckout()}
              >
                <i
                  className="fa-solid fa-lock"
                  aria-hidden="true"
                ></i>{' '}
                {isCheckingOut
                  ? t('checkout.processing')
                  : t('cart.checkout')}
              </button>
              <button
                type="button"
                className="cart-button cart-button--danger"
                disabled={isMutating || isCheckingOut}
                onClick={() => void handleClear()}
              >
                <i className="fa-solid fa-trash-can" aria-hidden="true"></i>{' '}
                {t('cart.clear')}
              </button>
              <Link className="cart-button cart-button--ghost" to="/">
                <i className="fa-solid fa-arrow-left" aria-hidden="true"></i>{' '}
                {t('cart.continue')}
              </Link>
            </div>

            <ul className="cart-perks">
              <li>
                <i className="fa-solid fa-boxes-stacked" aria-hidden="true"></i>
                <span>{t('cart.stockChecked')}</span>
              </li>
              <li>
                <i className="fa-solid fa-receipt" aria-hidden="true"></i>
                <span>{t('cart.orderSaved')}</span>
              </li>
            </ul>

            <p className="cart-checkout-note">
              <i className="fa-solid fa-shield-halved" aria-hidden="true"></i>
              <span>{t('checkout.note')}</span>
            </p>

            <div className="cart-summary__barcode" aria-hidden="true"></div>
          </aside>
        </div>
      )}
    </section>
  )
}
