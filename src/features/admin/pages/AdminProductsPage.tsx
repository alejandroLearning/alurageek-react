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

/**
 * Panel de administración de productos.
 * Repite la experiencia de la portada original (alta, edición y borrado), pero
 * solo se renderiza dentro de `RequireRole`.
 */
export default function AdminProductsPage() {
  const { isMuted, toggleMute, playSound, speak, voiceStatus, voiceProgress } =
    useSound()

  const {
    products,
    totalItems,
    page,
    setPage,
    search,
    setSearch,
    isSearching,
    loading,
    error,
    reload,
  } = useProducts()

  const { addProduct, editProduct, removeProduct } = useProductActions({
    reload,
    playSound,
    speak,
  })

  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const listRef = useRef<HTMLUListElement>(null)

  async function handleAdd(productData: ProductInput): Promise<boolean> {
    const wasCreated = await addProduct(productData)
    if (wasCreated) {
      setTimeout(
        () => listRef.current?.scrollIntoView({ behavior: 'smooth' }),
        2000,
      )
    }
    return wasCreated
  }

  return (
    <>
      <header className="admin-header">
        <h2 className="admin-title">Administración de productos</h2>
        <p className="admin-text">
          Crea, edita y elimina productos del catálogo. Los clientes solo ven la
          tienda.
        </p>
      </header>

      <ProductForm onSubmit={handleAdd} playSound={playSound} />

      <div className="main-divider"></div>

      <ProductsSection
        products={products}
        totalItems={totalItems}
        page={page}
        onPageChange={setPage}
        search={search}
        onSearchChange={setSearch}
        isSearching={isSearching}
        loading={loading}
        error={error}
        isMuted={isMuted}
        onToggleMute={toggleMute}
        voiceStatus={voiceStatus}
        voiceProgress={voiceProgress}
        onEdit={setEditingProduct}
        onDelete={removeProduct}
        listRef={listRef}
      />

      {editingProduct && (
        <UpdateProductModal
          key={editingProduct.id}
          product={editingProduct}
          onClose={() => setEditingProduct(null)}
          onSubmit={editProduct}
        />
      )}
    </>
  )
}
