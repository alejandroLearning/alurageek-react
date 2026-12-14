import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { LANGUAGE_STORAGE_KEY } from '@/shared/i18n'
import { PREFERENCES_STORAGE_KEY } from '@/shared/preferences'
import { renderWithProviders } from '@/test/renderWithProviders'
import PreferencesPage from './PreferencesPage'

describe('PreferencesPage', () => {
  it('cambia el idioma de la interfaz y lo persiste', async () => {
    const user = userEvent.setup()
    renderWithProviders(<PreferencesPage />)

    await user.click(screen.getByRole('radio', { name: 'English' }))

    expect(
      await screen.findByRole('heading', { name: 'Settings' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'English' })).toBeChecked()
    expect(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('en')
  })

  it('cambia el tema y lo persiste', async () => {
    const user = userEvent.setup()
    renderWithProviders(<PreferencesPage />)

    await user.click(screen.getByRole('radio', { name: 'Claro' }))

    await waitFor(() =>
      expect(document.documentElement.dataset.theme).toBe('light'),
    )

    const stored = JSON.parse(
      window.localStorage.getItem(PREFERENCES_STORAGE_KEY) ?? '{}',
    )
    expect(stored.theme).toBe('light')
  })

  it('cambia los productos por página', async () => {
    const user = userEvent.setup()
    renderWithProviders(<PreferencesPage />)

    await user.click(
      screen.getByRole('radio', { name: '12 productos por página' }),
    )

    expect(
      screen.getByRole('radio', { name: '12 productos por página' }),
    ).toBeChecked()

    await waitFor(() => {
      const stored = JSON.parse(
        window.localStorage.getItem(PREFERENCES_STORAGE_KEY) ?? '{}',
      )
      expect(stored.itemsPerPage).toBe(12)
    })
  })

  it('parte de las preferencias guardadas', () => {
    window.localStorage.setItem(
      PREFERENCES_STORAGE_KEY,
      JSON.stringify({ theme: 'dark', itemsPerPage: 24 }),
    )

    renderWithProviders(<PreferencesPage />)

    expect(screen.getByRole('radio', { name: 'Oscuro' })).toBeChecked()
    expect(
      screen.getByRole('radio', { name: '24 productos por página' }),
    ).toBeChecked()
  })
})
