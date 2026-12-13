import { useCallback } from 'react'
import type { SoundName } from '@/shared/hooks/useSound'
import { useI18n } from '@/shared/i18n'
import {
  createProduct,
  deleteProduct,
  setProductStock,
  updateProduct,
} from '../api/productService'
import type { Product, ProductInput } from '../types'
import { confirmDelete, showDeleted, showError, showSuccess } from '../lib/alerts'
import { productErrorKey } from '../lib/errors'

interface UseProductActionsOptions {
  reload: () => void
  applyStock: (id: string, stock: number) => void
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
export function useProductActions({ reload, applyStock, playSound, speak }: UseProductActionsOptions) {
  const { t, language } = useI18n()
  // Devuelve true si salió bien, false si falló (el formulario usa ese resultado
  // para saber si debe limpiarse o cerrarse).
  const addProduct = useCallback(
    async (data: ProductInput): Promise<boolean> => {
      try {
        await createProduct(data)
        playSound('send_message')
        reload()
        // La voz natural disponible sigue siendo española; en inglés no hablamos.
        if (language === 'es') speak('Producto registrado en la base de datos')
        showSuccess(t('alerts.added'), {
          title: t('common.success'),
          confirmButtonText: t('common.accept'),
          timer: 1000,
          timerProgressBar: true,
        })
        return true
      } catch (error) {
        console.error(error)
        showError(t(productErrorKey(error) ?? 'alerts.addError'), {
          title: t('common.error'),
          accept: t('common.accept'),
        })
        return false
      }
    },
    [language, reload, playSound, speak, t],
  )

  const editProduct = useCallback(
    async (id: string, data: ProductInput): Promise<boolean> => {
      try {
        await updateProduct(id, data)
        playSound('send_message')
        reload()
        if (language === 'es') speak('El producto ha sido actualizado')
        showSuccess(t('alerts.updated'), {
          title: t('common.success'),
          confirmButtonText: t('common.accept'),
        })
        return true
      } catch (error) {
        console.error('Error al actualizar el producto:', error)
        showError(t(productErrorKey(error) ?? 'alerts.updateError'), {
          title: t('common.error'),
          accept: t('common.accept'),
        })
        return false
      }
    },
    [language, reload, playSound, speak, t],
  )

  const adjustStock = useCallback(
    async (product: Product, delta: number): Promise<void> => {
      const stock = Math.max(0, product.stock + delta)

      if (stock === product.stock) return

      try {
        const updated = await setProductStock(product.id, stock)
        applyStock(updated.id, updated.stock)
      } catch (error) {
        console.error('No se pudo actualizar el stock:', error)
        showError(t('alerts.stockError'), {
          title: t('common.error'),
          accept: t('common.accept'),
        })
      }
    },
    [applyStock, t],
  )

  const removeProduct = useCallback(
    async (id: string): Promise<void> => {
      // Primero preguntamos; si cancela, no hacemos nada.
      const confirmed = await confirmDelete({
        title: t('alerts.confirmTitle'),
        text: t('alerts.confirmText'),
        confirm: t('alerts.confirmDelete'),
        cancel: t('common.cancel'),
      })
      if (!confirmed) return

      try {
        await deleteProduct(id)
        playSound('eliminate')
        reload()
        if (language === 'es') speak('Producto eliminado de la base de datos')
        showDeleted(
          {
            title: t('alerts.deletedTitle'),
            accept: t('common.accept'),
          },
          t('alerts.deleted'),
        )
      } catch (error) {
        console.error('Ocurrió un error al intentar eliminar el producto:', error)
        showError(t('alerts.deleteError'), {
          title: t('common.error'),
          accept: t('common.accept'),
        })
      }
    },
    [language, reload, playSound, speak, t],
  )

  return { addProduct, editProduct, removeProduct, adjustStock }
}
