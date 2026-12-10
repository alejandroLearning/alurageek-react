import { useI18n } from '@/shared/i18n'

/**
 * Selector ES/EN. Se muestran dos botones con `aria-pressed` para que el
 * idioma activo sea evidente también para lectores de pantalla.
 */
export default function LanguageToggle() {
  const { language, setLanguage, t } = useI18n()

  return (
    <div className="language-toggle" role="group" aria-label={t('language.label')}>
      <button
        type="button"
        className="language-toggle__option"
        aria-pressed={language === 'es'}
        title={t('language.es')}
        onClick={() => setLanguage('es')}
      >
        ES
      </button>
      <button
        type="button"
        className="language-toggle__option"
        aria-pressed={language === 'en'}
        title={t('language.en')}
        onClick={() => setLanguage('en')}
      >
        EN
      </button>
    </div>
  )
}
