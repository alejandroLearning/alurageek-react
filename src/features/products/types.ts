export interface Product {
  id: string
  name: string
  priceCents: number
  imageUrl: string
  stock: number
}

/**
 * Datos que se envían a la API al crear o actualizar (sin id).
 * El stock es opcional: el alta usa el valor por defecto y la edición normal
 * no lo toca; los botones de la tarjeta lo ajustan con `setProductStock`.
 */
export interface ProductInput {
  name: string
  priceCents: number
  imageUrl: string
  stock?: number
}

/** Valores del formulario: todo texto, tal como lo escribe el usuario. */
export interface ProductFormValues {
  name: string
  price: string
  url: string
}

/** A partir de cuántas unidades restantes se avisa en rojo. */
export const LOW_STOCK_THRESHOLD = 3

export function isLowStock(stock: number): boolean {
  return stock <= LOW_STOCK_THRESHOLD
}
