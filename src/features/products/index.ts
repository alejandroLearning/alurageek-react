// API pública de la feature de productos.
// App.tsx (y cualquier otro consumidor) importa desde aquí, no desde archivos internos.
export { default as ProductForm } from './components/ProductForm'
export { default as ProductsSection } from './components/ProductsSection'
export { default as UpdateProductModal } from './components/UpdateProductModal'
export { useProductActions } from './hooks/useProductActions'
export { useProducts } from './hooks/useProducts'
export { formatPrice } from './lib/format'
export type { Product, ProductFormValues, ProductInput } from './types'
