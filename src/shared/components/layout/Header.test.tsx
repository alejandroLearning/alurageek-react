import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useCartStore } from '@/features/cart'
import { emptyResponse, jsonResponse } from '@/test/mocks'
import { renderWithProviders } from '@/test/renderWithProviders'
import Header from './Header'

const user = {
  id: '1',
  email: 'ana@example.com',
  role: 'user' as const,
  createdAt: '2026-12-09T00:00:00.000Z',
}

const admin = { ...user, role: 'admin' as const }
const superadmin = { ...user, role: 'superadmin' as const }

const fetchMock = vi.fn()

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  useCartStore.getState().reset()
  vi.unstubAllGlobals()
})

describe('Header', () => {
  it('muestra los accesos cuando no hay sesión', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ error: 'unauthorized' }, 401))

    renderWithProviders(<Header />)

    expect(
      await screen.findByRole('link', { name: 'Ingresar' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Crear cuenta' }),
    ).toBeInTheDocument()
  })

  it('muestra el email y cierra la sesión', async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ user }))
      .mockResolvedValueOnce(emptyResponse())

    const userEventApi = userEvent.setup()
    renderWithProviders(<Header />)

    expect(await screen.findByText(user.email)).toBeInTheDocument()

    await userEventApi.click(screen.getByRole('button', { name: 'Salir' }))

    expect(
      await screen.findByRole('link', { name: 'Ingresar' }),
    ).toBeInTheDocument()

    const logoutCall = fetchMock.mock.calls.find(([url]) =>
      String(url).endsWith('/auth/logout'),
    )

    expect(logoutCall?.[1]).toEqual(
      expect.objectContaining({ method: 'POST' }),
    )
  })

  it('no muestra enlaces de administración a un cliente', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ user }))

    renderWithProviders(<Header />)

    expect(await screen.findByText(user.email)).toBeInTheDocument()
    expect(
      screen.queryByRole('link', { name: 'Administración' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('link', { name: 'Usuarios' }),
    ).not.toBeInTheDocument()
  })

  it('muestra el carrito con el número de unidades', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ user }))
    useCartStore.setState({
      cart: {
        items: [],
        totalItems: 3,
        totalPriceCents: 0,
        updatedAt: null,
      },
      ready: true,
    })

    renderWithProviders(<Header />)

    const link = await screen.findByRole('link', {
      name: 'Carrito, 3 unidades',
    })
    expect(link).toHaveAttribute('href', '/carrito')
    expect(screen.getByText('3')).toBeInTheDocument()
  })

  it('muestra Administración a un admin, sin Usuarios', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ user: admin }))

    renderWithProviders(<Header />)

    expect(
      await screen.findByRole('link', { name: 'Administración' }),
    ).toHaveAttribute('href', '/admin')
    expect(
      screen.queryByRole('link', { name: 'Usuarios' }),
    ).not.toBeInTheDocument()
  })

  it('muestra también Usuarios a un superadmin', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ user: superadmin }))

    renderWithProviders(<Header />)

    expect(
      await screen.findByRole('link', { name: 'Usuarios' }),
    ).toHaveAttribute('href', '/admin/usuarios')
  })
})
