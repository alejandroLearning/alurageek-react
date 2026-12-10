import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { registerInputSchema } from '@shared/auth'
import { useI18n } from '@/shared/i18n'
import AuthField from '../components/AuthField'
import OAuthButtons from '../components/OAuthButtons'
import { useRegister } from '../hooks/useAuth'
import { authErrorMessage, fieldErrorsOf } from '../lib/errors'

export default function RegisterPage() {
  const { t, language } = useI18n()
  const navigate = useNavigate()
  const register = useRegister()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [needsLogin, setNeedsLogin] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const parsed = registerInputSchema.safeParse({ email, password })
    const errors: Record<string, string> = parsed.success
      ? {}
      : fieldErrorsOf(parsed.error, language)

    if (password !== confirmPassword) {
      errors.confirmPassword = t('auth.passwordMismatch')
    }

    if (!parsed.success || Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }

    setFieldErrors({})
    setNeedsLogin(false)

    try {
      const user = await register.mutateAsync(parsed.data)

      if (user) {
        navigate('/cuenta', { replace: true })
      } else {
        // El backend responde igual para email nuevo y existente.
        setNeedsLogin(true)
      }
    } catch {
      // El error se muestra desde el estado de la mutación.
    }
  }

  return (
    <section className="auth-page">
      <div className="auth-card">
        <h2 className="auth-title">{t('auth.registerTitle')}</h2>
        <p className="auth-text">{t('auth.registerText')}</p>

        <OAuthButtons redirect="/cuenta" />

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <AuthField
            id="register-email"
            label={t('common.email')}
            type="email"
            autoComplete="email"
            value={email}
            onChange={setEmail}
            error={fieldErrors.email}
            disabled={register.isPending}
          />

          <AuthField
            id="register-password"
            label={t('common.password')}
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={setPassword}
            error={fieldErrors.password}
            hint={t('auth.passwordHint')}
            disabled={register.isPending}
          />

          <AuthField
            id="register-confirm"
            label={t('auth.confirmPassword')}
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={setConfirmPassword}
            error={fieldErrors.confirmPassword}
            disabled={register.isPending}
          />

          {register.isError && (
            <p className="auth-error" role="alert">
              {authErrorMessage(register.error, language)}
            </p>
          )}

          {needsLogin && (
            <p className="auth-notice" role="status">
              {t('auth.registerNoticeBefore')}{' '}
              <Link to="/login">{t('auth.loginSubmit')}</Link>{' '}
              {t('auth.registerNoticeAfter')}
            </p>
          )}

          <button
            type="submit"
            className="auth-submit"
            disabled={register.isPending}
          >
            {register.isPending
              ? t('auth.registerSubmitting')
              : t('auth.registerSubmit')}
          </button>
        </form>

        <p className="auth-switch">
          {t('auth.haveAccount')}{' '}
          <Link to="/login">{t('auth.loginSubmit')}</Link>
        </p>
      </div>
    </section>
  )
}
