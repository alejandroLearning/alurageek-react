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

  it('muestra el email y cierra la sesión desde el menú', async () => {
    fetchMock
      .mockResolvedValueOnce(jsonResponse({ user }))
      .mockResolvedValueOnce(emptyResponse())

    const userEventApi = userEvent.setup()
    renderWithProviders(<Header />)

    expect(await screen.findByText(user.email)).toBeInTheDocument()

    await userEventApi.click(
      screen.getByRole('button', {
        name: `Menú de la cuenta de ${user.email}`,
      }),
    )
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

  it('abre el menú con Mi cuenta y Ajustes para un cliente', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ user }))

    const userEventApi = userEvent.setup()
    renderWithProviders(<Header />)

    await userEventApi.click(
      await screen.findByRole('button', {
        name: `Menú de la cuenta de ${user.email}`,
      }),
    )

    expect(screen.getByRole('link', { name: 'Mi cuenta' })).toHaveAttribute(
      'href',
      '/cuenta',
    )
    expect(screen.getByRole('link', { name: 'Ajustes' })).toHaveAttribute(
      'href',
      '/preferencias',
    )
  })

  it('cierra el menú con Escape y devuelve el foco al botón', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ user }))

    const userEventApi = userEvent.setup()
    renderWithProviders(<Header />)

    const trigger = await screen.findByRole('button', {
      name: `Menú de la cuenta de ${user.email}`,
    })
    await userEventApi.click(trigger)
    expect(screen.getByRole('link', { name: 'Mi cuenta' })).toBeInTheDocument()

    await userEventApi.keyboard('{Escape}')

    expect(
      screen.queryByRole('link', { name: 'Mi cuenta' }),
    ).not.toBeInTheDocument()
    expect(trigger).toHaveFocus()
  })

  it('cierra el menú al hacer clic fuera', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ user }))

    const userEventApi = userEvent.setup()
    renderWithProviders(<Header />)

    await userEventApi.click(
      await screen.findByRole('button', {
        name: `Menú de la cuenta de ${user.email}`,
      }),
    )
    expect(screen.getByRole('link', { name: 'Mi cuenta' })).toBeInTheDocument()

    await userEventApi.click(document.body)

    expect(
      screen.queryByRole('link', { name: 'Mi cuenta' }),
    ).not.toBeInTheDocument()
  })

  it('no muestra enlaces de administración a un cliente', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ user }))

    const userEventApi = userEvent.setup()
    renderWithProviders(<Header />)

    await userEventApi.click(
      await screen.findByRole('button', {
        name: `Menú de la cuenta de ${user.email}`,
      }),
    )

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

    const userEventApi = userEvent.setup()
    renderWithProviders(<Header />)

    await userEventApi.click(
      await screen.findByRole('button', {
        name: `Menú de la cuenta de ${admin.email}`,
      }),
    )

    expect(
      screen.getByRole('link', { name: 'Administración' }),
    ).toHaveAttribute('href', '/admin')
    expect(
      screen.queryByRole('link', { name: 'Usuarios' }),
    ).not.toBeInTheDocument()
  })

  it('muestra también Usuarios a un superadmin', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ user: superadmin }))

    const userEventApi = userEvent.setup()
    renderWithProviders(<Header />)

    await userEventApi.click(
      await screen.findByRole('button', {
        name: `Menú de la cuenta de ${superadmin.email}`,
      }),
    )

    expect(
      screen.getByRole('link', { name: 'Usuarios' }),
    ).toHaveAttribute('href', '/admin/usuarios')
  })
})
