import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { ProductDto, ProductListResponse } from '@shared/products'
import type { ProductInput } from '../types'
import { createExpressBackend, toProduct } from './expressBackend'

const baseUrl = 'http://localhost:4000/api'
const backend = createExpressBackend(baseUrl)

const dto: ProductDto = {
  id: '1',
  name: 'Robot',
  description: 'Figura articulada',
  priceCents: 2599,
  imageUrl: 'https://example.com/robot.png',
  stock: 4,
  createdAt: '2026-12-08T10:00:00.000Z',
  updatedAt: '2026-12-08T10:00:00.000Z',
}

const mapped = {
  id: '1',
  name: 'Robot',
  priceCents: 2599,
  imageUrl: 'https://example.com/robot.png',
  stock: 4,
}

const input: ProductInput = {
  name: 'Robot',
  priceCents: 2599,
  imageUrl: 'https://example.com/robot.png',
}

function pageResponse(
  items: ProductDto[],
  total = items.length,
  page = 1,
  limit = 6,
  stockTotal = items.reduce((sum, item) => sum + item.stock, 0),
): ProductListResponse {
  return {
    items,
    pagination: {
      page,
      limit,
      total,
      stockTotal,
      totalPages: Math.ceil(total / limit),
    },
  }
}

interface MockResponseOptions {
  ok?: boolean
  status?: number
  data?: unknown
}

function mockResponse({
  ok = true,
  status = 200,
  data = [],
}: MockResponseOptions = {}): Response {
  return {
    ok,
    status,
    json: vi.fn().mockResolvedValue(data),
  } as unknown as Response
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

describe('toProduct', () => {
  it('traduce el DTO al modelo de la UI', () => {
    expect(toProduct(dto)).toEqual(mapped)
  })
})

describe('expressBackend.listProducts', () => {
  it('pide la página con page y limit y lee el total de pagination', async () => {
    fetchMock.mockResolvedValue(
      mockResponse({ data: pageResponse([dto], 21, 2, 6) }),
    )

    const result = await backend.listProducts(2, 6)

    expect(fetchMock).toHaveBeenCalledWith(
      `${baseUrl}/products?page=2&limit=6`,
      expect.objectContaining({ method: 'GET' }),
    )
    expect(result).toEqual({
      products: [mapped],
      totalItems: 21,
      stockTotal: 4,
    })
  })
})

describe('expressBackend.getTotalCount', () => {
  it('pide un solo producto y devuelve el total', async () => {
    fetchMock.mockResolvedValue(
      mockResponse({ data: pageResponse([dto], 42, 1, 1) }),
    )

    await expect(backend.getTotalCount()).resolves.toBe(42)
    expect(fetchMock).toHaveBeenCalledWith(
      `${baseUrl}/products?page=1&limit=1`,
      expect.objectContaining({ method: 'GET' }),
    )
  })
})

describe('expressBackend.searchProducts', () => {
  it('codifica el término y limita a 48 resultados sin paginar', async () => {
    fetchMock.mockResolvedValue(
      mockResponse({ data: pageResponse([dto], 1, 1, 48) }),
    )

    const found = await backend.searchProducts('robot azul')

    expect(fetchMock).toHaveBeenCalledWith(
      `${baseUrl}/products?search=robot%20azul&limit=48&page=1`,
      expect.objectContaining({ method: 'GET' }),
    )
    expect(found).toEqual({
      products: [mapped],
      totalItems: 1,
      stockTotal: 4,
    })
  })
})

describe('expressBackend.createProduct', () => {
  it('hace POST con los campos del formulario y stock por defecto', async () => {
    fetchMock.mockResolvedValue(mockResponse({ status: 201, data: dto }))

    await expect(backend.createProduct(input)).resolves.toEqual(mapped)

    const { url, init } = lastRequest()
    expect(url).toBe(`${baseUrl}/admin/products`)
    expect(init.method).toBe('POST')
    expect(JSON.parse(String(init.body))).toEqual({
      ...input,
      description: '',
      stock: 10,
    })
  })
})

describe('expressBackend.updateProduct', () => {
  it('hace PATCH para no pisar stock ni descripción', async () => {
    fetchMock.mockResolvedValue(mockResponse({ data: dto }))

    await expect(backend.updateProduct('1', input)).resolves.toEqual(mapped)

    const { url, init } = lastRequest()
    expect(url).toBe(`${baseUrl}/admin/products/1`)
    expect(init.method).toBe('PATCH')
    expect(JSON.parse(String(init.body))).toEqual(input)
  })
})

describe('expressBackend.deleteProduct', () => {
  it('hace DELETE y no intenta leer el cuerpo 204', async () => {
    const json = vi.fn()
    fetchMock.mockResolvedValue({
      ok: true,
      status: 204,
      json,
    } as unknown as Response)

    await expect(backend.deleteProduct('1')).resolves.toBeUndefined()

    const { url, init } = lastRequest()
    expect(url).toBe(`${baseUrl}/admin/products/1`)
    expect(init.method).toBe('DELETE')
    expect(json).not.toHaveBeenCalled()
  })
})

describe('errores de la API', () => {
  it('lanza ApiError con el código y el error del servidor', async () => {
    fetchMock.mockResolvedValue(
      mockResponse({
        ok: false,
        status: 400,
        data: { error: 'invalid_query' },
      }),
    )

    await expect(backend.listProducts(1, 6)).rejects.toMatchObject({
      name: 'ApiError',
      status: 400,
      message: 'invalid_query (400)',
    })
  })

  it('usa un mensaje genérico si el cuerpo del error no es JSON', async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 502,
      json: vi.fn().mockRejectedValue(new Error('no json')),
    } as unknown as Response)

    await expect(backend.getTotalCount()).rejects.toThrow(
      'Error 502 en GET /products?page=1&limit=1',
    )
  })
})
