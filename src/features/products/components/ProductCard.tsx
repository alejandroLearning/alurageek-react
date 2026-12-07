import LordIcon from '@/shared/components/LordIcon'
import type { Product } from '../types'

interface ProductCardProps {
  product: Product
  onEdit: (product: Product) => void
  onDelete: (id: string) => void
}

/**
 * Una tarjeta de producto. Es "tonta" a propósito: solo dibuja lo que recibe
 * y avisa con onEdit / onDelete cuando se hace clic. No sabe nada de la API.
 *
 * Nota de seguridad: React escapa automáticamente el texto ({product.productName}),
 * por lo que no existe el riesgo de inyectar HTML que tenía el innerHTML original.
 */
export default function ProductCard({ product, onEdit, onDelete }: ProductCardProps) {
  const { productName, productPrice, productUrl } = product

  return (
    <li className="product-list__item">
      <img src={productUrl} alt={productName} className="product-list__image" loading="lazy" />
      <section className="card-footer-section">
        <h3 className="product-list__name">{productName}</h3>
        <hr className="card-divider" />
        <section className="card-footer">
          <span>${productPrice}</span>
          <section>
            <button type="button" className="update-button" onClick={() => onEdit(product)} aria-label="Update">
              <LordIcon
                src="https://cdn.lordicon.com/exymduqj.json"
                stroke="bold"
                colors="primary:#c675e3,secondary:#848484"
                size={25}
              />
            </button>
            <button type="button" className="delete-button" onClick={() => onDelete(product.id)} aria-label="Delete">
              <LordIcon
                src="https://cdn.lordicon.com/vlnvqvew.json"
                stroke="bold"
                colors="primary:#848484"
                size={25}
              />
            </button>
          </section>
        </section>
      </section>
    </li>
  )
}
