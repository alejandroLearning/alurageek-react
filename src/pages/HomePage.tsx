import { useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useSession } from '@/features/auth'
import { cartErrorMessage, showCartError, showCartToast, useCartStore } from '@/features/cart'
import { ProductsSection, useProducts, type Product } from '@/features/products'
import { useSound } from '@/shared/hooks/useSound'
import { useI18n } from '@/shared/i18n'

/**
 * Página principal: catálogo público con botón de añadir al carrito.
 * El alta, la edición y el borrado viven en `/admin`.
 * Añadir exige sesión: un invitado va a `/login` y vuelve aquí.
 */
export default function HomePage() {
  const { playSound } = useSound()
  const { t } = useI18n()
  const { data: user } = useSession()
  const addItem = useCartStore((state) => state.addItem)
  const navigate = useNavigate()
  const location = useLocation()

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
  } = useProducts()

  const listRef = useRef<HTMLUListElement>(null)

  async function handleAdd(product: Product) {
    if (!user) {
      navigate('/login', { state: { from: location } })
      return
    }

    const failure = await addItem(product.id)

    if (failure) {
      showCartError(cartErrorMessage(t, failure), {
        title: t('common.error'),
        accept: t('common.accept'),
      })
      return
    }

    playSound('send_message')
    void showCartToast(t('cart.added', { name: product.name }))
  }

  return (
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
      onAdd={handleAdd}
      listRef={listRef}
      showTitle={false}
      showStock={false}
    />
  )
}
