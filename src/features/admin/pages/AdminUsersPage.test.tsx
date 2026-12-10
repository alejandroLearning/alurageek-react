import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { jsonResponse } from '@/test/mocks'
import { renderWithProviders } from '@/test/renderWithProviders'
import AdminUsersPage from './AdminUsersPage'

const root = {
  id: '1',
  email: 'root@example.com',
  role: 'superadmin' as const,
  createdAt: '2026-12-01T00:00:00.000Z',
}

const ana = {
  id: '2',
  email: 'ana@example.com',
  role: 'user' as const,
  createdAt: '2026-12-02T00:00:00.000Z',
}

const fetchMock = vi.fn()

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

function requestsTo(suffix: string) {
  return fetchMock.mock.calls.filter(([url]) => String(url).endsWith(suffix))
}

function stubUsersPage(
  onRoleChange?: (body: unknown) => Response,
): void {
  fetchMock.mockImplementation(async (input: unknown, init?: RequestInit) => {
    const url = String(input)

    if (url.endsWith('/auth/me')) return jsonResponse({ user: root })
    if (url.endsWith('/admin/users')) {
      return jsonResponse({ users: [root, ana] })
    }

    if (url.endsWith(`/admin/users/${ana.id}/role`) && init?.method === 'PATCH') {
      const body = JSON.parse(String(init.body))
      return onRoleChange?.(body) ?? jsonResponse({ user: { ...ana, role: body.role } })
    }

    throw new Error(`fetch inesperado: ${url}`)
  })
}

describe('AdminUsersPage', () => {
  it('lista las cuentas y bloquea la propia fila', async () => {
    stubUsersPage()

    renderWithProviders(<AdminUsersPage />)

    expect(await screen.findByText(ana.email)).toBeInTheDocument()
    expect(screen.getByLabelText(`Rol de ${root.email}`)).toBeDisabled()
    expect(screen.getByLabelText(`Rol de ${ana.email}`)).toBeEnabled()
  })

  it('envía el cambio de rol y muestra la confirmación', async () => {
    stubUsersPage()

    const userEventApi = userEvent.setup()
    renderWithProviders(<AdminUsersPage />)

    const select = await screen.findByLabelText(`Rol de ${ana.email}`)
    await userEventApi.selectOptions(select, 'admin')

    const form = select.closest('form')
    expect(form).not.toBeNull()

    await userEventApi.click(
      within(form as HTMLFormElement).getByRole('button', { name: 'Guardar' }),
    )

    expect(await screen.findByText('Guardado')).toBeInTheDocument()

    const [patchCall] = requestsTo(`/admin/users/${ana.id}/role`)
    expect(patchCall?.[1]).toEqual(expect.objectContaining({ method: 'PATCH' }))

    const requestInit = (patchCall?.[1] ?? {}) as RequestInit
    expect(JSON.parse(String(requestInit.body))).toEqual({ role: 'admin' })
  })

  it('avisa si el servidor rechaza el cambio', async () => {
    stubUsersPage(() =>
      jsonResponse({ error: 'last_superadmin' }, 409),
    )

    const userEventApi = userEvent.setup()
    renderWithProviders(<AdminUsersPage />)

    const select = await screen.findByLabelText(`Rol de ${ana.email}`)
    await userEventApi.selectOptions(select, 'admin')

    const form = select.closest('form') as HTMLFormElement
    await userEventApi.click(
      within(form).getByRole('button', { name: 'Guardar' }),
    )

    expect(await screen.findByText('No se pudo guardar')).toBeInTheDocument()
  })
})
