// Configuración central: si algo cambia (la URL de la API, cuántos productos por página...),
// se cambia aquí y no hay que buscarlo por toda la app.

// import.meta.env lee las variables del archivo ".env" (solo las que empiezan con VITE_).
// El "??" significa: "si no existe la variable, usa este valor por defecto".
export const API_URL: string = import.meta.env.VITE_API_URL ?? 'http://localhost:3001'

// Productos que se muestran por página (en tu app original también eran 6).
export const ITEMS_PER_PAGE = 6

// Milisegundos que esperamos tras dejar de escribir antes de buscar (debounce).
export const SEARCH_DELAY_MS = 300

// Tiempo mínimo del spinner al cambiar de página. La API local responde al instante
// y, si no, el icono parpadea y la lista desaparece un momento.
export const SPINNER_MIN_MS = 600
