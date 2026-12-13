import { useCallback, useState } from 'react'
import ImageLightbox from '@/shared/components/ImageLightbox'
import { useI18n } from '@/shared/i18n'
import { formatPrice } from '../lib/format'
import { isLowStock, type Product } from '../types'

interface ProductCardProps {
  product: Product
  onAdd?: (product: Product) => void
  onEdit?: (product: Product) => void
  onDelete?: (id: string) => void
  onStockChange?: (product: Product, delta: number) => void | Promise<void>
  showStock?: boolean
}

/**
 * Una tarjeta de producto. Es "tonta" a propósito: solo dibuja lo que recibe
 * y avisa con onEdit / onDelete / onStockChange cuando se hace clic. No sabe
 * nada de la API.
 *
 * Nota de seguridad: React escapa automáticamente el texto ({product.name}),
 * por lo que no existe el riesgo de inyectar HTML que tenía el innerHTML original.
 */
export default function ProductCard({
  product,
  onAdd,
  onEdit,
  onDelete,
  onStockChange,
  showStock = true,
}: ProductCardProps) {
  const { name, priceCents, imageUrl, stock } = product
  const { t, locale } = useI18n()
  const [isImageOpen, setIsImageOpen] = useState(false)
  const [isStockPending, setIsStockPending] = useState(false)
  const lowStock = isLowStock(stock)

  const closeImagePreview = useCallback(() => setIsImageOpen(false), [])

  // Deshabilita los botones mientras la API confirma el cambio: dos clics
  // rápidos no deben pisarse ni perder unidades.
  async function handleStockChange(delta: number) {
    if (!onStockChange || isStockPending) return

    setIsStockPending(true)

    try {
      await onStockChange(product, delta)
    } finally {
      setIsStockPending(false)
    }
  }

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
          <span className="product-list__price">
            {formatPrice(priceCents, locale)}
          </span>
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
                <button
                  type="button"
                  className="update-button"
                  onClick={() => onEdit(product)}
                  aria-label={t('catalog.edit')}
                  title={t('catalog.edit')}
                >
                  <i className="fa-solid fa-pen-to-square" aria-hidden="true"></i>
                </button>
              )}
              {onDelete && (
                <button
                  type="button"
                  className="delete-button"
                  onClick={() => onDelete(product.id)}
                  aria-label={t('catalog.delete')}
                  title={t('catalog.delete')}
                >
                  <i className="fa-solid fa-trash-can" aria-hidden="true"></i>
                </button>
              )}
            </section>
          )}
        </section>

        {(showStock || onStockChange) && (
          <section className="product-stock">
            <span
              className={
                lowStock
                  ? 'product-stock__value product-stock__value--low'
                  : 'product-stock__value'
              }
              title={lowStock ? t('catalog.lowStock') : undefined}
            >
              {t('catalog.stockCard', { count: stock })}
            </span>

            {onStockChange && (
              <span className="stock-controls">
                <button
                  type="button"
                  className="stock-button"
                  onClick={() => void handleStockChange(-1)}
                  disabled={isStockPending || stock === 0}
                  aria-label={t('catalog.decreaseStock', { name })}
                  title={t('catalog.decreaseStock', { name })}
                >
                  <i className="fa-solid fa-minus" aria-hidden="true"></i>
                </button>
                <button
                  type="button"
                  className="stock-button"
                  onClick={() => void handleStockChange(1)}
                  disabled={isStockPending}
                  aria-label={t('catalog.increaseStock', { name })}
                  title={t('catalog.increaseStock', { name })}
                >
                  <i className="fa-solid fa-plus" aria-hidden="true"></i>
                </button>
              </span>
            )}
          </section>
        )}
      </section>

      {isImageOpen && (
        <ImageLightbox src={imageUrl} alt={name} onClose={closeImagePreview} />
      )}
    </li>
  )
}
