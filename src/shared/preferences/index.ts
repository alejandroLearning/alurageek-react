export { PreferencesProvider } from './PreferencesProvider'
export { usePreferences } from './usePreferences'
export type { PreferencesContextValue } from './context'
export {
  DEFAULT_ITEMS_PER_PAGE,
  DEFAULT_PREFERENCES,
  ITEMS_PER_PAGE_OPTIONS,
  PREFERENCES_STORAGE_KEY,
  persistPreferences,
  readPreferences,
  resolveTheme,
  sanitizePreferences,
  systemPrefersLight,
  type ItemsPerPage,
  type Preferences,
  type ResolvedTheme,
  type Theme,
} from './preferences'
