import { useContext } from 'react'
import { I18nContext, type I18nContextValue } from './context'

/** Acceso al idioma activo, su locale de Intl y la función de traducción. */
export function useI18n(): I18nContextValue {
  return useContext(I18nContext)
}
