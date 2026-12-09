import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { API_URL } from '@/shared/config'
import { jsonResponse } from '@/test/mocks'
import { renderWithProviders } from '@/test/renderWithProviders'
import LoginPage from './LoginPage'
import RegisterPage from './RegisterPage'

const user = {
  id: '1',
  email: 'ana@example.com',
  role: 'user' as const,
  createdAt: '2026-12-09T00:00:00.000Z',
}

const fetchMock = vi.fn()

function lastRequest(): { url: string; init: RequestInit } {
  const [url, init] = fetchMock.mock.calls.at(-1) as [string, RequestInit]
  return { url, init }
}

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

function renderLoginPage() {
  return renderWithProviders(
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<p>inicio</p>} />
    </Routes>,
    { initialEntries: ['/login'] },
  )
}

function renderRegisterPage() {
  return renderWithProviders(
    <Routes>
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/cuenta" element={<p>zona privada</p>} />
      <Route path="/" element={<p>inicio</p>} />
    </Routes>,
    { initialEntries: ['/register'] },
  )
}

describe('LoginPage', () => {
  it('valida los campos antes de llamar a la API', async () => {
    const userEventApi = userEvent.setup()
    renderLoginPage()

    await userEventApi.click(screen.getByRole('button', { name: 'Ingresar' }))

    expect(screen.getByText('Email inválido')).toBeInTheDocument()
    expect(screen.getByText('Escribe tu contraseña')).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('envía las credenciales normalizadas y navega al inicio', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ user }))
    const userEventApi = userEvent.setup()
    renderLoginPage()

    await userEventApi.type(screen.getByLabelText('Email'), 'Ana@Example.com')
    await userEventApi.type(
      screen.getByLabelText('Contraseña'),
      'correct horse battery staple',
    )
    await userEventApi.click(screen.getByRole('button', { name: 'Ingresar' }))

    expect(await screen.findByText('inicio')).toBeInTheDocument()

    const { url, init } = lastRequest()
    expect(url).toBe(`${API_URL}/auth/login`)
    expect(JSON.parse(String(init.body))).toEqual({
      email: 'ana@example.com',
      password: 'correct horse battery staple',
    })
  })

  it('muestra el error genérico de credenciales', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ error: 'invalid_credentials' }, 401),
    )
    const userEventApi = userEvent.setup()
    renderLoginPage()

    await userEventApi.type(screen.getByLabelText('Email'), 'ana@example.com')
    await userEventApi.type(
      screen.getByLabelText('Contraseña'),
      'contraseña equivocada',
    )
    await userEventApi.click(screen.getByRole('button', { name: 'Ingresar' }))

    expect(
      await screen.findByText('Email o contraseña incorrectos.'),
    ).toBeInTheDocument()
  })
})

describe('RegisterPage', () => {
  it('rechaza una contraseña de menos de 12 caracteres sin llamar a la API', async () => {
    const userEventApi = userEvent.setup()
    renderRegisterPage()

    await userEventApi.type(screen.getByLabelText('Email'), 'ana@example.com')
    await userEventApi.type(screen.getByLabelText('Contraseña'), 'corta')
    await userEventApi.type(screen.getByLabelText('Repite la contraseña'), 'corta')
    await userEventApi.click(screen.getByRole('button', { name: 'Crear cuenta' }))

    expect(
      screen.getByText('La contraseña debe tener al menos 12 caracteres'),
    ).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('avisa si las contraseñas no coinciden', async () => {
    const userEventApi = userEvent.setup()
    renderRegisterPage()

    await userEventApi.type(screen.getByLabelText('Email'), 'ana@example.com')
    await userEventApi.type(
      screen.getByLabelText('Contraseña'),
      'correct horse battery staple',
    )
    await userEventApi.type(
      screen.getByLabelText('Repite la contraseña'),
      'otra contraseña distinta',
    )
    await userEventApi.click(screen.getByRole('button', { name: 'Crear cuenta' }))

    expect(
      screen.getByText('Las contraseñas no coinciden.'),
    ).toBeInTheDocument()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('confirma la sesión con /me y navega a la cuenta', async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ status: 'accepted' }, 202))
      .mockResolvedValueOnce(jsonResponse({ user }))

    const userEventApi = userEvent.setup()
    renderRegisterPage()

    await userEventApi.type(screen.getByLabelText('Email'), 'Ana@Example.com')
    await userEventApi.type(
      screen.getByLabelText('Contraseña'),
      'correct horse battery staple',
    )
    await userEventApi.type(
      screen.getByLabelText('Repite la contraseña'),
      'correct horse battery staple',
    )
    await userEventApi.click(screen.getByRole('button', { name: 'Crear cuenta' }))

    expect(await screen.findByText('zona privada')).toBeInTheDocument()

    const [registerCall, meCall] = fetchMock.mock.calls

    expect(registerCall[0]).toBe(`${API_URL}/auth/register`)
    expect(JSON.parse(String((registerCall[1] as RequestInit).body))).toEqual({
      email: 'ana@example.com',
      password: 'correct horse battery staple',
    })
    expect(meCall[0]).toBe(`${API_URL}/auth/me`)
  })

  it('no revela si el email ya existía: muestra un aviso neutro', async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ status: 'accepted' }, 202))
      .mockResolvedValueOnce(jsonResponse({ error: 'unauthorized' }, 401))

    const userEventApi = userEvent.setup()
    renderRegisterPage()

    await userEventApi.type(screen.getByLabelText('Email'), 'ana@example.com')
    await userEventApi.type(
      screen.getByLabelText('Contraseña'),
      'correct horse battery staple',
    )
    await userEventApi.type(
      screen.getByLabelText('Repite la contraseña'),
      'correct horse battery staple',
    )
    await userEventApi.click(screen.getByRole('button', { name: 'Crear cuenta' }))

    expect(
      await screen.findByText(/No se pudo iniciar sesión automáticamente/),
    ).toBeInTheDocument()
    expect(screen.queryByText('zona privada')).not.toBeInTheDocument()
  })

  it('muestra el aviso de rate limit del registro', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ error: 'rate_limited' }, 429),
    )

    const userEventApi = userEvent.setup()
    renderRegisterPage()

    await userEventApi.type(screen.getByLabelText('Email'), 'ana@example.com')
    await userEventApi.type(
      screen.getByLabelText('Contraseña'),
      'correct horse battery staple',
    )
    await userEventApi.type(
      screen.getByLabelText('Repite la contraseña'),
      'correct horse battery staple',
    )
    await userEventApi.click(screen.getByRole('button', { name: 'Crear cuenta' }))

    expect(
      await screen.findByText(
        'Demasiadas peticiones. Espera un momento e inténtalo otra vez.',
      ),
    ).toBeInTheDocument()
  })
})
