import { en } from './translations/en'
import { es, type TranslationKey } from './translations/es'

export type Language = 'es' | 'en'
export type TranslationVars = Record<string, string | number>
export type Translate = (
  key: TranslationKey,
  vars?: TranslationVars,
) => string

export const LANGUAGE_STORAGE_KEY = 'alurageek_lang'

const dictionaries: Record<
  Language,
  Record<TranslationKey, string>
> = { es, en }

/** Traduce sin depender de React; útil en librerías y tests. */
export function translate(
  language: Language,
  key: TranslationKey,
  vars?: TranslationVars,
): string {
  const template = dictionaries[language][key]

  if (!vars) return template

  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = vars[name]
    return value === undefined ? match : String(value)
  })
}

/** Locale de Intl: español genérico o inglés de EE. UU. */
export function localeOf(language: Language): string {
  return language === 'es' ? 'es' : 'en-US'
}

/** Clave con singular real para "1 unidad" / "1 item". */
export function itemCountKey(count: number): TranslationKey {
  return count === 1 ? 'cart.totalItemsOne' : 'cart.totalItemsMany'
}

function readStoredLanguage(): Language | null {
  if (typeof window === 'undefined') return null

  try {
    const stored = window.localStorage.getItem(LANGUAGE_STORAGE_KEY)
    return stored === 'es' || stored === 'en' ? stored : null
  } catch {
    // Navegación privada o almacenamiento bloqueado: usamos el navegador.
    return null
  }
}

/**
 * Idioma inicial: preferencia guardada, después el navegador y, si no hay
 * coincidencia, español. Solo soportamos es/en; cualquier otro idioma cae en es.
 */
export function detectLanguage(): Language {
  const stored = readStoredLanguage()
  if (stored) return stored

  if (typeof navigator === 'undefined') return 'es'

  const browser =
    navigator.languages?.[0] ?? navigator.language ?? ''
  return browser.toLowerCase().startsWith('en') ? 'en' : 'es'
}

export function persistLanguage(language: Language): void {
  if (typeof window === 'undefined') return

  try {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language)
  } catch {
    // Si el navegador bloquea localStorage, el idioma dura solo la sesión.
  }
}

export type { TranslationKey }
