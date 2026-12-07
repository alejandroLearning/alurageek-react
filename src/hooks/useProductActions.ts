import { useCallback } from 'react'
import { createProduct, deleteProduct, updateProduct } from '../services/productService'
import type { ProductInput } from '../types/product'
import { confirmDelete, showDeleted, showError, showSuccess } from '../utils/alerts'
import type { SoundName } from './useSound'

interface UseProductActionsOptions {
  reload: () => void
  playSound: (soundName: SoundName) => void
  speak: (message: string) => void
}

/**
 * Hook que se encarga de ESCRIBIR datos: crear, editar y borrar.
 * Cada acción hace lo mismo que hacían postProducts.js, updateProduct.js y deleteProducts.js:
 *   llamar a la API -> sonido -> refrescar la lista -> mensaje de voz -> alerta.
 *
 * Recibe de afuera (App.tsx) tres herramientas: reload, playSound y speak.
 * Así este archivo no necesita saber cómo funcionan; solo las usa.
 */
export function useProductActions({ reload, playSound, speak }: UseProductActionsOptions) {
  // Devuelve true si salió bien, false si falló (el formulario usa ese resultado
  // para saber si debe limpiarse o cerrarse).
  const addProduct = useCallback(
    async (data: ProductInput): Promise<boolean> => {
      try {
        await createProduct(data)
        playSound('send_message')
        reload()
        speak('Producto registrado en la base de datos')
        showSuccess('El producto se ha añadido correctamente.', { timer: 1000, timerProgressBar: true })
        return true
      } catch (error) {
        console.error(error)
        showError('Hubo un problema al añadir el producto.')
        return false
      }
    },
    [reload, playSound, speak],
  )

  const editProduct = useCallback(
    async (id: string, data: ProductInput): Promise<boolean> => {
      try {
        await updateProduct(id, data)
        playSound('send_message')
        reload()
        speak('El producto ha sido actualizado')
        showSuccess('El producto se actualizó correctamente.')
        return true
      } catch (error) {
        console.error('Error al actualizar el producto:', error)
        showError('No se pudo actualizar el producto. Inténtalo de nuevo.')
        return false
      }
    },
    [reload, playSound, speak],
  )

  const removeProduct = useCallback(
    async (id: string): Promise<void> => {
      // Primero preguntamos; si cancela, no hacemos nada.
      if (!(await confirmDelete())) return

      try {
        await deleteProduct(id)
        playSound('eliminate')
        reload()
        speak('Producto eliminado de la base de datos')
        showDeleted()
      } catch (error) {
        console.error('Ocurrió un error al intentar eliminar el producto:', error)
        showError('Ocurrió un error al intentar eliminar el producto.')
      }
    },
    [reload, playSound, speak],
  )

  return { addProduct, editProduct, removeProduct }
}
