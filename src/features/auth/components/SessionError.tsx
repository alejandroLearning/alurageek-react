import { useI18n } from '@/shared/i18n'

interface SessionErrorProps {
  onRetry: () => void
}

/** Error al comprobar la sesión (API dormida, red caída...). */
export default function SessionError({ onRetry }: SessionErrorProps) {
  const { t } = useI18n()

  return (
    <section className="auth-page">
      <div className="auth-card">
        <h2 className="auth-title">{t('guard.sessionErrorTitle')}</h2>
        <p className="auth-text">{t('guard.sessionErrorText')}</p>
        <button type="button" className="auth-submit" onClick={onRetry}>
          {t('common.retry')}
        </button>
      </div>
    </section>
  )
}
