import { createContext } from 'react'
import {
  DEFAULT_PREFERENCES,
  type ItemsPerPage,
  type ResolvedTheme,
  type Theme,
} from './preferences'

export interface PreferencesContextValue {
  theme: Theme
  /** Tema realmente aplicado: `system` ya resuelto a claro u oscuro. */
  resolvedTheme: ResolvedTheme
  itemsPerPage: ItemsPerPage
  setTheme: (theme: Theme) => void
  setItemsPerPage: (itemsPerPage: ItemsPerPage) => void
}

/** Valores por defecto para componentes usados fuera del provider (tests). */
export const PreferencesContext = createContext<PreferencesContextValue>({
  theme: DEFAULT_PREFERENCES.theme,
  resolvedTheme: 'dark',
  itemsPerPage: DEFAULT_PREFERENCES.itemsPerPage,
  setTheme: () => {},
  setItemsPerPage: () => {},
})
