import { useState } from 'react'
import type { FormEvent } from 'react'
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from 'react-router-dom'
import { loginInputSchema } from '@shared/auth'
import type { AuthUserDto } from '@shared/auth'
import { useI18n } from '@/shared/i18n'
import AuthField from '../components/AuthField'
import OAuthButtons from '../components/OAuthButtons'
import { useLogin } from '../hooks/useAuth'
import { authErrorMessage, fieldErrorsOf, oauthErrorMessage } from '../lib/errors'

interface LocationState {
  from?: { pathname?: string }
}

function isAdminPath(path: string): boolean {
  return path === '/admin' || path.startsWith('/admin/')
}

/**
 * Tras entrar, el administrador aterriza siempre en su panel (salvo que ya
 * viniera de una ruta de administración). El cliente vuelve a la ruta de origen
 * o al catálogo; si intentó abrir `/admin`, termina en el catálogo y no en un
 * 403 tras el login.
 */
function destinationAfterLogin(
  user: AuthUserDto,
  from: string | undefined,
): string {
  const target =
    from && from.startsWith('/') && !from.startsWith('//') ? from : undefined
  const isAdmin = user.role === 'admin' || user.role === 'superadmin'

  if (isAdmin) return target && isAdminPath(target) ? target : '/admin'

  if (target && isAdminPath(target)) return '/'

  return target ?? '/'
}

export default function LoginPage() {
  const { t, language } = useI18n()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const login = useLogin()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const from = (location.state as LocationState | null)?.from?.pathname
  const destination =
    from && from.startsWith('/') && !from.startsWith('//') ? from : '/'

  const oauthError =
    searchParams.get('oauth') === 'error'
      ? oauthErrorMessage(searchParams.get('reason'), language)
      : null

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const parsed = loginInputSchema.safeParse({ email, password })

    if (!parsed.success) {
      setFieldErrors(fieldErrorsOf(parsed.error))
      return
    }

    setFieldErrors({})

    try {
      const user = await login.mutateAsync(parsed.data)
      navigate(destinationAfterLogin(user, from), { replace: true })
    } catch {
      // El error se muestra desde el estado de la mutación.
    }
  }

  return (
    <section className="auth-page">
      <div className="auth-card">
        <h2 className="auth-title">{t('auth.loginTitle')}</h2>
        <p className="auth-text">{t('auth.loginText')}</p>

        {oauthError && (
          <p className="auth-error auth-error--oauth" role="alert">
            {oauthError}
          </p>
        )}

        <OAuthButtons redirect={destination} />

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <AuthField
            id="login-email"
            label={t('common.email')}
            type="email"
            autoComplete="email"
            value={email}
            onChange={setEmail}
            error={fieldErrors.email}
            disabled={login.isPending}
          />

          <AuthField
            id="login-password"
            label={t('common.password')}
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={setPassword}
            error={fieldErrors.password}
            disabled={login.isPending}
          />

          {login.isError && (
            <p className="auth-error" role="alert">
              {authErrorMessage(login.error, language)}
            </p>
          )}

          <button
            type="submit"
            className="auth-submit"
            disabled={login.isPending}
          >
            {login.isPending
              ? t('auth.loginSubmitting')
              : t('auth.loginSubmit')}
          </button>
        </form>

        <p className="auth-switch">
          {t('auth.noAccount')}{' '}
          <Link to="/register">{t('auth.createAccountLink')}</Link>
        </p>
      </div>
    </section>
  )
}
