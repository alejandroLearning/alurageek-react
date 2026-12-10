import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useLogout, useSession } from '@/features/auth/hooks/useAuth'
import { publicAsset } from '@/shared/config'

function navClass({ isActive }: { isActive: boolean }): string {
  return isActive ? 'header__link header__link--active' : 'header__link'
}

export default function Header() {
  const { data: user, isPending } = useSession()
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
        <Link className="header__brand" to="/" aria-label="AluraGeek, ir al inicio">
          <img
            className="product-header__img"
            src={publicAsset('img/hearts.svg')}
            alt=""
            loading="lazy"
          />
          {/* El texto "ALURA_GEEK" lo escribe la animación de title.css. */}
          <h1 className="product-header__title" id="myTitle" aria-label="ALURA_GEEK"></h1>
        </Link>

        <nav className="header__nav" aria-label="Cuenta">
          {isPending ? (
            <span className="header__status" role="status">
              Cargando…
            </span>
          ) : user ? (
            <>
              {(user.role === 'admin' || user.role === 'superadmin') && (
                <NavLink to="/admin" className={navClass}>
                  Administración
                </NavLink>
              )}
              {user.role === 'superadmin' && (
                <NavLink to="/admin/usuarios" className={navClass}>
                  Usuarios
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
                {logout.isPending ? 'Saliendo…' : 'Salir'}
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className={navClass}>
                Ingresar
              </NavLink>
              <NavLink to="/register" className={navClass}>
                Crear cuenta
              </NavLink>
            </>
          )}
        </nav>
      </div>
    </header>
  )
}
