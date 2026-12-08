import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { API_URL } from '@/shared/config'
import type { Product, ProductInput } from '../types'
import { getBackend, expressBackend, jsonServerBackend, mockApiBackend } from './backends'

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

describe('getBackend', () => {
  it('usa mockAPI solo cuando el proveedor es "mockapi"', () => {
    expect(getBackend('mockapi')).toBe(mockApiBackend)
    expect(getBackend('express')).toBe(expressBackend)
    expect(getBackend('json-server')).toBe(jsonServerBackend)
    expect(getBackend(undefined)).toBe(jsonServerBackend)
  })
})

describe('mockApiBackend', () => {
  const rawProducts = [
    { id: '1', productName: 'Robot', productPrice: '25', productUrl: 'https://x.com/a.png' },
    { id: '2', productName: 'Zapa', productPrice: '1003', productUrl: 'https://x.com/b.png' },
    { id: '3', productName: 'Robot azul', productPrice: '30', productUrl: 'https://x.com/c.png' },
  ]

  it('trae todo, convierte productPrice a número y pagina en el cliente', async () => {
    fetchMock.mockResolvedValue(mockResponse({ data: rawProducts }))

    const result = await mockApiBackend.listProducts(2, 2)

    expect(fetchMock).toHaveBeenCalledWith(`${API_URL}/products`, {
      method: 'GET',
      headers: undefined,
      body: undefined,
    })
    expect(result).toEqual({
      products: [{ id: '3', productName: 'Robot azul', productPrice: 30, productUrl: 'https://x.com/c.png' }],
      totalItems: 3,
    })
  })

  it('cuenta el total con la lista completa', async () => {
    fetchMock.mockResolvedValue(mockResponse({ data: rawProducts }))

    await expect(mockApiBackend.getTotalCount()).resolves.toBe(3)
  })

  it('busca por nombre sin distinguir mayúsculas', async () => {
    fetchMock.mockResolvedValue(mockResponse({ data: rawProducts }))

    const found = await mockApiBackend.searchProducts('ROBOT')

    expect(found.map((product) => product.id)).toEqual(['1', '3'])
  })

  it('crea, actualiza y borra con el mismo contrato REST', async () => {
    const input: ProductInput = { productName: 'Nuevo', productPrice: 10, productUrl: 'https://x.com/n.png' }
    const created: Product = { id: '9', ...input }

    fetchMock.mockResolvedValue(mockResponse({ data: { ...created, productPrice: '10' } }))
    await expect(mockApiBackend.createProduct(input)).resolves.toEqual(created)
    expect(fetchMock).toHaveBeenLastCalledWith(`${API_URL}/products`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    })

    fetchMock.mockResolvedValue(mockResponse({ data: { ...created, productPrice: '10' } }))
    await expect(mockApiBackend.updateProduct('9', input)).resolves.toEqual(created)
    expect(fetchMock).toHaveBeenLastCalledWith(`${API_URL}/products/9`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    })

    fetchMock.mockResolvedValue(mockResponse({ data: {} }))
    await mockApiBackend.deleteProduct('9')
    expect(fetchMock).toHaveBeenLastCalledWith(`${API_URL}/products/9`, {
      method: 'DELETE',
      headers: undefined,
      body: undefined,
    })
  })

  it('lanza un error si la respuesta no es ok', async () => {
    fetchMock.mockResolvedValue(mockResponse({ ok: false, status: 500 }))

    await expect(mockApiBackend.listProducts(1, 6)).rejects.toThrow('Error 500 en GET /products')
  })
})
