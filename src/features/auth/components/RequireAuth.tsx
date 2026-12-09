import { Navigate, Outlet, useLocation } from 'react-router-dom'
import PageLoader from '@/shared/components/PageLoader'
import { useSession } from '../hooks/useAuth'

/**
 * Envuelve las rutas privadas. Mientras se comprueba la sesión muestra un
 * spinner; si no hay usuario, redirige a /login guardando la ruta de origen.
 */
export default function RequireAuth() {
  const { data: user, isPending, isError, refetch } = useSession()
  const location = useLocation()

  if (isPending) {
    return <PageLoader label="Comprobando tu sesión…" />
  }

  if (isError) {
    return (
      <section className="auth-page">
        <div className="auth-card">
          <h2 className="auth-title">No se pudo comprobar la sesión</h2>
          <p className="auth-text">
            Puede que la API esté despertando. Inténtalo de nuevo en unos
            segundos.
          </p>
          <button
            type="button"
            className="auth-submit"
            onClick={() => void refetch()}
          >
            Reintentar
          </button>
        </div>
      </section>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  return <Outlet />
}
