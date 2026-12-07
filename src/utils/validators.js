// VALIDACIONES
// Son funciones "puras": reciben un valor y devuelven true/false. No tocan el DOM
// (a diferencia de tu validate.js original, que cambiaba clases con document.getElementById).
// En React, el componente decide cómo mostrar el error según este resultado.

// 3 a 13 caracteres: letras, números, guion, espacio o apóstrofe.
const NAME_REGEX = /^[a-zA-Z0-9\- ']{3,13}$/

export function validateName(name) {
  return NAME_REGEX.test(name)
}

// Número entero entre 0 y 99999. El campo no puede estar vacío.
export function validatePrice(price) {
  if (String(price).trim() === '') return false
  const number = Number(price)
  return Number.isInteger(number) && number >= 0 && number <= 99999
}

// Una URL es válida si el navegador logra construir un objeto URL con ella.
export function validateUrl(url) {
  try {
    new URL(url)
    return true
  } catch {
    return false
  }
}

/** Valida todo el formulario y devuelve el resultado de cada campo. */
export function validateProductForm({ name, price, url }) {
  return {
    name: validateName(name),
    price: validatePrice(price),
    url: validateUrl(url),
  }
}
