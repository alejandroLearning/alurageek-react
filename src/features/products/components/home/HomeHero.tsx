import { useCallback, useState } from 'react'
import ImageLightbox from '@/shared/components/ImageLightbox'
import { useI18n } from '@/shared/i18n'
import { formatPrice } from '../../lib/format'
import type { Product } from '../../types'

interface HomeHeroProps {
  product: Product
  onAdd: (product: Product) => void
}

/**
 * Portada destacada: el producto más reciente del catálogo con una llamada a la
 * acción grande. La imagen se abre en el visor compartido, igual que en la card.
 */
export default function HomeHero({ product, onAdd }: HomeHeroProps) {
  const { t, locale } = useI18n()
  const [isImageOpen, setIsImageOpen] = useState(false)
  const closeImage = useCallback(() => setIsImageOpen(false), [])

  return (
    <section
      id="destacado"
      className="home-hero"
      aria-labelledby="home-hero-title"
    >
      <div className="home-hero__body">
        <p className="home-hero__eyebrow">
          <i className="fa-solid fa-star" aria-hidden="true"></i>{' '}
          {t('home.featured')}
        </p>
        <h2 id="home-hero-title" className="home-hero__title">
          {product.name}
        </h2>
        <p className="home-hero__text">{t('home.featuredText')}</p>
        <p className="home-hero__price">
          {formatPrice(product.priceCents, locale)}
        </p>

        <div className="home-hero__actions">
          <button
            type="button"
            className="home-cta"
            onClick={() => onAdd(product)}
            aria-label={t('cart.addAria', { name: product.name })}
          >
            <i className="fa-solid fa-cart-plus" aria-hidden="true"></i>{' '}
            {t('cart.add')}
          </button>
          <a className="home-cta home-cta--ghost" href="#catalogo">
            {t('home.viewCatalog')}
          </a>
        </div>
      </div>

      <button
        type="button"
        className="home-hero__image-button"
        onClick={() => setIsImageOpen(true)}
        aria-label={t('catalog.expandImage', { name: product.name })}
      >
        <img
          src={product.imageUrl}
          alt={product.name}
          className="home-hero__image"
          loading="lazy"
        />
      </button>

      {isImageOpen && (
        <ImageLightbox
          src={product.imageUrl}
          alt={product.name}
          onClose={closeImage}
        />
      )}
    </section>
  )
}
