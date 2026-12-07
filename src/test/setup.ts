// Configuración global de los tests.
// - jest-dom añade matchers como toBeInTheDocument() / toBeDisabled().
// - La limpieza manual es necesaria porque no usamos `globals: true`.
import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

afterEach(() => {
  cleanup()
})
