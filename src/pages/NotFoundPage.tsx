import { Link } from 'react-router-dom'
import { useI18n } from '@/shared/i18n'

export default function NotFoundPage() {
  const { t } = useI18n()

  return (
    <section className="auth-page">
      <div className="auth-card">
        <h2 className="auth-title">{t('notFound.title')}</h2>
        <p className="auth-text">{t('notFound.text')}</p>
        <Link className="auth-back" to="/">
          {t('common.backHome')}
        </Link>
      </div>
    </section>
  )
}
