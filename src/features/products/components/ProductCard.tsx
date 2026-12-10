import { useCallback, useState } from 'react'
import ImageLightbox from '@/shared/components/ImageLightbox'
import LordIcon from '@/shared/components/LordIcon'
import { useI18n } from '@/shared/i18n'
import { formatPrice } from '../lib/format'
import type { Product } from '../types'

interface ProductCardProps {
  product: Product
  onAdd?: (product: Product) => void
  onEdit?: (product: Product) => void
  onDelete?: (id: string) => void
}

/**
 * Una tarjeta de producto. Es "tonta" a propósito: solo dibuja lo que recibe
 * y avisa con onEdit / onDelete cuando se hace clic. No sabe nada de la API.
 *
 * Nota de seguridad: React escapa automáticamente el texto ({product.name}),
 * por lo que no existe el riesgo de inyectar HTML que tenía el innerHTML original.
 */
export default function ProductCard({ product, onAdd, onEdit, onDelete }: ProductCardProps) {
  const { name, priceCents, imageUrl } = product
  const { t, locale } = useI18n()
  const [isImageOpen, setIsImageOpen] = useState(false)

  const closeImagePreview = useCallback(() => setIsImageOpen(false), [])

  return (
    <li className="product-list__item">
      <button
        type="button"
        className="product-list__image-button"
        onClick={() => setIsImageOpen(true)}
        aria-label={t('catalog.expandImage', { name })}
      >
        <img src={imageUrl} alt={name} className="product-list__image" loading="lazy" />
      </button>

      <section className="card-footer-section">
        <h3 className="product-list__name" title={name}>
          {name}
        </h3>
        <hr className="card-divider" />
        <section className="card-footer">
          <span>{formatPrice(priceCents, locale)}</span>
          {(onAdd || onEdit || onDelete) && (
            <section className="card-actions">
              {onAdd && (
                <button
                  type="button"
                  className="cart-add-button"
                  onClick={() => onAdd(product)}
                  aria-label={t('cart.addAria', { name })}
                  title={t('cart.add')}
                >
                  <i className="fa-solid fa-cart-plus" aria-hidden="true"></i>
                </button>
              )}
              {onEdit && (
                <button type="button" className="update-button" onClick={() => onEdit(product)} aria-label={t('catalog.edit')}>
                  <LordIcon
                    src="https://cdn.lordicon.com/exymduqj.json"
                    stroke="bold"
                    colors="primary:#c675e3,secondary:#848484"
                    size={25}
                  />
                </button>
              )}
              {onDelete && (
                <button type="button" className="delete-button" onClick={() => onDelete(product.id)} aria-label={t('catalog.delete')}>
                  <LordIcon
                    src="https://cdn.lordicon.com/vlnvqvew.json"
                    stroke="bold"
                    colors="primary:#848484"
                    size={25}
                  />
                </button>
              )}
            </section>
          )}
        </section>
      </section>

      {isImageOpen && (
        <ImageLightbox src={imageUrl} alt={name} onClose={closeImagePreview} />
      )}
    </li>
  )
}
