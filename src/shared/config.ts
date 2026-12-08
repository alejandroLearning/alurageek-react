// Configuración compartida por toda la app: si algo cambia (la URL de la API,
// tiempos de espera...), se cambia aquí y no hay que buscarlo por todo el proyecto.

// import.meta.env lee las variables del archivo ".env" (solo las que empiezan con VITE_).
// El "??" significa: "si no existe la variable, usa este valor por defecto".
// Por defecto apuntamos a la API Express local, que debe incluir el prefijo /api.
export const API_URL: string = import.meta.env.VITE_API_URL ?? 'http://localhost:4000/api'

// Milisegundos que esperamos tras dejar de escribir antes de buscar (debounce).
export const SEARCH_DELAY_MS = 300

/** Construye la URL de un archivo de public/ respetando el base de Vite. */
export function publicAsset(path: string): string {
  return `${import.meta.env.BASE_URL}${path.replace(/^\/+/, '')}`
}
