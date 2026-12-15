import { Link } from 'react-router-dom'
import { useI18n } from '@/shared/i18n'

export default function NotFoundPage() {
  const { t } = useI18n()

  return (
    <section className="auth-page">
      <div className="auth-card not-found">
        <span className="not-found__code" aria-hidden="true">
          404
        </span>
        <span className="not-found__icon" aria-hidden="true">
          <i className="fa-solid fa-ghost"></i>
        </span>
        <h2 className="auth-title">{t('notFound.title')}</h2>
        <p className="auth-text">{t('notFound.text')}</p>
        <Link className="auth-submit not-found__cta" to="/">
          <i className="fa-solid fa-house" aria-hidden="true"></i>{' '}
          {t('common.backHome')}
        </Link>
      </div>
    </section>
  )
}
