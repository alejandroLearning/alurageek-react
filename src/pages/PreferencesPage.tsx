import {
  ITEMS_PER_PAGE_OPTIONS,
  usePreferences,
  type Theme,
} from '@/shared/preferences'
import { useI18n } from '@/shared/i18n'
import type { Language, TranslationKey } from '@/shared/i18n'

/** Los nombres de idioma se muestran siempre en su propio idioma. */
const LANGUAGE_OPTIONS: ReadonlyArray<{
  value: Language
  label: TranslationKey
}> = [
  { value: 'es', label: 'preferences.languageSpanish' },
  { value: 'en', label: 'preferences.languageEnglish' },
]

const THEME_OPTIONS: ReadonlyArray<{
  value: Theme
  label: TranslationKey
  hint?: TranslationKey
}> = [
  { value: 'system', label: 'preferences.themeSystem', hint: 'preferences.themeSystemHint' },
  { value: 'light', label: 'preferences.themeLight' },
  { value: 'dark', label: 'preferences.themeDark' },
]

/**
 * Preferencias de apariencia y paginación. Se guardan en localStorage, así que
 * no hace falta una cuenta ni un botón de guardar.
 */
export default function PreferencesPage() {
  const { t, language, setLanguage } = useI18n()
  const { theme, setTheme, itemsPerPage, setItemsPerPage } = usePreferences()

  return (
    <section className="auth-page">
      <div className="auth-card preferences-card">
        <h2 className="auth-title">{t('preferences.title')}</h2>
        <p className="auth-text">{t('preferences.text')}</p>

        <fieldset className="preferences-group">
          <legend>{t('preferences.language')}</legend>
          <div className="preferences-options">
            {LANGUAGE_OPTIONS.map((option) => (
              <label key={option.value} className="preferences-option">
                <input
                  type="radio"
                  name="language"
                  value={option.value}
                  checked={language === option.value}
                  onChange={() => setLanguage(option.value)}
                />
                <span>
                  <strong>{t(option.label)}</strong>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="preferences-group">
          <legend>{t('preferences.theme')}</legend>
          <div className="preferences-options">
            {THEME_OPTIONS.map((option) => (
              <label key={option.value} className="preferences-option">
                <input
                  type="radio"
                  name="theme"
                  value={option.value}
                  checked={theme === option.value}
                  onChange={() => setTheme(option.value)}
                />
                <span>
                  <strong>{t(option.label)}</strong>
                  {option.hint && <small>{t(option.hint)}</small>}
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="preferences-group">
          <legend>{t('preferences.itemsPerPage')}</legend>
          <div className="preferences-options">
            {ITEMS_PER_PAGE_OPTIONS.map((option) => (
              <label key={option} className="preferences-option">
                <input
                  type="radio"
                  name="items-per-page"
                  value={option}
                  checked={itemsPerPage === option}
                  onChange={() => setItemsPerPage(option)}
                />
                <span>
                  <strong>{t('preferences.itemsOption', { count: option })}</strong>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <p className="preferences-note">{t('preferences.autoSave')}</p>
      </div>
    </section>
  )
}
