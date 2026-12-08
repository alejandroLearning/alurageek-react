export interface Product {
  id: string
  name: string
  priceCents: number
  imageUrl: string
}

/** Datos que se envían a la API al crear o actualizar (sin id). */
export type ProductInput = Omit<Product, 'id'>

/** Valores del formulario: todo texto, tal como lo escribe el usuario. */
export interface ProductFormValues {
  name: string
  price: string
  url: string
}
