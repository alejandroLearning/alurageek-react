import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { I18nProvider, LANGUAGE_STORAGE_KEY, useI18n } from '@/shared/i18n'
import LanguageToggle from './LanguageToggle'

function Demo() {
  const { t } = useI18n()
  return (
    <>
      <LanguageToggle />
      <p>{t('header.login')}</p>
    </>
  )
}

describe('LanguageToggle', () => {
  it('empieza en español y cambia toda la interfaz al inglés', async () => {
    const user = userEvent.setup()
    render(
      <I18nProvider initialLanguage="es">
        <Demo />
      </I18nProvider>,
    )

    expect(screen.getByText('Ingresar')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'ES' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    await user.click(screen.getByRole('button', { name: 'EN' }))

    expect(screen.getByText('Sign in')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'EN' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    expect(document.documentElement.lang).toBe('en')
    expect(document.title).toBe('AluraGeek Challenge')
    expect(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('en')
  })

  it('permite volver al español', async () => {
    const user = userEvent.setup()
    render(
      <I18nProvider initialLanguage="en">
        <Demo />
      </I18nProvider>,
    )

    await user.click(screen.getByRole('button', { name: 'ES' }))

    expect(screen.getByText('Ingresar')).toBeInTheDocument()
    expect(document.documentElement.lang).toBe('es')
    expect(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('es')
  })
})
