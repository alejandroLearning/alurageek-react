import { useCallback, useState } from 'react'
import ImageLightbox from '@/shared/components/ImageLightbox'
import LordIcon from '@/shared/components/LordIcon'
import { formatPrice } from '../lib/format'
import type { Product } from '../types'

interface ProductCardProps {
  product: Product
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
export default function ProductCard({ product, onEdit, onDelete }: ProductCardProps) {
  const { name, priceCents, imageUrl } = product
  const [isImageOpen, setIsImageOpen] = useState(false)

  const closeImagePreview = useCallback(() => setIsImageOpen(false), [])

  return (
    <li className="product-list__item">
      <button
        type="button"
        className="product-list__image-button"
        onClick={() => setIsImageOpen(true)}
        aria-label={`Ampliar imagen de ${name}`}
      >
        <img src={imageUrl} alt={name} className="product-list__image" loading="lazy" />
      </button>

      <section className="card-footer-section">
        <h3 className="product-list__name" title={name}>
          {name}
        </h3>
        <hr className="card-divider" />
        <section className="card-footer">
          <span>{formatPrice(priceCents)}</span>
          {(onEdit || onDelete) && (
            <section>
              {onEdit && (
                <button type="button" className="update-button" onClick={() => onEdit(product)} aria-label="Update">
                  <LordIcon
                    src="https://cdn.lordicon.com/exymduqj.json"
                    stroke="bold"
                    colors="primary:#c675e3,secondary:#848484"
                    size={25}
                  />
                </button>
              )}
              {onDelete && (
                <button type="button" className="delete-button" onClick={() => onDelete(product.id)} aria-label="Delete">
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
