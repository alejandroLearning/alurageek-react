import { useEffect, useState } from 'react'

/**
 * Devuelve el valor "con retraso": solo cambia cuando el valor original lleva
 * `delay` milisegundos sin modificarse.
 * Lo usamos en el buscador para no llamar a la API en cada letra que se escribe.
 */
export function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value)

  useEffect(() => {
    const timeoutId = setTimeout(() => setDebouncedValue(value), delay)
    // Si el valor cambia antes de cumplirse el tiempo, cancelamos el temporizador anterior.
    return () => clearTimeout(timeoutId)
  }, [value, delay])

  return debouncedValue
}
