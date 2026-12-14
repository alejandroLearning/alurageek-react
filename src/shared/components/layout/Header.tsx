import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useLogout, useSession } from '@/features/auth/hooks/useAuth'
import { useCartStore } from '@/features/cart'
import LanguageToggle from '@/shared/components/LanguageToggle'
import RadioPlayer from '@/shared/components/RadioPlayer'
import { publicAsset } from '@/shared/config'
import { useI18n } from '@/shared/i18n'

function navClass({ isActive }: { isActive: boolean }): string {
  return isActive ? 'header__link header__link--active' : 'header__link'
}

export default function Header() {
  const { data: user, isPending } = useSession()
  const cartCount = useCartStore((state) => state.cart?.totalItems ?? 0)
  const { t } = useI18n()
  const logout = useLogout()
  const navigate = useNavigate()
  const location = useLocation()

  const [menuPath, setMenuPath] = useState<string | null>(null)
  const accountRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)

  // El menú pertenece a la ruta donde se abrió: al navegar se cierra solo,
  // sin necesidad de un efecto que sincronice estado.
  const isMenuOpen = menuPath === location.pathname

  const isAdmin = user?.role === 'admin' || user?.role === 'superadmin'
  const isSuperadmin = user?.role === 'superadmin'

  // Cierra al hacer clic fuera y devuelve el foco al botón con Escape.
  useEffect(() => {
    if (!isMenuOpen) return

    function handlePointerDown(event: MouseEvent) {
      if (!accountRef.current?.contains(event.target as Node)) {
        setMenuPath(null)
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMenuPath(null)
        triggerRef.current?.focus()
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isMenuOpen])

  async function handleLogout() {
    try {
      await logout.mutateAsync()
    } finally {
      setMenuPath(null)
      navigate('/', { replace: true })
    }
  }

  return (
    <header>
      <div className="header header__content">
        <Link
          className="header__brand"
          to="/"
          aria-label={t('header.brandAria')}
        >
          <img
            className="product-header__img"
            src={publicAsset('img/hearts.svg')}
            alt=""
            loading="lazy"
          />
          {/* El texto "ALURA_GEEK" lo escribe la animación de title.css. */}
          <h1 className="product-header__title" id="myTitle" aria-label="ALURA_GEEK"></h1>
        </Link>

        <nav className="header__nav" aria-label={t('header.navAria')}>
          {!isPending && !user && (
            <NavLink to="/preferencias" className={navClass}>
              <i className="fa-solid fa-sliders" aria-hidden="true"></i>{' '}
              {t('header.preferences')}
            </NavLink>
          )}
          <RadioPlayer />
          <LanguageToggle />

          {isPending ? (
            <span className="header__status" role="status">
              {t('common.loading')}
            </span>
          ) : user ? (
            <>
              <NavLink
                to="/carrito"
                className={navClass}
                aria-label={
                  cartCount > 0
                    ? t('header.cartWithCount', { count: cartCount })
                    : t('header.cart')
                }
              >
                <i className="fa-solid fa-cart-shopping" aria-hidden="true"></i>{' '}
                {t('header.cart')}
                {cartCount > 0 && (
                  <span className="header__cart-count" aria-hidden="true">
                    {cartCount}
                  </span>
                )}
              </NavLink>

              <div className="header__account" ref={accountRef}>
                <button
                  type="button"
                  ref={triggerRef}
                  id="account-menu-button"
                  className="header__account-button"
                  aria-haspopup="true"
                  aria-expanded={isMenuOpen}
                  aria-controls="account-menu"
                  aria-label={t('header.accountMenu', { email: user.email })}
                  title={user.email}
                  onClick={() =>
                    setMenuPath(isMenuOpen ? null : location.pathname)
                  }
                >
                  <span className="header__account-email">{user.email}</span>
                  <i
                    className={`fa-solid fa-chevron-${
                      isMenuOpen ? 'up' : 'down'
                    } header__account-chevron`}
                    aria-hidden="true"
                  ></i>
                </button>

                {isMenuOpen && (
                  <div
                    className="header__menu"
                    id="account-menu"
                    aria-labelledby="account-menu-button"
                  >
                    <Link
                      className="header__menu-item"
                      to="/cuenta"
                      onClick={() => setMenuPath(null)}
                    >
                      <i className="fa-solid fa-user" aria-hidden="true"></i>{' '}
                      {t('header.myAccount')}
                    </Link>
                    <Link
                      className="header__menu-item"
                      to="/preferencias"
                      onClick={() => setMenuPath(null)}
                    >
                      <i className="fa-solid fa-sliders" aria-hidden="true"></i>{' '}
                      {t('header.preferences')}
                    </Link>

                    {isAdmin && (
                      <Link
                        className="header__menu-item"
                        to="/admin"
                        onClick={() => setMenuPath(null)}
                      >
                        <i
                          className="fa-solid fa-user-shield"
                          aria-hidden="true"
                        ></i>{' '}
                        {t('header.admin')}
                      </Link>
                    )}
                    {isSuperadmin && (
                      <Link
                        className="header__menu-item"
                        to="/admin/usuarios"
                        onClick={() => setMenuPath(null)}
                      >
                        <i className="fa-solid fa-users" aria-hidden="true"></i>{' '}
                        {t('header.users')}
                      </Link>
                    )}

                    <hr className="header__menu-separator" />

                    <button
                      type="button"
                      className="header__menu-item header__menu-item--danger"
                      onClick={() => void handleLogout()}
                      disabled={logout.isPending}
                    >
                      <i
                        className="fa-solid fa-right-from-bracket"
                        aria-hidden="true"
                      ></i>{' '}
                      {logout.isPending
                        ? t('header.loggingOut')
                        : t('header.logout')}
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <NavLink to="/login" className={navClass}>
                {t('header.login')}
              </NavLink>
              <NavLink to="/register" className={navClass}>
                {t('header.register')}
              </NavLink>
            </>
          )}
        </nav>
      </div>
    </header>
  )
}
