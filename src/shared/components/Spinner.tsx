import LordIcon from './LordIcon'
import { useI18n } from '@/shared/i18n'

interface SpinnerProps {
  label?: string
}

// Indicador de carga: se muestra mientras llegan los datos de la API.
export default function Spinner({ label }: SpinnerProps) {
  const { t } = useI18n()
  const text = label ?? t('common.loadingProducts')

  return (
    <div className="loading-spinner" role="status" aria-label={text}>
      <LordIcon
        src="https://cdn.lordicon.com/jxhgzthg.json"
        trigger="loop"
        stroke="bold"
        state="loop-cycle"
        colors="primary:#a866ee,secondary:#86c716"
        size={90}
      />
    </div>
  )
}
