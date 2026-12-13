import { screen, waitFor } from '@testing-library/react'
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

const adminUser = { ...user, role: 'admin' as const }

interface Stub {
  body: unknown
  status?: number
}

const fetchMock = vi.fn()
let stubs: Map<string, Stub[]>

/** Encola una respuesta para un sufijo de URL, en orden. */
function stub(suffix: string, ...entries: Stub[]) {
  stubs.set(suffix, [...(stubs.get(suffix) ?? []), ...entries])
}

function requestsTo(suffix: string) {
  return fetchMock.mock.calls.filter(([url]) => String(url).endsWith(suffix))
}

beforeEach(() => {
  stubs = new Map()
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)

  // La página consulta los proveedores al montar; así cada test puede encolar
  // sus propias respuestas sin depender del orden global de llamadas.
  fetchMock.mockImplementation(async (input: unknown) => {
    const url = String(input)

    for (const [suffix, queue] of stubs) {
      if (queue.length === 0 || !url.endsWith(suffix)) continue
      const entry = queue.shift() as Stub
      return jsonResponse(entry.body, entry.status ?? 200)
    }

    if (url.endsWith('/auth/oauth/providers')) {
      return jsonResponse({ providers: ['google', 'yahoo'] })
    }

    throw new Error(`fetch inesperado: ${url}`)
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
})

function renderLoginPage(path = '/login') {
  return renderWithProviders(
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/" element={<p>inicio</p>} />
    </Routes>,
    { initialEntries: [path] },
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
    expect(requestsTo('/auth/login')).toHaveLength(0)
  })

  it('envía las credenciales normalizadas y navega al inicio', async () => {
    stub('/auth/login', { body: { user } })

    const userEventApi = userEvent.setup()
    renderLoginPage()

    await userEventApi.type(screen.getByLabelText('Email'), 'Ana@Example.com')
    await userEventApi.type(
      screen.getByLabelText('Contraseña'),
      'correct horse battery staple',
    )
    await userEventApi.click(screen.getByRole('button', { name: 'Ingresar' }))

    expect(await screen.findByText('inicio')).toBeInTheDocument()

    const [call] = requestsTo('/auth/login')
    expect(call[0]).toBe(`${API_URL}/auth/login`)
    expect(JSON.parse(String((call[1] as RequestInit).body))).toEqual({
      email: 'ana@example.com',
      password: 'correct horse battery staple',
    })
  })

  it('muestra el error genérico de credenciales', async () => {
    stub('/auth/login', {
      body: { error: 'invalid_credentials' },
      status: 401,
    })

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

  it('muestra los proveedores OAuth configurados', async () => {
    renderLoginPage()

    expect(
      await screen.findByRole('button', { name: 'Continuar con Google' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Continuar con Yahoo' }),
    ).toBeInTheDocument()
    expect(screen.getByText('o usa tu email')).toBeInTheDocument()
  })

  it('oculta los botones OAuth si la API no tiene proveedores', async () => {
    stub('/auth/oauth/providers', { body: { providers: [] } })

    renderLoginPage()

    await waitFor(() =>
      expect(requestsTo('/auth/oauth/providers').length).toBeGreaterThan(0),
    )

    expect(
      screen.queryByRole('button', { name: /Continuar con/ }),
    ).not.toBeInTheDocument()
  })

  it('muestra el mensaje del callback OAuth', async () => {
    renderLoginPage('/login?oauth=error&reason=account_exists')

    expect(
      await screen.findByText(
        'Ya existe una cuenta con ese email. Verifica tu email o entra con tu contraseña.',
      ),
    ).toBeInTheDocument()
  })

  it('ignora un callback OAuth sin error', async () => {
    renderLoginPage('/login?oauth=ok')

    expect(
      screen.queryByText(/No se pudo completar el acceso/),
    ).not.toBeInTheDocument()
  })

  it('vuelve a /admin cuando un admin entró desde esa ruta', async () => {
    stub('/auth/login', { body: { user: adminUser } })

    const userEventApi = userEvent.setup()
    renderWithProviders(
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/admin" element={<p>panel admin</p>} />
        <Route path="/" element={<p>inicio</p>} />
      </Routes>,
      {
        initialEntries: [
          { pathname: '/login', state: { from: { pathname: '/admin' } } },
        ],
      },
    )

    await userEventApi.type(screen.getByLabelText('Email'), 'admin@example.com')
    await userEventApi.type(
      screen.getByLabelText('Contraseña'),
      'correct horse battery staple',
    )
    await userEventApi.click(screen.getByRole('button', { name: 'Ingresar' }))

    expect(await screen.findByText('panel admin')).toBeInTheDocument()
  })

  it('manda al admin a /admin aunque viniera de una ruta pública', async () => {
    stub('/auth/login', { body: { user: adminUser } })

    const userEventApi = userEvent.setup()
    renderWithProviders(
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/admin" element={<p>panel admin</p>} />
        <Route path="/carrito" element={<p>carrito</p>} />
        <Route path="/" element={<p>inicio</p>} />
      </Routes>,
      {
        initialEntries: [
          { pathname: '/login', state: { from: { pathname: '/carrito' } } },
        ],
      },
    )

    await userEventApi.type(screen.getByLabelText('Email'), 'admin@example.com')
    await userEventApi.type(
      screen.getByLabelText('Contraseña'),
      'correct horse battery staple',
    )
    await userEventApi.click(screen.getByRole('button', { name: 'Ingresar' }))

    expect(await screen.findByText('panel admin')).toBeInTheDocument()
  })

  it('manda al admin a /admin si no venía de otra ruta', async () => {
    stub('/auth/login', { body: { user: adminUser } })

    const userEventApi = userEvent.setup()
    renderWithProviders(
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/admin" element={<p>panel admin</p>} />
        <Route path="/" element={<p>inicio</p>} />
      </Routes>,
      { initialEntries: ['/login'] },
    )

    await userEventApi.type(screen.getByLabelText('Email'), 'admin@example.com')
    await userEventApi.type(
      screen.getByLabelText('Contraseña'),
      'correct horse battery staple',
    )
    await userEventApi.click(screen.getByRole('button', { name: 'Ingresar' }))

    expect(await screen.findByText('panel admin')).toBeInTheDocument()
  })

  it('no manda a un cliente a /admin aunque lo intentara', async () => {
    stub('/auth/login', { body: { user } })

    const userEventApi = userEvent.setup()
    renderWithProviders(
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/admin" element={<p>panel admin</p>} />
        <Route path="/" element={<p>inicio</p>} />
      </Routes>,
      {
        initialEntries: [
          { pathname: '/login', state: { from: { pathname: '/admin' } } },
        ],
      },
    )

    await userEventApi.type(screen.getByLabelText('Email'), 'ana@example.com')
    await userEventApi.type(
      screen.getByLabelText('Contraseña'),
      'correct horse battery staple',
    )
    await userEventApi.click(screen.getByRole('button', { name: 'Ingresar' }))

    expect(await screen.findByText('inicio')).toBeInTheDocument()
    expect(screen.queryByText('panel admin')).not.toBeInTheDocument()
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
    expect(requestsTo('/auth/register')).toHaveLength(0)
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
    expect(requestsTo('/auth/register')).toHaveLength(0)
  })

  it('confirma la sesión con /me y navega a la cuenta', async () => {
    stub('/auth/register', { body: { status: 'accepted' }, status: 202 })
    stub('/auth/me', { body: { user } })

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

    const [registerCall] = requestsTo('/auth/register')

    expect(registerCall[0]).toBe(`${API_URL}/auth/register`)
    expect(JSON.parse(String((registerCall[1] as RequestInit).body))).toEqual({
      email: 'ana@example.com',
      password: 'correct horse battery staple',
    })
    expect(requestsTo('/auth/me')).toHaveLength(1)
  })

  it('no revela si el email ya existía: muestra un aviso neutro', async () => {
    stub('/auth/register', { body: { status: 'accepted' }, status: 202 })
    stub('/auth/me', { body: { error: 'unauthorized' }, status: 401 })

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
    stub('/auth/register', { body: { error: 'rate_limited' }, status: 429 })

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

  it('ofrece los mismos accesos externos que el login', async () => {
    renderRegisterPage()

    expect(
      await screen.findByRole('button', { name: 'Continuar con Google' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Continuar con Yahoo' }),
    ).toBeInTheDocument()
  })
})
