import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  PreferencesProvider,
  type ItemsPerPage,
} from '@/shared/preferences'
import { getTotalCount, listProducts, searchProducts } from '../api/productService'
import type { Product } from '../types'
import { useProducts } from './useProducts'

vi.mock('../api/productService', () => ({
  listProducts: vi.fn(),
  searchProducts: vi.fn(),
  getTotalCount: vi.fn(),
}))

/** Cada test usa una caché limpia, sin reintentos y con sus preferencias. */
function createWrapper(itemsPerPage: ItemsPerPage = 6) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  })

  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <PreferencesProvider
        initialPreferences={{ theme: 'dark', itemsPerPage }}
      >
        <QueryClientProvider client={client}>{children}</QueryClientProvider>
      </PreferencesProvider>
    )
  }
}

beforeEach(() => {
  vi.mocked(listProducts).mockResolvedValue({ products: [], totalItems: 0 })
  vi.mocked(searchProducts).mockResolvedValue([])
  vi.mocked(getTotalCount).mockResolvedValue(0)
})

describe('useProducts', () => {
  it('carga la primera página al montar', async () => {
    const products: Product[] = [
      { id: '1', name: 'Robot', priceCents: 2500, imageUrl: 'https://x.com/a.png', stock: 4 },
    ]
    vi.mocked(listProducts).mockResolvedValue({ products, totalItems: 1 })

    const { result } = renderHook(() => useProducts(), { wrapper: createWrapper() })

    expect(result.current.loading).toBe(true)

    await waitFor(() => expect(result.current.loading).toBe(false))

    expect(listProducts).toHaveBeenCalledWith(1, 6)
    expect(result.current.products).toEqual(products)
    expect(result.current.totalItems).toBe(1)
    expect(result.current.error).toBeNull()
  })

  it('busca después del debounce y no pagina los resultados', async () => {
    const found: Product[] = [
      { id: '2', name: 'Robot', priceCents: 2500, imageUrl: 'https://x.com/a.png', stock: 4 },
    ]
    vi.mocked(searchProducts).mockResolvedValue(found)
    vi.mocked(getTotalCount).mockResolvedValue(9)

    const { result } = renderHook(() => useProducts(), { wrapper: createWrapper() })
    await waitFor(() => expect(result.current.loading).toBe(false))

    act(() => result.current.setSearch('robot'))

    expect(result.current.page).toBe(1)
    expect(result.current.isSearching).toBe(false)

    await waitFor(() => expect(searchProducts).toHaveBeenCalledWith('robot'), { timeout: 1500 })
    await waitFor(() => expect(result.current.isSearching).toBe(true))

    expect(result.current.products).toEqual(found)
    expect(result.current.totalItems).toBe(9)
  })

  it('vuelve a la página 1 al cambiar la búsqueda', async () => {
    const { result } = renderHook(() => useProducts(), { wrapper: createWrapper() })
    await waitFor(() => expect(result.current.loading).toBe(false))

    act(() => result.current.setPage(3))
    expect(result.current.page).toBe(3)

    act(() => result.current.setSearch('robot'))
    expect(result.current.page).toBe(1)
  })

  it('pide la página siguiente al cambiar de página', async () => {
    const { result } = renderHook(() => useProducts(), { wrapper: createWrapper() })
    await waitFor(() => expect(result.current.loading).toBe(false))

    act(() => result.current.setPage(2))

    await waitFor(() => expect(listProducts).toHaveBeenCalledWith(2, 6), { timeout: 2000 })
    await waitFor(() => expect(result.current.loading).toBe(false), { timeout: 2000 })
  })

  it('usa los productos por página de las preferencias', async () => {
    const { result } = renderHook(() => useProducts(), {
      wrapper: createWrapper(12),
    })
    await waitFor(() => expect(result.current.loading).toBe(false))

    expect(listProducts).toHaveBeenCalledWith(1, 12)
  })

  it('expone un mensaje de error si la API falla', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.mocked(listProducts).mockRejectedValue(new Error('boom'))

    const { result } = renderHook(() => useProducts(), { wrapper: createWrapper() })
    await waitFor(() => expect(result.current.loading).toBe(false))

    expect(result.current.error).toMatch(/No se pudo conectar con la API/)
    expect(result.current.products).toEqual([])
  })
})
