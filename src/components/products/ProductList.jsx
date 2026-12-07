import ProductCard from './ProductCard'

/**
 * Lista de tarjetas. Por cada producto del arreglo dibuja un <ProductCard>.
 * `key` le permite a React identificar cada elemento y actualizar solo lo que cambió.
 * `listRef` deja que App.jsx haga scroll hasta esta lista después de agregar un producto.
 */
export default function ProductList({ products, onEdit, onDelete, listRef }) {
  return (
    <ul className="product-list" id="product-list" ref={listRef}>
      {products.map((product) => (
        <ProductCard key={product.id} product={product} onEdit={onEdit} onDelete={onDelete} />
      ))}
    </ul>
  )
}
