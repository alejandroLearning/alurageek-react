// Configuración global de los tests.
// - jest-dom añade matchers como toBeInTheDocument() / toBeDisabled().
// - La limpieza manual es necesaria porque no usamos `globals: true`.
import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach } from 'vitest'
import { LANGUAGE_STORAGE_KEY } from '@/shared/i18n'
import { PREFERENCES_STORAGE_KEY } from '@/shared/preferences'

// SweetAlert2 consulta matchMedia para sus animaciones y jsdom no lo trae.
if (typeof window !== 'undefined' && typeof window.matchMedia !== 'function') {
  window.matchMedia = (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  })
}

// jsdom tampoco implementa scrollTo, que SweetAlert llama al abrir el modal.
if (typeof window !== 'undefined') {
  window.scrollTo = () => {}
}

beforeEach(() => {
  // Los tests existentes comprueban textos en español: fijamos el idioma.
  window.localStorage.setItem(LANGUAGE_STORAGE_KEY, 'es')
  document.documentElement.lang = 'es'

  // Cada test parte del tema y la paginación por defecto.
  window.localStorage.removeItem(PREFERENCES_STORAGE_KEY)
  document.documentElement.removeAttribute('data-theme')
  document.documentElement.style.colorScheme = ''
})

afterEach(() => {
  cleanup()
})
