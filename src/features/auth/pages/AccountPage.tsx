import type { ReactNode } from 'react'
import type { UserRole } from '@shared/auth'
import { Navigate, useNavigate } from 'react-router-dom'
import { authErrorMessage } from '../lib/errors'
import { useLogout, useLogoutAll, useSession } from '../hooks/useAuth'

const ROLE_LABELS: Record<UserRole, string> = {
  user: 'Cliente',
  admin: 'Administrador',
  superadmin: 'Superusuario',
}

function formatDate(isoDate: string): string {
  return new Intl.DateTimeFormat('es', { dateStyle: 'long' }).format(
    new Date(isoDate),
  )
}

export default function AccountPage() {
  const { data: user } = useSession()
  const logout = useLogout()
  const logoutAll = useLogoutAll()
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
        <h2 className="auth-title">Mi cuenta</h2>

        <dl className="account-list">
          <div>
            <dt>Email</dt>
            <dd>{user.email}</dd>
          </div>
          <div>
            <dt>Rol</dt>
            <dd>{ROLE_LABELS[user.role]}</dd>
          </div>
          <div>
            <dt>Miembro desde</dt>
            <dd>{formatDate(user.createdAt)}</dd>
          </div>
        </dl>

        {error && (
          <p className="auth-error" role="alert">
            {authErrorMessage(error)}
          </p>
        )}

        <div className="account-actions">
          <Button
            className="auth-submit"
            disabled={isPending}
            onClick={() => void run(() => logout.mutateAsync())}
          >
            {logout.isPending ? 'Saliendo…' : 'Cerrar sesión'}
          </Button>

          <Button
            className="auth-submit auth-submit--danger"
            disabled={isPending}
            onClick={() => void run(() => logoutAll.mutateAsync())}
          >
            {logoutAll.isPending
              ? 'Cerrando sesiones…'
              : 'Cerrar todas las sesiones'}
          </Button>
        </div>

        <p className="auth-switch">
          Cerrar todas las sesiones invalida también las de otros dispositivos.
        </p>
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
