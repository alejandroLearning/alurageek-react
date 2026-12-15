import { useRef, useState } from 'react'
import {
  ProductForm,
  ProductsSection,
  UpdateProductModal,
  useProductActions,
  useProducts,
} from '@/features/products'
import type { Product, ProductInput } from '@/features/products'
import { useSound } from '@/shared/hooks/useSound'
import { useI18n } from '@/shared/i18n'

/**
 * Panel de administración de productos.
 * El alta vive en un panel plegable para que el catálogo mande en la pantalla;
 * la edición, el borrado y el stock se manejan desde la tabla.
 */
export default function AdminProductsPage() {
  const { t } = useI18n()
  const { playSound } = useSound()

  const {
    products,
    totalItems,
    stockTotal,
    page,
    setPage,
    search,
    setSearch,
    isSearching,
    loading,
    error,
    reload,
    applyStock,
  } = useProducts()

  const { addProduct, editProduct, removeProduct, adjustStock } =
    useProductActions({
      reload,
      applyStock,
      playSound,
    })

  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const listRef = useRef<HTMLElement>(null)

  async function handleAdd(productData: ProductInput): Promise<boolean> {
    const wasCreated = await addProduct(productData)

    if (wasCreated) {
      setIsFormOpen(false)
      setTimeout(
        () => listRef.current?.scrollIntoView({ behavior: 'smooth' }),
        400,
      )
    }

    return wasCreated
  }

  return (
    <div className="admin-products">
      <header className="admin-header">
        <h2 className="admin-title">{t('adminProducts.title')}</h2>
        <p className="admin-text">{t('adminProducts.text')}</p>
      </header>

      <div className="admin-toolbar">
        <button
          type="button"
          className="admin-add-button"
          onClick={() => setIsFormOpen((open) => !open)}
          aria-expanded={isFormOpen}
          aria-controls="admin-product-form"
        >
          <i
            className={isFormOpen ? 'fa-solid fa-xmark' : 'fa-solid fa-plus'}
            aria-hidden="true"
          ></i>{' '}
          {isFormOpen
            ? t('adminProducts.closeForm')
            : t('adminProducts.add')}
        </button>
      </div>

      {isFormOpen && (
        <div className="admin-form-panel" id="admin-product-form">
          <ProductForm onSubmit={handleAdd} playSound={playSound} />
        </div>
      )}

      <ProductsSection
        products={products}
        totalItems={totalItems}
        stockTotal={stockTotal}
        page={page}
        onPageChange={setPage}
        search={search}
        onSearchChange={setSearch}
        isSearching={isSearching}
        loading={loading}
        error={error}
        onEdit={setEditingProduct}
        onDelete={removeProduct}
        onStockChange={adjustStock}
        listRef={listRef}
        layout="table"
      />

      {editingProduct && (
        <UpdateProductModal
          key={editingProduct.id}
          product={editingProduct}
          onClose={() => setEditingProduct(null)}
          onSubmit={editProduct}
        />
      )}
    </div>
  )
}
