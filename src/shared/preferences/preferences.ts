/** Tema elegido por el usuario. `system` sigue la preferencia del navegador. */
export type Theme = 'system' | 'light' | 'dark'
export type ResolvedTheme = Exclude<Theme, 'system'>

export const ITEMS_PER_PAGE_OPTIONS = [6, 12, 24] as const
export const DEFAULT_ITEMS_PER_PAGE = 6
export type ItemsPerPage = (typeof ITEMS_PER_PAGE_OPTIONS)[number]

export const PREFERENCES_STORAGE_KEY = 'alurageek_prefs'

export interface Preferences {
  theme: Theme
  itemsPerPage: ItemsPerPage
}

export const DEFAULT_PREFERENCES: Preferences = {
  theme: 'system',
  itemsPerPage: DEFAULT_ITEMS_PER_PAGE,
}

function isTheme(value: unknown): value is Theme {
  return value === 'system' || value === 'light' || value === 'dark'
}

function isItemsPerPage(value: unknown): value is ItemsPerPage {
  return ITEMS_PER_PAGE_OPTIONS.includes(value as ItemsPerPage)
}

/** Descarta valores corruptos o de versiones anteriores del formato. */
export function sanitizePreferences(value: unknown): Preferences {
  if (!value || typeof value !== 'object') return DEFAULT_PREFERENCES

  const candidate = value as Partial<Preferences>

  return {
    theme: isTheme(candidate.theme) ? candidate.theme : DEFAULT_PREFERENCES.theme,
    itemsPerPage: isItemsPerPage(candidate.itemsPerPage)
      ? candidate.itemsPerPage
      : DEFAULT_PREFERENCES.itemsPerPage,
  }
}

export function readPreferences(): Preferences {
  if (typeof window === 'undefined') return DEFAULT_PREFERENCES

  try {
    const raw = window.localStorage.getItem(PREFERENCES_STORAGE_KEY)
    if (!raw) return DEFAULT_PREFERENCES
    return sanitizePreferences(JSON.parse(raw))
  } catch {
    // JSON inválido o almacenamiento bloqueado: usamos los valores por defecto.
    return DEFAULT_PREFERENCES
  }
}

export function persistPreferences(preferences: Preferences): void {
  if (typeof window === 'undefined') return

  try {
    window.localStorage.setItem(
      PREFERENCES_STORAGE_KEY,
      JSON.stringify(preferences),
    )
  } catch {
    // Navegación privada o almacenamiento lleno: la preferencia dura la sesión.
  }
}

/** true si el sistema pide un tema claro. En navegadores sin matchMedia, oscuro. */
export function systemPrefersLight(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false
  }

  return window.matchMedia('(prefers-color-scheme: light)').matches
}

export function resolveTheme(
  theme: Theme,
  prefersLight: boolean,
): ResolvedTheme {
  if (theme === 'system') return prefersLight ? 'light' : 'dark'
  return theme
}
