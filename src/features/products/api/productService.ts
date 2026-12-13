// SERVICIO DE PRODUCTOS
// Punto único que usan los hooks para hablar con la API Express.
// Los componentes no saben cómo se construyen las peticiones.

import { expressBackend } from './expressBackend'

export type { ProductPage } from './expressBackend'

export const listProducts = expressBackend.listProducts
export const getTotalCount = expressBackend.getTotalCount
export const searchProducts = expressBackend.searchProducts
export const createProduct = expressBackend.createProduct
export const updateProduct = expressBackend.updateProduct
export const setProductStock = expressBackend.setProductStock
export const deleteProduct = expressBackend.deleteProduct
