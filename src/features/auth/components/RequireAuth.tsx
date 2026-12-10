import { Navigate, Outlet, useLocation } from 'react-router-dom'
import PageLoader from '@/shared/components/PageLoader'
import { useSession } from '../hooks/useAuth'
import SessionError from './SessionError'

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
    return <SessionError onRetry={() => void refetch()} />
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  return <Outlet />
}
