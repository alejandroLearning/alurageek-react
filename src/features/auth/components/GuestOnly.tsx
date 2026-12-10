import { Navigate, Outlet } from 'react-router-dom'
import PageLoader from '@/shared/components/PageLoader'
import { useI18n } from '@/shared/i18n'
import { useSession } from '../hooks/useAuth'

/** Rutas de login/registro: si ya hay sesión, se va directo a la cuenta. */
export default function GuestOnly() {
  const { data: user, isPending } = useSession()
  const { t } = useI18n()

  if (isPending) {
    return <PageLoader label={t('guard.checkingSession')} />
  }

  if (user) {
    return <Navigate to="/cuenta" replace />
  }

  return <Outlet />
}
