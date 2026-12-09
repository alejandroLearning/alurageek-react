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
 * Página principal: formulario de alta y listado de productos.
 * El layout (header/footer) lo pone MainLayout.
 */
export default function HomePage() {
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
