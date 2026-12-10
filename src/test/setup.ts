// Configuración global de los tests.
// - jest-dom añade matchers como toBeInTheDocument() / toBeDisabled().
// - La limpieza manual es necesaria porque no usamos `globals: true`.
import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach } from 'vitest'
import { LANGUAGE_STORAGE_KEY } from '@/shared/i18n'

beforeEach(() => {
  // Los tests existentes comprueban textos en español: fijamos el idioma.
  window.localStorage.setItem(LANGUAGE_STORAGE_KEY, 'es')
  document.documentElement.lang = 'es'
})

afterEach(() => {
  cleanup()
})
