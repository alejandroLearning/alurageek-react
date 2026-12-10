import type { UserRole } from '@shared/auth'
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom'
import PageLoader from '@/shared/components/PageLoader'
import { useSession } from '../hooks/useAuth'
import SessionError from './SessionError'

interface RequireRoleProps {
  /** Roles con permiso para entrar. La jerarquía ya la aplica el backend. */
  allow: UserRole[]
}

/**
 * Como `RequireAuth`, pero además exige uno de los roles indicados.
 *
 * La comprobación del cliente es solo de experiencia de usuario: la API vuelve
 * a validar el rol en cada petición de escritura.
 */
export default function RequireRole({ allow }: RequireRoleProps) {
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

  if (!allow.includes(user.role)) {
    return (
      <section className="auth-page">
        <div className="auth-card">
          <h2 className="auth-title">Acceso restringido</h2>
          <p className="auth-text">
            Tu cuenta no tiene permisos para entrar en esta sección.
          </p>
          <Link className="auth-back" to="/">
            Volver al catálogo
          </Link>
        </div>
      </section>
    )
  }

  return <Outlet />
}
