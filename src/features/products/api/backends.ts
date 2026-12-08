import { API_URL } from '@/shared/config'
import type { Product, ProductInput } from '../types'
import { createExpressBackend } from './expressBackend'

export interface ProductPage {
  products: Product[]
  totalItems: number
}

/** Contrato común que deben cumplir los backends. */
export interface ProductBackend {
  listProducts: (page: number, limit: number) => Promise<ProductPage>
  getTotalCount: () => Promise<number>
  searchProducts: (term: string) => Promise<Product[]>
  createProduct: (product: ProductInput) => Promise<Product>
  updateProduct: (id: string, product: ProductInput) => Promise<Product>
  deleteProduct: (id: string) => Promise<void>
}

interface RequestOptions {
  method?: string
  body?: unknown
}

async function request(path: string, { method = 'GET', body }: RequestOptions = {}): Promise<Response> {
  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })

  if (!response.ok) {
    throw new Error(`Error ${response.status} en ${method} ${path}`)
  }
  return response
}

// ---------------------------------------------------------------------------
// json-server (desarrollo local)
// Paginación con _page/_limit, total en X-Total-Count y búsqueda con _like.
// ---------------------------------------------------------------------------
export const jsonServerBackend: ProductBackend = {
  listProducts: async (page, limit) => {
    const response = await request(`/products?_page=${page}&_limit=${limit}`)
    return {
      products: (await response.json()) as Product[],
      totalItems: Number(response.headers.get('X-Total-Count')) || 0,
    }
  },

  getTotalCount: async () => {
    const response = await request('/products?_page=1&_limit=1')
    return Number(response.headers.get('X-Total-Count')) || 0
  },

  searchProducts: async (term) => {
    // json-server interpreta _like como regex: escapamos caracteres especiales.
    const safeTerm = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const response = await request(`/products?productName_like=${encodeURIComponent(safeTerm)}`)
    return (await response.json()) as Product[]
  },

  createProduct: async (product) => {
    const response = await request('/products', { method: 'POST', body: product })
    return (await response.json()) as Product
  },

  updateProduct: async (id, product) => {
    const response = await request(`/products/${id}`, { method: 'PUT', body: product })
    return (await response.json()) as Product
  },

  deleteProduct: async (id) => {
    await request(`/products/${id}`, { method: 'DELETE' })
  },
}

// ---------------------------------------------------------------------------
// mockAPI (producción)
// No envía X-Total-Count ni soporta filtros: traemos todo y paginamos/buscamos
// en el cliente. productPrice llega como string, así que lo convertimos.
// ---------------------------------------------------------------------------
interface MockApiProduct {
  id: string
  productName: string
  productPrice: string | number
  productUrl: string
}

function toProduct(item: MockApiProduct): Product {
  return {
    id: String(item.id),
    productName: item.productName,
    productPrice: Number(item.productPrice),
    productUrl: item.productUrl,
  }
}

async function fetchAllProducts(): Promise<Product[]> {
  const response = await request('/products')
  const data = (await response.json()) as MockApiProduct[]
  return data.map(toProduct)
}

export const mockApiBackend: ProductBackend = {
  listProducts: async (page, limit) => {
    const all = await fetchAllProducts()
    const start = (page - 1) * limit
    return { products: all.slice(start, start + limit), totalItems: all.length }
  },

  getTotalCount: async () => (await fetchAllProducts()).length,

  searchProducts: async (term) => {
    const normalized = term.trim().toLowerCase()
    const all = await fetchAllProducts()
    if (!normalized) return all
    return all.filter((product) => product.productName.toLowerCase().includes(normalized))
  },

  createProduct: async (product) => {
    const response = await request('/products', { method: 'POST', body: product })
    return toProduct((await response.json()) as MockApiProduct)
  },

  updateProduct: async (id, product) => {
    const response = await request(`/products/${id}`, { method: 'PUT', body: product })
    return toProduct((await response.json()) as MockApiProduct)
  },

  deleteProduct: async (id) => {
    await request(`/products/${id}`, { method: 'DELETE' })
  },
}

/** API Express local o desplegada; la URL incluye el prefijo /api. */
export const expressBackend = createExpressBackend(API_URL)

/** Elige el backend según VITE_API_PROVIDER (por defecto, json-server). */
export function getBackend(provider: string | undefined): ProductBackend {
  if (provider === 'express') return expressBackend
  return provider === 'mockapi' ? mockApiBackend : jsonServerBackend
}
