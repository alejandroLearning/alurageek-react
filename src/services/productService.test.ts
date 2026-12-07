import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { API_URL } from '../config/config'
import type { Product, ProductInput } from '../types/product'
import {
  createProduct,
  deleteProduct,
  getTotalCount,
  listProducts,
  searchProducts,
  updateProduct,
} from './productService'

interface MockResponseOptions {
  ok?: boolean
  status?: number
  data?: unknown
  headers?: Record<string, string>
}

function mockResponse({ ok = true, status = 200, data = [], headers = {} }: MockResponseOptions = {}): Response {
  return {
    ok,
    status,
    json: vi.fn().mockResolvedValue(data),
    headers: { get: (name: string) => headers[name] ?? null },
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

describe('listProducts', () => {
  it('pide una página con _page y _limit y lee X-Total-Count', async () => {
    const products: Product[] = [{ id: '1', productName: 'Robot', productPrice: 25, productUrl: 'https://x.com/a.png' }]
    fetchMock.mockResolvedValue(mockResponse({ data: products, headers: { 'X-Total-Count': '7' } }))

    const result = await listProducts(2, 6)

    expect(fetchMock).toHaveBeenCalledWith(`${API_URL}/products?_page=2&_limit=6`, {
      method: 'GET',
      headers: undefined,
      body: undefined,
    })
    expect(result).toEqual({ products, totalItems: 7 })
  })

  it('usa 0 si la cabecera X-Total-Count no está', async () => {
    fetchMock.mockResolvedValue(mockResponse({ data: [] }))

    const result = await listProducts(1, 6)

    expect(result.totalItems).toBe(0)
  })
})

describe('getTotalCount', () => {
  it('pide un solo producto y devuelve el total de la cabecera', async () => {
    fetchMock.mockResolvedValue(mockResponse({ data: [{}], headers: { 'X-Total-Count': '42' } }))

    await expect(getTotalCount()).resolves.toBe(42)
    expect(fetchMock).toHaveBeenCalledWith(`${API_URL}/products?_page=1&_limit=1`, {
      method: 'GET',
      headers: undefined,
      body: undefined,
    })
  })
})

describe('searchProducts', () => {
  it('escapa los caracteres especiales del término de búsqueda', async () => {
    fetchMock.mockResolvedValue(mockResponse({ data: [] }))

    await searchProducts('c++')

    expect(fetchMock).toHaveBeenCalledWith(`${API_URL}/products?productName_like=c%5C%2B%5C%2B`, {
      method: 'GET',
      headers: undefined,
      body: undefined,
    })
  })

  it('codifica un término normal', async () => {
    fetchMock.mockResolvedValue(mockResponse({ data: [] }))

    await searchProducts('robot')

    expect(fetchMock).toHaveBeenCalledWith(`${API_URL}/products?productName_like=robot`, {
      method: 'GET',
      headers: undefined,
      body: undefined,
    })
  })
})

describe('createProduct', () => {
  it('hace POST con JSON y devuelve el producto creado', async () => {
    const product: ProductInput = {
      productName: 'Robot',
      productPrice: 25,
      productUrl: 'https://x.com/a.png',
    }
    const created: Product = { id: '1', ...product }
    fetchMock.mockResolvedValue(mockResponse({ data: created }))

    await expect(createProduct(product)).resolves.toEqual(created)
    expect(fetchMock).toHaveBeenCalledWith(`${API_URL}/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(product),
    })
  })
})

describe('updateProduct', () => {
  it('hace PUT a /products/:id con JSON', async () => {
    const product: ProductInput = {
      productName: 'Robot',
      productPrice: 30,
      productUrl: 'https://x.com/a.png',
    }
    fetchMock.mockResolvedValue(mockResponse({ data: { id: '5', ...product } }))

    await updateProduct('5', product)

    expect(fetchMock).toHaveBeenCalledWith(`${API_URL}/products/5`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(product),
    })
  })
})

describe('deleteProduct', () => {
  it('hace DELETE a /products/:id', async () => {
    fetchMock.mockResolvedValue(mockResponse({ data: {} }))

    await deleteProduct('5')

    expect(fetchMock).toHaveBeenCalledWith(`${API_URL}/products/5`, {
      method: 'DELETE',
      headers: undefined,
      body: undefined,
    })
  })
})

describe('errores HTTP', () => {
  it('lanza un error si la respuesta no es ok', async () => {
    fetchMock.mockResolvedValue(mockResponse({ ok: false, status: 500 }))

    await expect(listProducts(1, 6)).rejects.toThrow('Error 500 en GET /products?_page=1&_limit=6')
  })
})
