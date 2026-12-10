import { useRef } from 'react'
import { ProductsSection, useProducts } from '@/features/products'
import { useSound } from '@/shared/hooks/useSound'

/**
 * Página principal: catálogo público de solo lectura.
 * El alta, la edición y el borrado viven en `/admin`.
 */
export default function HomePage() {
  const { isMuted, toggleMute, voiceStatus, voiceProgress } = useSound()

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
  } = useProducts()

  const listRef = useRef<HTMLUListElement>(null)

  return (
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
      listRef={listRef}
    />
  )
}
