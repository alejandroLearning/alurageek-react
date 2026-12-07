// SERVICIO DE PRODUCTOS
// Es el ÚNICO archivo que sabe cómo hablar con la API (json-server).
// Ningún componente usa fetch directamente: si mañana cambias de API, solo tocas este archivo.
// Reemplaza a tu antiguo conexionDB.js.

import { API_URL } from '../config/config'
import type { Product, ProductInput } from '../types/product'

interface RequestOptions {
  method?: string
  body?: unknown
}

/**
 * Función interna que hace la petición y revisa si salió bien.
 * Si el servidor responde con error (404, 500...), lanza una excepción para que
 * quien la llamó pueda capturarla con try/catch.
 */
async function request(path: string, { method = 'GET', body }: RequestOptions = {}): Promise<Response> {
  const response = await fetch(`${API_URL}${path}`, {
    method,
    // Solo avisamos "te envío JSON" cuando realmente enviamos datos.
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })

  if (!response.ok) {
    throw new Error(`Error ${response.status} en ${method} ${path}`)
  }
  return response
}

export interface ProductPage {
  products: Product[]
  totalItems: number
}

/**
 * Trae UNA página de productos.
 * json-server entiende ?_page=2&_limit=6 y manda el total de registros en la
 * cabecera "X-Total-Count" (así no hace falta pedir toda la lista para contarla).
 */
export async function listProducts(page: number, limit: number): Promise<ProductPage> {
  const response = await request(`/products?_page=${page}&_limit=${limit}`)
  return {
    products: (await response.json()) as Product[],
    totalItems: Number(response.headers.get('X-Total-Count')) || 0,
  }
}

/** Cuenta cuántos productos hay en total (pide 1 solo y lee la cabecera X-Total-Count). */
export async function getTotalCount(): Promise<number> {
  const response = await request('/products?_page=1&_limit=1')
  return Number(response.headers.get('X-Total-Count')) || 0
}

/**
 * Busca productos cuyo nombre CONTENGA el texto (sin importar mayúsculas).
 * "_like" de json-server usa expresiones regulares, así que escapamos los caracteres
 * especiales (por ejemplo "+" o "(") para que escribir "c++" no rompa la búsqueda.
 */
export async function searchProducts(term: string): Promise<Product[]> {
  const safeTerm = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const response = await request(`/products?productName_like=${encodeURIComponent(safeTerm)}`)
  return (await response.json()) as Product[]
}

/** Crea un producto nuevo. json-server le asigna el id automáticamente. */
export async function createProduct(product: ProductInput): Promise<Product> {
  const response = await request('/products', { method: 'POST', body: product })
  return (await response.json()) as Product
}

/** Reemplaza los datos de un producto existente (PUT). */
export async function updateProduct(id: string, product: ProductInput): Promise<Product> {
  const response = await request(`/products/${id}`, { method: 'PUT', body: product })
  return (await response.json()) as Product
}

/** Elimina un producto por su id. */
export async function deleteProduct(id: string): Promise<void> {
  await request(`/products/${id}`, { method: 'DELETE' })
}
