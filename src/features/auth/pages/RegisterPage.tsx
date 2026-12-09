import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { registerInputSchema } from '@shared/auth'
import AuthField from '../components/AuthField'
import OAuthButtons from '../components/OAuthButtons'
import { useRegister } from '../hooks/useAuth'
import { authErrorMessage, fieldErrorsOf } from '../lib/errors'

export default function RegisterPage() {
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
      : fieldErrorsOf(parsed.error)

    if (password !== confirmPassword) {
      errors.confirmPassword = 'Las contraseñas no coinciden.'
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
        <h2 className="auth-title">Crear cuenta</h2>
        <p className="auth-text">
          Solo necesitas un email y una contraseña de al menos 12 caracteres.
        </p>

        <OAuthButtons redirect="/cuenta" />

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <AuthField
            id="register-email"
            label="Email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={setEmail}
            error={fieldErrors.email}
            disabled={register.isPending}
          />

          <AuthField
            id="register-password"
            label="Contraseña"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={setPassword}
            error={fieldErrors.password}
            hint="Mínimo 12 caracteres."
            disabled={register.isPending}
          />

          <AuthField
            id="register-confirm"
            label="Repite la contraseña"
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={setConfirmPassword}
            error={fieldErrors.confirmPassword}
            disabled={register.isPending}
          />

          {register.isError && (
            <p className="auth-error" role="alert">
              {authErrorMessage(register.error)}
            </p>
          )}

          {needsLogin && (
            <p className="auth-notice" role="status">
              No se pudo iniciar sesión automáticamente. Si ya tenías una
              cuenta, entra desde{' '}
              <Link to="/login">Ingresar</Link> con tu contraseña.
            </p>
          )}

          <button
            type="submit"
            className="auth-submit"
            disabled={register.isPending}
          >
            {register.isPending ? 'Creando cuenta…' : 'Crear cuenta'}
          </button>
        </form>

        <p className="auth-switch">
          ¿Ya tienes cuenta? <Link to="/login">Ingresar</Link>
        </p>
      </div>
    </section>
  )
}
