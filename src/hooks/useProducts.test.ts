import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { getTotalCount, listProducts, searchProducts } from '../services/productService'
import type { Product } from '../types/product'
import { useProducts } from './useProducts'

vi.mock('../services/productService', () => ({
  listProducts: vi.fn(),
  searchProducts: vi.fn(),
  getTotalCount: vi.fn(),
}))

beforeEach(() => {
  vi.mocked(listProducts).mockResolvedValue({ products: [], totalItems: 0 })
  vi.mocked(searchProducts).mockResolvedValue([])
  vi.mocked(getTotalCount).mockResolvedValue(0)
})

describe('useProducts', () => {
  it('carga la primera página al montar', async () => {
    const products: Product[] = [
      { id: '1', productName: 'Robot', productPrice: 25, productUrl: 'https://x.com/a.png' },
    ]
    vi.mocked(listProducts).mockResolvedValue({ products, totalItems: 1 })

    const { result } = renderHook(() => useProducts())

    expect(result.current.loading).toBe(true)

    await waitFor(() => expect(result.current.loading).toBe(false))

    expect(listProducts).toHaveBeenCalledWith(1, 6)
    expect(result.current.products).toEqual(products)
    expect(result.current.totalItems).toBe(1)
    expect(result.current.error).toBeNull()
  })

  it('busca después del debounce y no pagina los resultados', async () => {
    const found: Product[] = [
      { id: '2', productName: 'Robot', productPrice: 25, productUrl: 'https://x.com/a.png' },
    ]
    vi.mocked(searchProducts).mockResolvedValue(found)
    vi.mocked(getTotalCount).mockResolvedValue(9)

    const { result } = renderHook(() => useProducts())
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
    const { result } = renderHook(() => useProducts())
    await waitFor(() => expect(result.current.loading).toBe(false))

    act(() => result.current.setPage(3))
    expect(result.current.page).toBe(3)

    act(() => result.current.setSearch('robot'))
    expect(result.current.page).toBe(1)
  })

  it('pide la página siguiente al cambiar de página', async () => {
    const { result } = renderHook(() => useProducts())
    await waitFor(() => expect(result.current.loading).toBe(false))

    act(() => result.current.setPage(2))

    await waitFor(() => expect(listProducts).toHaveBeenCalledWith(2, 6), { timeout: 2000 })
    await waitFor(() => expect(result.current.loading).toBe(false), { timeout: 2000 })
  })

  it('expone un mensaje de error si la API falla', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.mocked(listProducts).mockRejectedValue(new Error('boom'))

    const { result } = renderHook(() => useProducts())
    await waitFor(() => expect(result.current.loading).toBe(false))

    expect(result.current.error).toMatch(/No se pudo conectar con la API/)
    expect(result.current.products).toEqual([])
  })
})
