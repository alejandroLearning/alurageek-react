import { useCallback, useState } from 'react'
import ImageLightbox from '@/shared/components/ImageLightbox'
import { useI18n } from '@/shared/i18n'
import { formatPrice } from '../lib/format'
import { isLowStock, type Product } from '../types'

interface ProductTableProps {
  products: Product[]
  onEdit?: (product: Product) => void
  onDelete?: (id: string) => void
  onStockChange?: (product: Product, delta: number) => void | Promise<void>
}

/**
 * Vista de tabla del catálogo para el panel de administración. Una fila por
 * producto: miniatura, nombre, precio, stock con +/- y acciones. La portada
 * pública sigue usando tarjetas; aquí prima la legibilidad y comparar datos.
 */
export default function ProductTable({
  products,
  onEdit,
  onDelete,
  onStockChange,
}: ProductTableProps) {
  const { t } = useI18n()

  return (
    <div className="admin-table-wrapper">
      <table className="admin-table admin-products-table">
        <thead>
          <tr>
            <th scope="col">{t('adminProducts.tableImage')}</th>
            <th scope="col">{t('adminProducts.tableName')}</th>
            <th scope="col">{t('adminProducts.tablePrice')}</th>
            <th scope="col">{t('adminProducts.tableStock')}</th>
            <th scope="col">{t('adminProducts.tableActions')}</th>
          </tr>
        </thead>
        <tbody>
          {products.map((product) => (
            <ProductTableRow
              key={product.id}
              product={product}
              onEdit={onEdit}
              onDelete={onDelete}
              onStockChange={onStockChange}
            />
          ))}
        </tbody>
      </table>
    </div>
  )
}

interface ProductTableRowProps {
  product: Product
  onEdit?: (product: Product) => void
  onDelete?: (id: string) => void
  onStockChange?: (product: Product, delta: number) => void | Promise<void>
}

function ProductTableRow({
  product,
  onEdit,
  onDelete,
  onStockChange,
}: ProductTableRowProps) {
  const { name, priceCents, imageUrl, stock } = product
  const { t, locale } = useI18n()
  const [isImageOpen, setIsImageOpen] = useState(false)
  const [isStockPending, setIsStockPending] = useState(false)
  const lowStock = isLowStock(stock)

  const closeImage = useCallback(() => setIsImageOpen(false), [])

  // Igual que en la tarjeta: bloquea los botones mientras la API confirma.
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
    <tr>
      <td>
        <button
          type="button"
          className="admin-table__image-button"
          onClick={() => setIsImageOpen(true)}
          aria-label={t('catalog.expandImage', { name })}
        >
          <img
            src={imageUrl}
            alt={name}
            className="admin-table__image"
            loading="lazy"
          />
        </button>

        {isImageOpen && (
          <ImageLightbox src={imageUrl} alt={name} onClose={closeImage} />
        )}
      </td>

      <td className="admin-table__name" title={name}>
        {name}
      </td>

      <td className="admin-table__price">
        {formatPrice(priceCents, locale)}
      </td>

      <td>
        <div className="admin-table__stock">
          <span
            className={
              lowStock
                ? 'product-stock__value product-stock__value--low'
                : 'product-stock__value'
            }
            title={lowStock ? t('catalog.lowStock') : undefined}
          >
            {stock}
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
        </div>
      </td>

      <td>
        {(onEdit || onDelete) && (
          <div className="card-actions">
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
          </div>
        )}
      </td>
    </tr>
  )
}
