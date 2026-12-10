import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  DEFAULT_PREFERENCES,
  PREFERENCES_STORAGE_KEY,
  persistPreferences,
  readPreferences,
  resolveTheme,
  sanitizePreferences,
  systemPrefersLight,
} from './preferences'

beforeEach(() => {
  window.localStorage.removeItem(PREFERENCES_STORAGE_KEY)
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('preferences', () => {
  it('usa los valores por defecto con datos inválidos', () => {
    expect(sanitizePreferences(null)).toEqual(DEFAULT_PREFERENCES)
    expect(sanitizePreferences('otra cosa')).toEqual(DEFAULT_PREFERENCES)
    expect(sanitizePreferences({ theme: 'neón', itemsPerPage: 7 })).toEqual(
      DEFAULT_PREFERENCES,
    )
  })

  it('conserva los valores válidos y corrige los que no lo son', () => {
    expect(sanitizePreferences({ theme: 'light', itemsPerPage: 12 })).toEqual({
      theme: 'light',
      itemsPerPage: 12,
    })
    expect(sanitizePreferences({ theme: 'dark' })).toEqual({
      theme: 'dark',
      itemsPerPage: DEFAULT_PREFERENCES.itemsPerPage,
    })
  })

  it('guarda y recupera las preferencias', () => {
    persistPreferences({ theme: 'light', itemsPerPage: 24 })

    expect(readPreferences()).toEqual({ theme: 'light', itemsPerPage: 24 })
  })

  it('vuelve a los valores por defecto si el JSON está corrupto', () => {
    window.localStorage.setItem(PREFERENCES_STORAGE_KEY, '{no-es-json')

    expect(readPreferences()).toEqual(DEFAULT_PREFERENCES)
  })

  it('resuelve el tema del sistema según el navegador', () => {
    expect(resolveTheme('system', true)).toBe('light')
    expect(resolveTheme('system', false)).toBe('dark')
    expect(resolveTheme('light', false)).toBe('light')
    expect(resolveTheme('dark', true)).toBe('dark')
  })

  it('detecta la preferencia del sistema con matchMedia', () => {
    vi.stubGlobal('matchMedia', () =>
      ({ matches: true }) as MediaQueryList,
    )

    expect(systemPrefersLight()).toBe(true)
  })

  it('asume oscuro si matchMedia no existe', () => {
    vi.stubGlobal('matchMedia', undefined)

    expect(systemPrefersLight()).toBe(false)
  })
})
