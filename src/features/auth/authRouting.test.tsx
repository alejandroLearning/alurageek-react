import { screen } from '@testing-library/react'
import { Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { jsonResponse } from '@/test/mocks'
import { renderWithProviders } from '@/test/renderWithProviders'
import GuestOnly from './components/GuestOnly'
import RequireAuth from './components/RequireAuth'

const user = {
  id: '1',
  email: 'ana@example.com',
  role: 'user' as const,
  createdAt: '2026-12-09T00:00:00.000Z',
}

const fetchMock = vi.fn()

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('RequireAuth', () => {
  it('redirige a /login cuando no hay sesión', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ error: 'unauthorized' }, 401))

    renderWithProviders(
      <Routes>
        <Route element={<RequireAuth />}>
          <Route path="/cuenta" element={<p>zona privada</p>} />
        </Route>
        <Route path="/login" element={<p>pantalla de login</p>} />
      </Routes>,
      { initialEntries: ['/cuenta'] },
    )

    expect(await screen.findByText('pantalla de login')).toBeInTheDocument()
    expect(screen.queryByText('zona privada')).not.toBeInTheDocument()
  })

  it('muestra la ruta privada cuando hay sesión', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ user }))

    renderWithProviders(
      <Routes>
        <Route element={<RequireAuth />}>
          <Route path="/cuenta" element={<p>zona privada</p>} />
        </Route>
        <Route path="/login" element={<p>pantalla de login</p>} />
      </Routes>,
      { initialEntries: ['/cuenta'] },
    )

    expect(await screen.findByText('zona privada')).toBeInTheDocument()
  })

  it('ofrece reintentar si falla la comprobación de la sesión', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ error: 'internal_error' }, 500),
    )

    renderWithProviders(
      <Routes>
        <Route element={<RequireAuth />}>
          <Route path="/cuenta" element={<p>zona privada</p>} />
        </Route>
      </Routes>,
      { initialEntries: ['/cuenta'] },
    )

    expect(
      await screen.findByText('No se pudo comprobar la sesión'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Reintentar' }),
    ).toBeInTheDocument()
  })
})

describe('GuestOnly', () => {
  it('lleva a /cuenta si el usuario ya tiene sesión', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ user }))

    renderWithProviders(
      <Routes>
        <Route element={<GuestOnly />}>
          <Route path="/login" element={<p>pantalla de login</p>} />
        </Route>
        <Route path="/cuenta" element={<p>zona privada</p>} />
      </Routes>,
      { initialEntries: ['/login'] },
    )

    expect(await screen.findByText('zona privada')).toBeInTheDocument()
  })

  it('deja ver el login cuando no hay sesión', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ error: 'unauthorized' }, 401))

    renderWithProviders(
      <Routes>
        <Route element={<GuestOnly />}>
          <Route path="/login" element={<p>pantalla de login</p>} />
        </Route>
        <Route path="/cuenta" element={<p>zona privada</p>} />
      </Routes>,
      { initialEntries: ['/login'] },
    )

    expect(await screen.findByText('pantalla de login')).toBeInTheDocument()
  })
})
