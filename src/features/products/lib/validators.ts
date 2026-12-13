// VALIDACIONES
// Son funciones "puras": reciben un valor y devuelven true/false. No tocan el DOM
// (a diferencia de tu validate.js original, que cambiaba clases con document.getElementById).
// En React, el componente decide cómo mostrar el error según este resultado.

import type { ProductFormValues } from '../types'

// 3 a 13 caracteres: letras, números, guion, espacio o apóstrofe.
const NAME_REGEX = /^[a-zA-Z0-9\- ']{3,13}$/

export function validateName(name: string): boolean {
  return NAME_REGEX.test(name)
}

// Número entero entre 0 y 99999. El campo no puede estar vacío.
export function validatePrice(price: string | number): boolean {
  if (String(price).trim() === '') return false
  const number = Number(price)
  return Number.isInteger(number) && number >= 0 && number <= 99999
}

// Una URL es válida si el navegador logra construir un objeto URL con ella.
export function validateUrl(url: string): boolean {
  try {
    new URL(url)
    return true
  } catch {
    return false
  }
}

// Unidades iniciales: entero entre 0 y 1000000 (mismo límite que la API).
export function validateStock(stock: string | number): boolean {
  if (String(stock).trim() === '') return false
  const number = Number(stock)
  return Number.isInteger(number) && number >= 0 && number <= 1_000_000
}

export interface ProductFormValidity {
  name: boolean
  price: boolean
  url: boolean
  stock: boolean
}

/** Valida todo el formulario y devuelve el resultado de cada campo. */
export function validateProductForm({ name, price, url, stock }: ProductFormValues): ProductFormValidity {
  return {
    name: validateName(name),
    price: validatePrice(price),
    url: validateUrl(url),
    stock: validateStock(stock),
  }
}
