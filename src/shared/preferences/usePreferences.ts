import { useContext } from 'react'
import {
  PreferencesContext,
  type PreferencesContextValue,
} from './context'

/** Tema, productos por página y acciones para cambiarlos. */
export function usePreferences(): PreferencesContextValue {
  return useContext(PreferencesContext)
}
