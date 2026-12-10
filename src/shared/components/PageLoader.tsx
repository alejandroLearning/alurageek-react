import Spinner from './Spinner'
import { useI18n } from '@/shared/i18n'

interface PageLoaderProps {
  label?: string
}

/** Pantalla de espera mientras se confirma la sesión o llegan datos. */
export default function PageLoader({ label }: PageLoaderProps) {
  const { t } = useI18n()
  const text = label ?? t('common.loading')

  return (
    <div className="page-loader">
      <Spinner label={text} />
      <p>{text}</p>
    </div>
  )
}
