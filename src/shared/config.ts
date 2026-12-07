// Configuración compartida por toda la app: si algo cambia (la URL de la API,
// tiempos de espera...), se cambia aquí y no hay que buscarlo por todo el proyecto.

// import.meta.env lee las variables del archivo ".env" (solo las que empiezan con VITE_).
// El "??" significa: "si no existe la variable, usa este valor por defecto".
export const API_URL: string = import.meta.env.VITE_API_URL ?? 'http://localhost:3001'

// Milisegundos que esperamos tras dejar de escribir antes de buscar (debounce).
export const SEARCH_DELAY_MS = 300

// Tiempo mínimo del spinner al cambiar de página. La API local responde al instante
// y, si no, el icono parpadea y la lista desaparece un momento.
export const SPINNER_MIN_MS = 600

/** Construye la URL de un archivo de public/ respetando el base de Vite. */
export function publicAsset(path: string): string {
  return `${import.meta.env.BASE_URL}${path.replace(/^\/+/, '')}`
}
