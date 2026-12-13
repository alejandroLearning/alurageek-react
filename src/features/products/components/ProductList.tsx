import type { Ref } from 'react'
import type { Product } from '../types'
import ProductCard from './ProductCard'

interface ProductListProps {
  products: Product[]
  onAdd?: (product: Product) => void
  onEdit?: (product: Product) => void
  onDelete?: (id: string) => void
  onStockChange?: (product: Product, delta: number) => void | Promise<void>
  listRef: Ref<HTMLUListElement>
  showStock?: boolean
}

/**
 * Lista de tarjetas. Por cada producto del arreglo dibuja un <ProductCard>.
 * `key` le permite a React identificar cada elemento y actualizar solo lo que cambió.
 * `listRef` deja que App.tsx haga scroll hasta esta lista después de agregar un producto.
 */
export default function ProductList({ products, onAdd, onEdit, onDelete, onStockChange, listRef, showStock }: ProductListProps) {
  return (
    <ul className="product-list" id="product-list" ref={listRef}>
      {products.map((product) => (
        <ProductCard
          key={product.id}
          product={product}
          onAdd={onAdd}
          onEdit={onEdit}
          onDelete={onDelete}
          onStockChange={onStockChange}
          showStock={showStock}
        />
      ))}
    </ul>
  )
}
