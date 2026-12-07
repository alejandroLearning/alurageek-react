import { renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createProduct, deleteProduct, updateProduct } from '../services/productService'
import type { ProductInput } from '../types/product'
import { confirmDelete, showDeleted, showError, showSuccess } from '../utils/alerts'
import { useProductActions } from './useProductActions'

vi.mock('../services/productService', () => ({
  createProduct: vi.fn(),
  updateProduct: vi.fn(),
  deleteProduct: vi.fn(),
}))

vi.mock('../utils/alerts', () => ({
  confirmDelete: vi.fn(),
  showSuccess: vi.fn(),
  showError: vi.fn(),
  showDeleted: vi.fn(),
}))

const PRODUCT: ProductInput = {
  productName: 'Robot',
  productPrice: 25,
  productUrl: 'https://x.com/a.png',
}

function setup() {
  const reload = vi.fn()
  const playSound = vi.fn()
  const speak = vi.fn()
  const { result } = renderHook(() => useProductActions({ reload, playSound, speak }))
  return { result, reload, playSound, speak }
}

beforeEach(() => {
  vi.mocked(createProduct).mockResolvedValue({ id: '1', ...PRODUCT })
  vi.mocked(updateProduct).mockResolvedValue({ id: '1', ...PRODUCT })
  vi.mocked(deleteProduct).mockResolvedValue(undefined)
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
