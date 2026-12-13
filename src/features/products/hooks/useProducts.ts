import {
  keepPreviousData,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { useCallback, useEffect, useState } from 'react'
import { SEARCH_DELAY_MS } from '@/shared/config'
import { useDebounce } from '@/shared/hooks/useDebounce'
import { useI18n } from '@/shared/i18n'
import { usePreferences } from '@/shared/preferences'
import { listProducts, searchProducts } from '../api/productService'
import type { Product } from '../types'

interface ProductsPageData {
  products: Product[]
  totalItems: number
  stockTotal: number
}

/**
 * Lee productos de la API: lista paginada, búsqueda, total y errores.
 *
 * TanStack Query guarda el resultado por página/búsqueda, así que volver a una
 * página ya visitada es instantáneo. Mientras llega una página nueva se sigue
 * mostrando la anterior (keepPreviousData) para que la lista no parpadee.
 */
export function useProducts() {
  const { t } = useI18n()
  const { itemsPerPage } = usePreferences()
  const [page, setPage] = useState(1)
  // Cambiar cuántos productos caben por página invalida la posición actual.
  // Se ajusta durante el render (patrón de React) para no encadenar efectos.
  const [lastItemsPerPage, setLastItemsPerPage] = useState(itemsPerPage)
  if (lastItemsPerPage !== itemsPerPage) {
    setLastItemsPerPage(itemsPerPage)
    setPage(1)
  }
  const [search, setSearchValue] = useState('')
  const queryClient = useQueryClient()

  // Buscamos 300 ms después de que el usuario deja de escribir.
  const debouncedSearch = useDebounce(search, SEARCH_DELAY_MS).trim()
  const isSearching = debouncedSearch !== ''

  const { data, isPending, isFetching, isError, isPlaceholderData } = useQuery({
    queryKey: ['products', { page, search: debouncedSearch, itemsPerPage }],
    queryFn: async () => {
      if (isSearching) {
        // Modo búsqueda: todas las coincidencias (hasta 48), sin paginar.
        return searchProducts(debouncedSearch)
      }

      return listProducts(page, itemsPerPage)
    },
    placeholderData: keepPreviousData,
  })

  // Si se borró el último producto de la página, retrocede a la anterior.
  // Se espera a que la respuesta sea real: con keepPreviousData, `data` puede
  // ser todavía la página anterior mientras la nueva está cargando.
  useEffect(() => {
    if (
      !isSearching &&
      !isPlaceholderData &&
      !isFetching &&
      data &&
      data.products.length === 0 &&
      page > 1
    ) {
      // En un tick, para no encadenar renders síncronos dentro del efecto.
      const timer = setTimeout(() => {
        setPage((current) => Math.max(1, current - 1))
      }, 0)

      return () => clearTimeout(timer)
    }
  }, [data, isFetching, isPlaceholderData, isSearching, page])

  // Al cambiar el texto de búsqueda siempre volvemos a la página 1.
  const setSearch = useCallback((value: string) => {
    setSearchValue(value)
    setPage(1)
  }, [])

  // Crear, editar o borrar invalida la caché para volver a pedir los datos.
  const reload = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: ['products'] })
  }, [queryClient])

  // Actualiza el stock en las listas ya cargadas sin volver a pedir toda la
  // página (los botones +/- deben responder al instante).
  const applyStock = useCallback(
    (id: string, stock: number) => {
      queryClient.setQueriesData<ProductsPageData>(
        { queryKey: ['products'] },
        (current) => {
          if (!current) return current

          const previous = current.products.find(
            (product) => product.id === id,
          )

          if (!previous || previous.stock === stock) return current

          const products = current.products.map((product) =>
            product.id === id ? { ...product, stock } : product,
          )

          return {
            ...current,
            products,
            // El contador "En stock" del panel refleja el total de unidades.
            stockTotal: Math.max(0, current.stockTotal + stock - previous.stock),
          }
        },
      )
    },
    [queryClient],
  )

  return {
    products: data?.products ?? [],
    totalItems: data?.totalItems ?? 0,
    stockTotal: data?.stockTotal ?? 0,
    page,
    setPage,
    search,
    setSearch,
    isSearching,
    loading: isPending || isFetching,
    error: isError ? t('catalog.connectionError') : null,
    reload,
    applyStock,
  }
}
