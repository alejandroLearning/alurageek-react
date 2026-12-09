import { Navigate, Outlet } from 'react-router-dom'
import PageLoader from '@/shared/components/PageLoader'
import { useSession } from '../hooks/useAuth'

/** Rutas de login/registro: si ya hay sesión, se va directo a la cuenta. */
export default function GuestOnly() {
  const { data: user, isPending } = useSession()

  if (isPending) {
    return <PageLoader label="Comprobando tu sesión…" />
  }

  if (user) {
    return <Navigate to="/cuenta" replace />
  }

  return <Outlet />
}
