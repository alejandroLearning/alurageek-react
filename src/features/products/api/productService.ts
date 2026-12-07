// SERVICIO DE PRODUCTOS
// Es el ÚNICO punto de entrada que usa la app para hablar con la API.
// El backend real se elige con VITE_API_PROVIDER:
//   - json-server -> desarrollo local
//   - mockapi     -> producción (GitHub Pages)
// Los componentes no saben cuál está activo.

import { getBackend } from './backends'

export type { ProductBackend, ProductPage } from './backends'

const backend = getBackend(import.meta.env.VITE_API_PROVIDER)

export const listProducts = backend.listProducts
export const getTotalCount = backend.getTotalCount
export const searchProducts = backend.searchProducts
export const createProduct = backend.createProduct
export const updateProduct = backend.updateProduct
export const deleteProduct = backend.deleteProduct
