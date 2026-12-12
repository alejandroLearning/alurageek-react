import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useI18n } from '@/shared/i18n'
import { authErrorMessage } from '../lib/errors'
import { useVerifyEmail } from '../hooks/useAuth'

/**
 * Destino del enlace que llega por correo (`/verificar-email?token=...`).
 *
 * El token se envía a la API por POST y se borra de la barra de direcciones
 * para que no quede en el historial ni se comparta al navegar.
 */
export default function VerifyEmailPage() {
  const { t, language } = useI18n()
  const [params] = useSearchParams()
  const [token] = useState(() => params.get('token') ?? '')
  const verify = useVerifyEmail()
  const started = useRef(false)
  const { mutate } = verify

  useEffect(() => {
    if (started.current || !token) return
    started.current = true
    mutate(token)
  }, [token, mutate])

  useEffect(() => {
    const url = new URL(window.location.href)
    if (!url.searchParams.has('token')) return

    url.searchParams.delete('token')
    window.history.replaceState(
      window.history.state,
      '',
      `${url.pathname}${url.search}${url.hash}`,
    )
  }, [])

  let message: string
  let isError = false

  if (!token) {
    isError = true
    message = t('verify.missingToken')
  } else if (verify.isError) {
    isError = true
    message = authErrorMessage(verify.error, language)
  } else if (verify.isSuccess) {
    message = t('verify.successText')
  } else {
    message = t('verify.checking')
  }

  return (
    <section className="auth-page">
      <div className="auth-card">
        <h2 className="auth-title">{t('verify.title')}</h2>

        <p
          className={isError ? 'auth-error' : 'auth-notice'}
          role={isError ? 'alert' : 'status'}
        >
          {message}
        </p>

        {verify.isSuccess && (
          <p className="auth-text">{t('verify.success')}</p>
        )}

        <div className="account-actions">
          <Link className="auth-submit" to="/cuenta">
            {t('verify.goAccount')}
          </Link>
          <Link className="auth-submit auth-submit--danger" to="/">
            {t('verify.goHome')}
          </Link>
        </div>
      </div>
    </section>
  )
}
