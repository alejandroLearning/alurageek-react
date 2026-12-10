import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'
import type { ReactNode } from 'react'
import { I18nContext, type I18nContextValue } from './context'
import {
  detectLanguage,
  localeOf,
  persistLanguage,
  translate,
  type Language,
  type Translate,
} from './translate'

interface I18nProviderProps {
  children: ReactNode
  /** Solo para tests: fuerza el idioma inicial sin tocar localStorage. */
  initialLanguage?: Language
}

export function I18nProvider({
  children,
  initialLanguage,
}: I18nProviderProps) {
  const [language, setLanguageState] = useState<Language>(
    () => initialLanguage ?? detectLanguage(),
  )

  const setLanguage = useCallback((next: Language) => {
    setLanguageState(next)
    persistLanguage(next)
  }, [])

  const t = useCallback<Translate>(
    (key, vars) => translate(language, key, vars),
    [language],
  )

  useEffect(() => {
    document.documentElement.lang = language
    document.title = translate(language, 'app.title')
  }, [language])

  const value = useMemo<I18nContextValue>(
    () => ({
      language,
      locale: localeOf(language),
      setLanguage,
      t,
    }),
    [language, setLanguage, t],
  )

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}
