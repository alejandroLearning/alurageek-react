// Configuración compartida por toda la app: si algo cambia (la URL de la API,
// tiempos de espera...), se cambia aquí y no hay que buscarlo por todo el proyecto.

// import.meta.env lee las variables del archivo ".env" (solo las que empiezan con VITE_).
// El "??" significa: "si no existe la variable, usa este valor por defecto".
// Usamos una ruta relativa para que funcione igual en local (proxy de Vite) y en
// producción (proxy de Vercel). Así el navegador nunca habla con otro dominio.
export const API_URL: string = import.meta.env.VITE_API_URL ?? '/api'

// Milisegundos que esperamos tras dejar de escribir antes de buscar (debounce).
export const SEARCH_DELAY_MS = 300

/** Construye la URL de un archivo de public/ respetando el base de Vite. */
export function publicAsset(path: string): string {
  return `${import.meta.env.BASE_URL}${path.replace(/^\/+/, '')}`
}
