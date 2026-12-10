import { createContext } from 'react'
import { translate, type Language, type Translate } from './translate'

export interface I18nContextValue {
  language: Language
  /** Locale listo para `Intl` (es o en-US). */
  locale: string
  setLanguage: (language: Language) => void
  t: Translate
}

/** Contexto por defecto: español, para que los componentes sueltos funcionen. */
export const I18nContext = createContext<I18nContextValue>({
  language: 'es',
  locale: 'es',
  setLanguage: () => {},
  t: (key, vars) => translate('es', key, vars),
})
