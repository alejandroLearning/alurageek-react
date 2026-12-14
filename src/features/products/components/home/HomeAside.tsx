import { useMemo } from 'react'
import { useI18n } from '@/shared/i18n'
import { formatPrice } from '../../lib/format'
import type { Product } from '../../types'

interface HomeAsideProps {
  products: Product[]
  /** Rota la recomendación al cambiar de página, sin Math.random. */
  seed: number
  onAdd: (product: Product) => void
}

/**
 * Columna lateral de la portada: una recomendación (el "producto sorpresa" de
 * la plantilla) y las ventajas de compra. En pantallas estrechas pasa debajo.
 */
export default function HomeAside({ products, seed, onAdd }: HomeAsideProps) {
  const { t, locale } = useI18n()

  const surprise = useMemo(() => {
    if (products.length === 0) return null
    return products[seed % products.length]
  }, [products, seed])

  return (
    <aside className="home-aside" aria-label={t('home.asideAria')}>
      {surprise && (
        <section id="sorpresa" className="home-card" aria-labelledby="home-surprise-title">
          <h2 id="home-surprise-title" className="home-card__title">
            <i className="fa-solid fa-gift" aria-hidden="true"></i>{' '}
            {t('home.surpriseTitle')}
          </h2>
          <p className="home-card__text">{t('home.surpriseText')}</p>

          <img
            src={surprise.imageUrl}
            alt={surprise.name}
            className="surprise__image"
            loading="lazy"
          />
          <p className="surprise__name">{surprise.name}</p>
          <p className="surprise__price">
            {formatPrice(surprise.priceCents, locale)}
          </p>

          <button
            type="button"
            className="home-cta surprise__add"
            onClick={() => onAdd(surprise)}
            aria-label={t('cart.addAria', { name: surprise.name })}
          >
            <i className="fa-solid fa-cart-plus" aria-hidden="true"></i>{' '}
            {t('cart.add')}
          </button>
        </section>
      )}

      <section id="envios" className="home-card" aria-labelledby="home-trust-title">
        <h2 id="home-trust-title" className="home-card__title">
          <i className="fa-solid fa-truck-fast" aria-hidden="true"></i>{' '}
          {t('home.trustTitle')}
        </h2>

        <ul className="trust-list">
          <li className="trust-item">
            <i className="fa-solid fa-lock" aria-hidden="true"></i>
            <span>{t('home.trustPayment')}</span>
          </li>
          <li className="trust-item">
            <i className="fa-solid fa-box" aria-hidden="true"></i>
            <span>{t('home.trustOrders')}</span>
          </li>
          <li className="trust-item">
            <i className="fa-solid fa-shield-halved" aria-hidden="true"></i>
            <span>{t('home.trustData')}</span>
          </li>
        </ul>
      </section>
    </aside>
  )
}
