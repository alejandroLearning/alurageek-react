import { useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useSession } from '@/features/auth'
import { cartErrorMessage, showCartError, showCartToast, useCartStore } from '@/features/cart'
import { ProductsSection, useProducts, type Product } from '@/features/products'
import HomeAside from '@/features/products/components/home/HomeAside'
import HomeHero from '@/features/products/components/home/HomeHero'
import { useSound } from '@/shared/hooks/useSound'
import { useI18n } from '@/shared/i18n'

/**
 * Página principal: portada en secciones (destacado, catálogo y lateral) con el
 * catálogo público de solo lectura. El alta, la edición y el borrado viven en
 * `/admin`. Añadir exige sesión: un invitado va a `/login` y vuelve aquí.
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

  // Mientras se busca, el catálogo manda: la portada no debe empujar los resultados.
  const featured = !isSearching && products.length > 0 ? products[0] : null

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
    <div className="home">
      {featured && <HomeHero product={featured} onAdd={handleAdd} />}

      <nav className="home-nav" aria-label={t('home.sectionsAria')}>
        {featured && (
          <a href="#destacado">
            <i className="fa-solid fa-star" aria-hidden="true"></i>{' '}
            {t('home.navFeatured')}
          </a>
        )}
        <a href="#catalogo">
          <i className="fa-solid fa-layer-group" aria-hidden="true"></i>{' '}
          {t('home.navCatalog')}
        </a>
        {products.length > 0 && (
          <a href="#sorpresa">
            <i className="fa-solid fa-gift" aria-hidden="true"></i>{' '}
            {t('home.navSurprise')}
          </a>
        )}
        <a href="#envios">
          <i className="fa-solid fa-truck-fast" aria-hidden="true"></i>{' '}
          {t('home.navTrust')}
        </a>
      </nav>

      <div className="home-layout">
        <section
          id="catalogo"
          className="home-catalog"
          aria-labelledby="home-catalog-title"
        >
          <header className="home-section-head">
            <div>
              <h2 id="home-catalog-title" className="home-section-title">
                {t('home.catalogTitle')}
              </h2>
              <p className="home-section-text">{t('home.catalogText')}</p>
            </div>
            {isSearching && !error && (
              <span className="home-results">
                {t('home.results', { count: totalItems })}
              </span>
            )}
          </header>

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
        </section>

        <HomeAside products={products} seed={page} onAdd={handleAdd} />
      </div>
    </div>
  )
}
