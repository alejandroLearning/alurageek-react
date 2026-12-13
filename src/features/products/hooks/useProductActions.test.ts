import { renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createProduct, deleteProduct, setProductStock, updateProduct } from '../api/productService'
import type { ProductInput } from '../types'
import { confirmDelete, showDeleted, showError, showSuccess } from '../lib/alerts'
import { useProductActions } from './useProductActions'

vi.mock('../api/productService', () => ({
  createProduct: vi.fn(),
  updateProduct: vi.fn(),
  deleteProduct: vi.fn(),
  setProductStock: vi.fn(),
}))

vi.mock('../lib/alerts', () => ({
  confirmDelete: vi.fn(),
  showSuccess: vi.fn(),
  showError: vi.fn(),
  showDeleted: vi.fn(),
}))

const PRODUCT: ProductInput = {
  name: 'Robot',
  priceCents: 2500,
  imageUrl: 'https://x.com/a.png',
}

function setup() {
  const reload = vi.fn()
  const applyStock = vi.fn()
  const playSound = vi.fn()
  const speak = vi.fn()
  const { result } = renderHook(() =>
    useProductActions({ reload, applyStock, playSound, speak }),
  )
  return { result, reload, applyStock, playSound, speak }
}

beforeEach(() => {
  vi.mocked(createProduct).mockResolvedValue({ id: '1', ...PRODUCT, stock: 10 })
  vi.mocked(updateProduct).mockResolvedValue({ id: '1', ...PRODUCT, stock: 10 })
  vi.mocked(deleteProduct).mockResolvedValue(undefined)
  vi.mocked(setProductStock).mockResolvedValue({ id: '1', ...PRODUCT, stock: 9 })
  vi.mocked(confirmDelete).mockResolvedValue(true)
})

describe('addProduct', () => {
  it('crea, avisa, recarga y devuelve true', async () => {
    const { result, reload, playSound, speak } = setup()

    const ok = await result.current.addProduct(PRODUCT)

    expect(ok).toBe(true)
    expect(createProduct).toHaveBeenCalledWith(PRODUCT)
    expect(playSound).toHaveBeenCalledWith('send_message')
    expect(reload).toHaveBeenCalled()
    expect(speak).toHaveBeenCalledWith('Producto registrado en la base de datos')
    expect(showSuccess).toHaveBeenCalled()
  })

  it('devuelve false y muestra error si la API falla', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.mocked(createProduct).mockRejectedValue(new Error('boom'))
    const { result, reload } = setup()

    const ok = await result.current.addProduct(PRODUCT)

    expect(ok).toBe(false)
    expect(reload).not.toHaveBeenCalled()
    expect(showError).toHaveBeenCalled()
  })
})

describe('editProduct', () => {
  it('actualiza y devuelve true', async () => {
    const { result, reload, playSound, speak } = setup()

    const ok = await result.current.editProduct('1', PRODUCT)

    expect(ok).toBe(true)
    expect(updateProduct).toHaveBeenCalledWith('1', PRODUCT)
    expect(playSound).toHaveBeenCalledWith('send_message')
    expect(reload).toHaveBeenCalled()
    expect(speak).toHaveBeenCalledWith('El producto ha sido actualizado')
    expect(showSuccess).toHaveBeenCalled()
  })

  it('devuelve false y muestra error si la API falla', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.mocked(updateProduct).mockRejectedValue(new Error('boom'))
    const { result } = setup()

    await expect(result.current.editProduct('1', PRODUCT)).resolves.toBe(false)
    expect(showError).toHaveBeenCalled()
  })
})

describe('removeProduct', () => {
  it('no borra si el usuario cancela la confirmación', async () => {
    vi.mocked(confirmDelete).mockResolvedValue(false)
    const { result, playSound } = setup()

    await result.current.removeProduct('1')

    expect(deleteProduct).not.toHaveBeenCalled()
    expect(playSound).not.toHaveBeenCalled()
    expect(showDeleted).not.toHaveBeenCalled()
  })

  it('borra, suena, recarga y confirma', async () => {
    const { result, reload, playSound, speak } = setup()

    await result.current.removeProduct('1')

    expect(deleteProduct).toHaveBeenCalledWith('1')
    expect(playSound).toHaveBeenCalledWith('eliminate')
    expect(reload).toHaveBeenCalled()
    expect(speak).toHaveBeenCalledWith('Producto eliminado de la base de datos')
    expect(showDeleted).toHaveBeenCalled()
  })

  it('muestra error si el borrado falla', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.mocked(deleteProduct).mockRejectedValue(new Error('boom'))
    const { result } = setup()

    await result.current.removeProduct('1')

    expect(showError).toHaveBeenCalled()
    expect(showDeleted).not.toHaveBeenCalled()
  })
})

describe('adjustStock', () => {
  it('envía el nuevo stock y actualiza la caché', async () => {
    vi.mocked(setProductStock).mockResolvedValue({
      id: '1',
      ...PRODUCT,
      stock: 3,
    })
    const { result, applyStock } = setup()
    const product = { id: '1', ...PRODUCT, stock: 4 }

    await result.current.adjustStock(product, -1)

    expect(setProductStock).toHaveBeenCalledWith('1', 3)
    expect(applyStock).toHaveBeenCalledWith('1', 3)
  })

  it('no baja de cero', async () => {
    const { result } = setup()

    await result.current.adjustStock({ id: '1', ...PRODUCT, stock: 0 }, -1)

    expect(setProductStock).not.toHaveBeenCalled()
  })

  it('muestra error si la API falla', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.mocked(setProductStock).mockRejectedValue(new Error('boom'))
    const { result, applyStock } = setup()

    await result.current.adjustStock({ id: '1', ...PRODUCT, stock: 4 }, 1)

    expect(applyStock).not.toHaveBeenCalled()
    expect(showError).toHaveBeenCalled()
  })
})
