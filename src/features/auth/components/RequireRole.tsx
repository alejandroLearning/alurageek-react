import type { UserRole } from '@shared/auth'
import { Link, Navigate, Outlet, useLocation } from 'react-router-dom'
import PageLoader from '@/shared/components/PageLoader'
import { useI18n } from '@/shared/i18n'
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
  const { t } = useI18n()
  const location = useLocation()

  if (isPending) {
    return <PageLoader label={t('guard.checkingSession')} />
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
          <h2 className="auth-title">{t('guard.restrictedTitle')}</h2>
          <p className="auth-text">{t('guard.restrictedText')}</p>
          <Link className="auth-back" to="/">
            {t('common.backCatalog')}
          </Link>
        </div>
      </section>
    )
  }

  return <Outlet />
}
