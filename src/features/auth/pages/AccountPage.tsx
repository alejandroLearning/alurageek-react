import type { ReactNode } from 'react'
import type { UserRole } from '@shared/auth'
import { Navigate, Link, useNavigate } from 'react-router-dom'
import { useI18n } from '@/shared/i18n'
import { authErrorMessage } from '../lib/errors'
import {
  useLogout,
  useLogoutAll,
  useResendVerification,
  useSession,
} from '../hooks/useAuth'

const ROLE_KEYS: Record<
  UserRole,
  'roles.user' | 'roles.admin' | 'roles.superadmin'
> = {
  user: 'roles.user',
  admin: 'roles.admin',
  superadmin: 'roles.superadmin',
}

function formatDate(isoDate: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(
    new Date(isoDate),
  )
}

export default function AccountPage() {
  const { t, language, locale } = useI18n()
  const { data: user } = useSession()
  const logout = useLogout()
  const logoutAll = useLogoutAll()
  const resend = useResendVerification()
  const navigate = useNavigate()

  const isPending = logout.isPending || logoutAll.isPending
  const error = logout.error ?? logoutAll.error

  if (!user) return <Navigate to="/login" replace />

  async function run(action: () => Promise<void>) {
    try {
      await action()
      navigate('/', { replace: true })
    } catch {
      // El error se muestra desde el estado de la mutación.
    }
  }

  return (
    <section className="auth-page">
      <div className="auth-card account-card">
        <h2 className="auth-title">{t('account.title')}</h2>

        <dl className="account-list">
          <div>
            <dt>{t('common.email')}</dt>
            <dd>{user.email}</dd>
          </div>
          <div>
            <dt>{t('common.role')}</dt>
            <dd>{t(ROLE_KEYS[user.role])}</dd>
          </div>
          <div>
            <dt>{t('common.memberSince')}</dt>
            <dd>{formatDate(user.createdAt, locale)}</dd>
          </div>
          <div>
            <dt>{t('account.emailStatus')}</dt>
            <dd>
              {user.emailVerified
                ? t('account.emailVerified')
                : t('account.emailUnverified')}
            </dd>
          </div>
        </dl>

        {!user.emailVerified && (
          <div className="account-verify">
            <p className="auth-notice">{t('account.verifyHint')}</p>

            {resend.isSuccess && (
              <p className="auth-notice" role="status">
                {t('account.resendSent')}
              </p>
            )}

            {resend.isError && (
              <p className="auth-error" role="alert">
                {authErrorMessage(resend.error, language)}
              </p>
            )}

            <Button
              className="auth-submit"
              disabled={resend.isPending}
              onClick={() => resend.mutate()}
            >
              {resend.isPending
                ? t('account.resendingVerification')
                : t('account.resendVerification')}
            </Button>
          </div>
        )}

        {error && (
          <p className="auth-error" role="alert">
            {authErrorMessage(error, language)}
          </p>
        )}

        <p className="auth-switch">
          <Link to="/pedidos">{t('orders.title')}</Link>
        </p>

        <div className="account-actions">
          <Button
            className="auth-submit"
            disabled={isPending}
            onClick={() => void run(() => logout.mutateAsync())}
          >
            {logout.isPending
              ? t('account.loggingOut')
              : t('account.logout')}
          </Button>

          <Button
            className="auth-submit auth-submit--danger"
            disabled={isPending}
            onClick={() => void run(() => logoutAll.mutateAsync())}
          >
            {logoutAll.isPending
              ? t('account.loggingOutAll')
              : t('account.logoutAll')}
          </Button>
        </div>

        <p className="auth-switch">{t('account.logoutAllHint')}</p>
      </div>
    </section>
  )
}

interface ButtonProps {
  children: ReactNode
  className: string
  disabled: boolean
  onClick: () => void
}

function Button({ children, className, disabled, onClick }: ButtonProps) {
  return (
    <button type="button" className={className} disabled={disabled} onClick={onClick}>
      {children}
    </button>
  )
}
