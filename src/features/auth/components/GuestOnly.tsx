import { Navigate, Outlet } from 'react-router-dom'
import PageLoader from '@/shared/components/PageLoader'
import { useI18n } from '@/shared/i18n'
import { useSession } from '../hooks/useAuth'

/** Rutas de login/registro: si ya hay sesión, se va a su pantalla principal. */
export default function GuestOnly() {
  const { data: user, isPending } = useSession()
  const { t } = useI18n()

  if (isPending) {
    return <PageLoader label={t('guard.checkingSession')} />
  }

  if (user) {
    const destination =
      user.role === 'admin' || user.role === 'superadmin'
        ? '/admin'
        : '/cuenta'

    return <Navigate to={destination} replace />
  }

  return <Outlet />
}
