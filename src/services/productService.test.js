import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { API_URL } from '../config/config'
import {
  createProduct,
  deleteProduct,
  getTotalCount,
  listProducts,
  searchProducts,
  updateProduct,
} from './productService'

function mockResponse({ ok = true, status = 200, data = [], headers = {} } = {}) {
  return {
    ok,
    status,
    json: vi.fn().mockResolvedValue(data),
    headers: { get: (name) => headers[name] ?? null },
  }
}

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn())
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('listProducts', () => {
  it('pide una página con _page y _limit y lee X-Total-Count', async () => {
    const products = [{ id: '1', productName: 'Robot' }]
    fetch.mockResolvedValue(mockResponse({ data: products, headers: { 'X-Total-Count': '7' } }))

    const result = await listProducts(2, 6)

    expect(fetch).toHaveBeenCalledWith(`${API_URL}/products?_page=2&_limit=6`, {
      method: 'GET',
      headers: undefined,
      body: undefined,
    })
    expect(result).toEqual({ products, totalItems: 7 })
  })

  it('usa 0 si la cabecera X-Total-Count no está', async () => {
    fetch.mockResolvedValue(mockResponse({ data: [] }))

    const result = await listProducts(1, 6)

    expect(result.totalItems).toBe(0)
  })
})

describe('getTotalCount', () => {
  it('pide un solo producto y devuelve el total de la cabecera', async () => {
    fetch.mockResolvedValue(mockResponse({ data: [{}], headers: { 'X-Total-Count': '42' } }))

    await expect(getTotalCount()).resolves.toBe(42)
    expect(fetch).toHaveBeenCalledWith(`${API_URL}/products?_page=1&_limit=1`, {
      method: 'GET',
      headers: undefined,
      body: undefined,
    })
  })
})

describe('searchProducts', () => {
  it('escapa los caracteres especiales del término de búsqueda', async () => {
    fetch.mockResolvedValue(mockResponse({ data: [] }))

    await searchProducts('c++')

    expect(fetch).toHaveBeenCalledWith(
      `${API_URL}/products?productName_like=c%5C%2B%5C%2B`,
      { method: 'GET', headers: undefined, body: undefined },
    )
  })

  it('codifica un término normal', async () => {
    fetch.mockResolvedValue(mockResponse({ data: [] }))

    await searchProducts('robot')

    expect(fetch).toHaveBeenCalledWith(`${API_URL}/products?productName_like=robot`, {
      method: 'GET',
      headers: undefined,
      body: undefined,
    })
  })
})

describe('createProduct', () => {
  it('hace POST con JSON y devuelve el producto creado', async () => {
    const product = { productName: 'Robot', productPrice: 25, productUrl: 'https://x.com/a.png' }
    const created = { id: '1', ...product }
    fetch.mockResolvedValue(mockResponse({ data: created }))

    await expect(createProduct(product)).resolves.toEqual(created)
    expect(fetch).toHaveBeenCalledWith(`${API_URL}/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(product),
    })
  })
})

describe('updateProduct', () => {
  it('hace PUT a /products/:id con JSON', async () => {
    const product = { productName: 'Robot', productPrice: 30, productUrl: 'https://x.com/a.png' }
    fetch.mockResolvedValue(mockResponse({ data: { id: '5', ...product } }))

    await updateProduct(5, product)

    expect(fetch).toHaveBeenCalledWith(`${API_URL}/products/5`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(product),
    })
  })
})

describe('deleteProduct', () => {
  it('hace DELETE a /products/:id', async () => {
    fetch.mockResolvedValue(mockResponse({ data: {} }))

    await deleteProduct('5')

    expect(fetch).toHaveBeenCalledWith(`${API_URL}/products/5`, {
      method: 'DELETE',
      headers: undefined,
      body: undefined,
    })
  })
})

describe('errores HTTP', () => {
  it('lanza un error si la respuesta no es ok', async () => {
    fetch.mockResolvedValue(mockResponse({ ok: false, status: 500 }))

    await expect(listProducts(1, 6)).rejects.toThrow('Error 500 en GET /products?_page=1&_limit=6')
  })
})
