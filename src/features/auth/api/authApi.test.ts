import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { API_URL } from '@/shared/config'
import { ApiError } from '@/shared/lib/http'
import { emptyResponse, jsonResponse } from '@/test/mocks'
import {
  fetchCurrentUser,
  login,
  logout,
  logoutAll,
  register,
} from './authApi'

const user = {
  id: '1',
  email: 'ana@example.com',
  role: 'user' as const,
  createdAt: '2026-12-09T00:00:00.000Z',
}

const credentials = {
  email: 'ana@example.com',
  password: 'correct horse battery staple',
}

const fetchMock = vi.fn()

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

function lastRequest(): { url: string; init: RequestInit } {
  const [url, init] = fetchMock.mock.calls.at(-1) as [string, RequestInit]
  return { url, init }
}

describe('fetchCurrentUser', () => {
  it('devuelve el usuario de la sesión', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ user }))

    await expect(fetchCurrentUser()).resolves.toEqual(user)

    const { url, init } = lastRequest()
    expect(url).toBe(`${API_URL}/auth/me`)
    expect(init.method).toBe('GET')
    expect(init.credentials).toBe('same-origin')
  })

  it('interpreta el 401 como "sin sesión" en vez de error', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ error: 'unauthorized' }, 401),
    )

    await expect(fetchCurrentUser()).resolves.toBeNull()
  })

  it('propaga otros errores de la API', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ error: 'internal_error' }, 500),
    )

    await expect(fetchCurrentUser()).rejects.toBeInstanceOf(ApiError)
  })
})

describe('login', () => {
  it('hace POST con las credenciales y devuelve el usuario', async () => {
    fetchMock.mockResolvedValue(jsonResponse({ user }))

    await expect(login(credentials)).resolves.toEqual(user)

    const { url, init } = lastRequest()
    expect(url).toBe(`${API_URL}/auth/login`)
    expect(init.method).toBe('POST')
    expect(JSON.parse(String(init.body))).toEqual(credentials)
  })
})

describe('register', () => {
  it('hace POST y acepta la respuesta genérica 202', async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ status: 'accepted' }, 202),
    )

    await expect(register(credentials)).resolves.toEqual({
      status: 'accepted',
    })

    const { url, init } = lastRequest()
    expect(url).toBe(`${API_URL}/auth/register`)
    expect(init.method).toBe('POST')
    expect(JSON.parse(String(init.body))).toEqual(credentials)
  })
})

describe('logout', () => {
  it('cierra la sesión actual con un POST sin cuerpo', async () => {
    fetchMock.mockResolvedValue(emptyResponse())

    await expect(logout()).resolves.toBeUndefined()

    const { url, init } = lastRequest()
    expect(url).toBe(`${API_URL}/auth/logout`)
    expect(init.method).toBe('POST')
  })

  it('revoca todas las sesiones', async () => {
    fetchMock.mockResolvedValue(emptyResponse())

    await expect(logoutAll()).resolves.toBeUndefined()

    const { url } = lastRequest()
    expect(url).toBe(`${API_URL}/auth/logout-all`)
  })
})
