import { useRef, useState } from 'react'
import {
  ProductForm,
  ProductsSection,
  UpdateProductModal,
  useProductActions,
  useProducts,
} from '@/features/products'
import type { Product, ProductInput } from '@/features/products'
import Footer from '@/shared/components/layout/Footer'
import Header from '@/shared/components/layout/Header'
import { useSound } from '@/shared/hooks/useSound'

/**
 * App es el "director de orquesta": no dibuja detalles, solo conecta las piezas.
 *
 *   useSound          -> sonidos y voz
 *   useProducts       -> LEE productos (lista, página, búsqueda, stock)
 *   useProductActions -> ESCRIBE productos (crear, editar, borrar)
 *   editingProduct    -> qué producto está abierto en el modal (null = modal cerrado)
 */
export default function App() {
  const { isMuted, toggleMute, playSound, speak, voiceStatus, voiceProgress } = useSound()

  const { products, totalItems, page, setPage, search, setSearch, isSearching, loading, error, reload } =
    useProducts()

  const { addProduct, editProduct, removeProduct } = useProductActions({ reload, playSound, speak })

  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const listRef = useRef<HTMLUListElement>(null) // referencia a la <ul> para poder hacer scroll hasta ella

  // Después de agregar un producto, bajamos suavemente hasta la lista (igual que el original).
  async function handleAdd(productData: ProductInput): Promise<boolean> {
    const wasCreated = await addProduct(productData)
    if (wasCreated) {
      setTimeout(() => listRef.current?.scrollIntoView({ behavior: 'smooth' }), 2000)
    }
    return wasCreated
  }

  return (
    <>
      <Header />

      <main className="main">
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

        {/* El modal solo existe mientras haya un producto seleccionado */}
        {editingProduct && (
          <UpdateProductModal
            key={editingProduct.id}
            product={editingProduct}
            onClose={() => setEditingProduct(null)}
            onSubmit={editProduct}
          />
        )}
      </main>

      <Footer />
    </>
  )
}
