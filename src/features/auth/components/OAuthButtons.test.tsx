import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { jsonResponse } from '@/test/mocks'
import { renderWithProviders } from '@/test/renderWithProviders'
import OAuthButtons from './OAuthButtons'

const { startOAuthMock } = vi.hoisted(() => ({ startOAuthMock: vi.fn() }))

vi.mock('../lib/oauth', () => ({
  startOAuth: startOAuthMock,
}))

const fetchMock = vi.fn()

beforeEach(() => {
  fetchMock.mockReset()
  startOAuthMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('OAuthButtons', () => {
  it('muestra solo los proveedores configurados', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ providers: ['google'] }))

    renderWithProviders(<OAuthButtons redirect="/cuenta" />)

    expect(
      await screen.findByRole('button', { name: 'Continuar con Google' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Continuar con Facebook' }),
    ).not.toBeInTheDocument()
  })

  it('inicia el flujo con el proveedor y la ruta de vuelta', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ providers: ['google', 'facebook'] }),
    )
    const user = userEvent.setup()

    renderWithProviders(<OAuthButtons redirect="/carrito?paso=2" />)

    await user.click(
      await screen.findByRole('button', { name: 'Continuar con Facebook' }),
    )

    expect(startOAuthMock).toHaveBeenCalledWith('facebook', '/carrito?paso=2')
  })

  it('no dibuja nada si la API no tiene proveedores', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ providers: [] }))

    const { container } = renderWithProviders(
      <OAuthButtons redirect="/cuenta" />,
    )

    await waitFor(() => expect(fetchMock).toHaveBeenCalled())

    expect(container).toBeEmptyDOMElement()
  })

  it('no dibuja nada si la consulta falla', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ error: 'internal_error' }, 500),
    )

    const { container } = renderWithProviders(
      <OAuthButtons redirect="/cuenta" />,
    )

    await waitFor(() => expect(fetchMock).toHaveBeenCalled())

    expect(container).toBeEmptyDOMElement()
  })
})
