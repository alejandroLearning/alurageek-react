import { useCallback, useEffect, useRef, useState } from 'react'
import { SEARCH_DELAY_MS, SPINNER_MIN_MS } from '@/shared/config'
import { useDebounce } from '@/shared/hooks/useDebounce'
import { getTotalCount, listProducts, searchProducts } from '../api/productService'
import { ITEMS_PER_PAGE } from '../constants'
import type { Product } from '../types'

/**
 * Hook que se encarga de LEER productos: lista paginada, búsqueda, total en stock,
 * estado de carga y errores. Reemplaza a getProducts.js, pagination.js y filterProduct.js.
 *
 * Idea clave: la lista depende de tres cosas (página, texto de búsqueda y "reloadKey").
 * Cuando cualquiera cambia, React vuelve a ejecutar el useEffect y pide los datos de nuevo.
 */
export function useProducts() {
  const [products, setProducts] = useState<Product[]>([])
  const [totalItems, setTotalItems] = useState(0) // total de productos en stock
  const [page, setPage] = useState(1)
  const [search, setSearchValue] = useState('') // lo que se ve escrito en el input
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0) // subirlo fuerza una recarga
  const hasLoaded = useRef(false)
  const pageShown = useRef(1) // página que ya está en pantalla, para saber si el usuario paginó

  // Buscamos 300 ms después de que el usuario deja de escribir.
  const debouncedSearch = useDebounce(search, SEARCH_DELAY_MS).trim()
  const isSearching = debouncedSearch !== ''

  useEffect(() => {
    // "ignore" evita que una respuesta lenta y vieja pise a una más reciente.
    let ignore = false

    async function load() {
      let keepLoading = false
      // Solo al paginar: la lista ya está y la respuesta es inmediata, así que
      // el spinner se queda al menos SPINNER_MIN_MS para que no parpadee.
      const holdSpinner = hasLoaded.current && !isSearching && page !== pageShown.current
      const startedAt = Date.now()
      setLoading(true)
      setError(null)

      try {
        if (isSearching) {
          // Modo búsqueda: todas las coincidencias, sin paginar (igual que tu app original).
          const [found, total] = await Promise.all([searchProducts(debouncedSearch), getTotalCount()])
          if (ignore) return
          setProducts(found)
          setTotalItems(total)
        } else {
          const data = await listProducts(page, ITEMS_PER_PAGE)
          if (ignore) return

          // Si borraste el último producto de la página, retrocede a la anterior.
          if (data.products.length === 0 && page > 1) {
            keepLoading = true
            setPage(page - 1)
            return
          }
          setProducts(data.products)
          setTotalItems(data.totalItems)
        }
      } catch (err) {
        if (ignore) return
        console.error('Error al cargar productos:', err)
        setError('No se pudo conectar con la API. ¿Ejecutaste "npm run server"?')
      } finally {
        if (!ignore && !keepLoading) {
          if (holdSpinner) {
            const remaining = SPINNER_MIN_MS - (Date.now() - startedAt)
            if (remaining > 0) await new Promise((resolve) => setTimeout(resolve, remaining))
          }
          if (!ignore) {
            hasLoaded.current = true
            pageShown.current = page
            setLoading(false)
          }
        }
      }
    }

    load()
    return () => {
      ignore = true
    }
  }, [page, debouncedSearch, isSearching, reloadKey])

  // Al cambiar el texto de búsqueda siempre volvemos a la página 1.
  const setSearch = useCallback((value: string) => {
    setSearchValue(value)
    setPage(1)
  }, [])

  // Las acciones (crear, editar, borrar) llaman a reload() para refrescar la lista.
  const reload = useCallback(() => setReloadKey((key) => key + 1), [])

  return { products, totalItems, page, setPage, search, setSearch, isSearching, loading, error, reload }
}
