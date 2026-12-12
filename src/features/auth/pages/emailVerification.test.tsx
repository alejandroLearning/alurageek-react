import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { jsonResponse } from '@/test/mocks'
import { renderWithProviders } from '@/test/renderWithProviders'
import AccountPage from './AccountPage'
import VerifyEmailPage from './VerifyEmailPage'

const baseUser = {
  id: '1',
  email: 'ana@example.com',
  role: 'user' as const,
  createdAt: '2026-12-09T00:00:00.000Z',
}

const unverifiedUser = { ...baseUser, emailVerified: false }
const verifiedUser = { ...baseUser, emailVerified: true }

const fetchMock = vi.fn()

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

function renderVerifyPage(url: string) {
  return renderWithProviders(
    <Routes>
      <Route path="/verificar-email" element={<VerifyEmailPage />} />
      <Route path="/cuenta" element={<p>mi cuenta</p>} />
      <Route path="/" element={<p>inicio</p>} />
    </Routes>,
    { initialEntries: [url] },
  )
}

describe('VerifyEmailPage', () => {
  it('envía el token y muestra la confirmación', async () => {
    const token = 't'.repeat(43)
    fetchMock.mockResolvedValue(jsonResponse({ user: verifiedUser }))

    renderVerifyPage(`/verificar-email?token=${token}`)

    expect(await screen.findByText('Tu email ya está verificado.')).toBeInTheDocument()

    expect(fetchMock).toHaveBeenCalledWith(
      '/api/auth/verify-email',
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ token }),
      }),
    )
  })

  it('avisa si el enlace no trae token y no llama a la API', async () => {
    renderVerifyPage('/verificar-email')

    expect(
      await screen.findByText(/no incluye un token de verificación/i),
    ).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('traduce el token inválido o caducado', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ error: 'invalid_token' }, 400),
    )

    renderVerifyPage(`/verificar-email?token=${'x'.repeat(43)}`)

    expect(
      await screen.findByText(/no es válido o ha caducado/i),
    ).toBeInTheDocument()
  })
})

describe('AccountPage: estado del email', () => {
  function stubAccount(resend: () => Response) {
    fetchMock.mockImplementation(async (input: unknown) => {
      const url = String(input)
      if (url.endsWith('/auth/me')) return jsonResponse({ user: unverifiedUser })
      if (url.endsWith('/auth/resend-verification')) return resend()
      throw new Error(`sin stub: ${url}`)
    })
  }

  it('muestra el estado y permite reenviar la verificación', async () => {
    stubAccount(() => jsonResponse({ status: 'sent' }, 202))
    const user = userEvent.setup()

    renderWithProviders(<AccountPage />)

    expect(await screen.findByText('Sin verificar')).toBeInTheDocument()

    await user.click(
      screen.getByRole('button', { name: 'Reenviar verificación' }),
    )

    expect(
      await screen.findByText('Te enviamos un enlace nuevo. Revisa tu correo.'),
    ).toBeInTheDocument()

    await waitFor(() =>
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/auth/resend-verification',
        expect.objectContaining({ method: 'POST' }),
      ),
    )
  })

  it('explica el error cuando el envío no está configurado', async () => {
    stubAccount(() => jsonResponse({ error: 'email_not_configured' }, 503))
    const user = userEvent.setup()

    renderWithProviders(<AccountPage />)

    await user.click(
      await screen.findByRole('button', { name: 'Reenviar verificación' }),
    )

    expect(
      await screen.findByText(
        'El envío de correos no está configurado en este entorno.',
      ),
    ).toBeInTheDocument()
  })
})
