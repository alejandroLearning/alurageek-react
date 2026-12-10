import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useLogout, useSession } from '@/features/auth/hooks/useAuth'
import { useCartStore } from '@/features/cart'
import LanguageToggle from '@/shared/components/LanguageToggle'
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

  async function handleLogout() {
    try {
      await logout.mutateAsync()
    } finally {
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
          <NavLink to="/preferencias" className={navClass}>
            <i className="fa-solid fa-sliders" aria-hidden="true"></i>{' '}
            {t('header.preferences')}
          </NavLink>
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
              {(user.role === 'admin' || user.role === 'superadmin') && (
                <NavLink to="/admin" className={navClass}>
                  {t('header.admin')}
                </NavLink>
              )}
              {user.role === 'superadmin' && (
                <NavLink to="/admin/usuarios" className={navClass}>
                  {t('header.users')}
                </NavLink>
              )}
              <Link className="header__user" to="/cuenta" title={user.email}>
                {user.email}
              </Link>
              <button
                type="button"
                className="header__button"
                onClick={() => void handleLogout()}
                disabled={logout.isPending}
              >
                {logout.isPending
                  ? t('header.loggingOut')
                  : t('header.logout')}
              </button>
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
