import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import {
  PreferencesContext,
  type PreferencesContextValue,
} from './context'
import {
  persistPreferences,
  readPreferences,
  resolveTheme,
  systemPrefersLight,
  type ItemsPerPage,
  type Preferences,
  type Theme,
} from './preferences'

interface PreferencesProviderProps {
  children: ReactNode
  /** Solo para tests: fuerza valores iniciales sin leer localStorage. */
  initialPreferences?: Preferences
}

export function PreferencesProvider({
  children,
  initialPreferences,
}: PreferencesProviderProps) {
  const [preferences, setPreferences] = useState<Preferences>(
    () => initialPreferences ?? readPreferences(),
  )
  const [prefersLight, setPrefersLight] = useState(systemPrefersLight)

  // Si el usuario elige "sistema", reaccionamos a los cambios del navegador.
  useEffect(() => {
    if (
      typeof window === 'undefined' ||
      typeof window.matchMedia !== 'function'
    ) {
      return
    }

    const query = window.matchMedia('(prefers-color-scheme: light)')
    const update = () => setPrefersLight(query.matches)

    update()
    query.addEventListener('change', update)

    return () => query.removeEventListener('change', update)
  }, [])

  const resolvedTheme = resolveTheme(preferences.theme, prefersLight)

  useEffect(() => {
    document.documentElement.dataset.theme = resolvedTheme
    document.documentElement.style.colorScheme = resolvedTheme
  }, [resolvedTheme])

  useEffect(() => {
    persistPreferences(preferences)
  }, [preferences])

  const setTheme = useCallback((theme: Theme) => {
    setPreferences((current) => ({ ...current, theme }))
  }, [])

  const setItemsPerPage = useCallback((itemsPerPage: ItemsPerPage) => {
    setPreferences((current) => ({ ...current, itemsPerPage }))
  }, [])

  const value = useMemo<PreferencesContextValue>(
    () => ({
      theme: preferences.theme,
      resolvedTheme,
      itemsPerPage: preferences.itemsPerPage,
      setTheme,
      setItemsPerPage,
    }),
    [
      preferences.theme,
      preferences.itemsPerPage,
      resolvedTheme,
      setItemsPerPage,
      setTheme,
    ],
  )

  return (
    <PreferencesContext.Provider value={value}>
      {children}
    </PreferencesContext.Provider>
  )
}
