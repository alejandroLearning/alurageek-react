import { useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode, Ref } from 'react'
import Pagination from '@/shared/components/Pagination'
import Spinner from '@/shared/components/Spinner'
import { useI18n } from '@/shared/i18n'
import { usePreferences } from '@/shared/preferences'
import type { Product } from '../types'
import ProductList from './ProductList'
import ProductSearch from './ProductSearch'
import ProductTable from './ProductTable'

interface ProductsSectionProps {
  products: Product[]
  totalItems: number
  /** Total de unidades en stock del catálogo filtrado (solo se muestra en /admin). */
  stockTotal: number
  page: number
  onPageChange: (page: number) => void
  search: string
  onSearchChange: (value: string) => void
  isSearching: boolean
  loading: boolean
  error: string | null
  onAdd?: (product: Product) => void
  onEdit?: (product: Product) => void
  onDelete?: (id: string) => void
  onStockChange?: (product: Product, delta: number) => void | Promise<void>
  listRef: Ref<HTMLElement>
  /** El catálogo público oculta el título; el panel de administración lo conserva. */
  showTitle?: boolean
  /** El stock solo se muestra a admin y superadmin. */
  showStock?: boolean
  /** Tarjetas en la portada; tabla, más legible, en administración. */
  layout?: 'cards' | 'table'
}

/**
 * Sección del catálogo: contador de stock, buscador, lista (o spinner / error /
 * "no hay resultados") y paginación. En administración se dibuja como tabla.
 * Es solo presentación: los datos y acciones llegan por props desde la página.
 */
export default function ProductsSection({
  products,
  totalItems,
  stockTotal,
  page,
  onPageChange,
  search,
  onSearchChange,
  isSearching,
  loading,
  error,
  onAdd,
  onEdit,
  onDelete,
  onStockChange,
  listRef,
  showTitle = true,
  showStock = true,
  layout = 'cards',
}: ProductsSectionProps) {
  const { t } = useI18n()
  const { itemsPerPage } = usePreferences()
  const slotRef = useRef<HTMLDivElement>(null)
  // Alto de la lista antes de mostrar el spinner, para que la página no se encoja.
  // Es estado (no ref) porque se usa durante el render.
  const [reservedHeight, setReservedHeight] = useState(0)

  useLayoutEffect(() => {
    if (!loading && slotRef.current) {
      const height = slotRef.current.offsetHeight
      setReservedHeight((current) => (current === height ? current : height))
    }
  }, [loading])

  // Qué mostramos en el área de la lista, según el estado actual:
  let content: ReactNode
  if (loading) {
    content = <Spinner />
  } else if (error) {
    content = <h2 className="mensaje__Error-Titulo">{error}</h2>
  } else if (products.length === 0) {
    content = (
      <h2 className="mensaje__Error-Titulo">{t('catalog.empty')}</h2>
    )
  } else if (layout === 'table') {
    content = (
      <ProductTable
        products={products}
        onEdit={onEdit}
        onDelete={onDelete}
        onStockChange={onStockChange}
      />
    )
  } else {
    content = (
      <ProductList
        products={products}
        onAdd={onAdd}
        onEdit={onEdit}
        onDelete={onDelete}
        onStockChange={onStockChange}
        showStock={showStock}
      />
    )
  }

  return (
    <section
      ref={listRef}
      aria-labelledby={showTitle ? 'product-list-title' : undefined}
      aria-label={showTitle ? undefined : t('catalog.sectionLabel')}
      className="my-products"
    >
      {showTitle && (
        <h2 id="product-list-title" className="product-list__title title">
          {t('catalog.title')}
        </h2>
      )}

      {showStock && (
        <h3 className="stockQuantity">
          {t('catalog.stockTotal')} <span>{stockTotal}</span>
        </h3>
      )}

      <ProductSearch value={search} onChange={onSearchChange} />

      <div
        ref={slotRef}
        className="product-list-slot"
        style={loading && reservedHeight > 0 ? { minHeight: reservedHeight } : undefined}
      >
        {content}
      </div>

      {/* La paginación se oculta mientras se busca (igual que en tu app original) */}
      {!isSearching && !error && totalItems > 0 && (
        <Pagination
          totalItems={totalItems}
          itemsPerPage={itemsPerPage}
          currentPage={page}
          onPageChange={onPageChange}
        />
      )}
    </section>
  )
}
