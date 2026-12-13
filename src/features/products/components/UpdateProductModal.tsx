import { useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { useI18n } from '@/shared/i18n'
import type { Product, ProductFormValues, ProductInput } from '../types'
import { showError } from '../lib/alerts'

interface UpdateProductModalProps {
  product: Product
  onClose: () => void
  onSubmit: (id: string, product: ProductInput) => Promise<boolean>
}

/** La edición normal no toca el stock; solo reutiliza los tres campos de texto. */
type EditValues = Omit<ProductFormValues, 'stock'>

/**
 * Modal "ACTUALIZAR PRODUCTO".
 * App.tsx solo lo dibuja mientras hay un producto seleccionado (`{editing && <UpdateProductModal ... />}`),
 * por eso no necesita abrir/cerrarse con display:none como el original.
 * Al aparecer, sus campos arrancan con los datos del producto: no hace falta volver a pedirlos a la API.
 */
export default function UpdateProductModal({ product, onClose, onSubmit }: UpdateProductModalProps) {
  const { t } = useI18n()
  const [values, setValues] = useState<EditValues>({
    name: product.name,
    price: String(product.priceCents / 100),
    url: product.imageUrl,
  })

  // ¿El usuario cambió algo respecto a los datos originales?
  const hasChanges =
    values.name !== product.name ||
    values.price !== String(product.priceCents / 100) ||
    values.url !== product.imageUrl

  const handleChange =
    (field: keyof EditValues) =>
    (event: ChangeEvent<HTMLInputElement>): void =>
      setValues((current) => ({ ...current, [field]: event.target.value }))

  // Si hay cambios sin guardar, pedimos confirmación antes de cerrar.
  function requestClose() {
    if (!hasChanges || window.confirm(t('modal.discard'))) {
      onClose()
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!values.name.trim() || values.price === '' || !values.url.trim()) {
      await showError(t('modal.required'), {
        title: t('common.error'),
        accept: t('common.accept'),
      })
      return
    }

    const wasUpdated = await onSubmit(product.id, {
      name: values.name.trim(),
      priceCents: Math.round(Number(values.price) * 100),
      imageUrl: values.url.trim(),
    })
    if (wasUpdated) onClose()
  }

  return (
    // Clic en el fondo oscuro = cerrar. `target === currentTarget` asegura que el clic fue en el fondo
    // y no dentro del contenido blanco.
    <div
      className="modal-container"
      onClick={(event) => event.target === event.currentTarget && requestClose()}
    >
      <div className="modal-content" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <span className="modal-close-btn" onClick={requestClose} role="button" aria-label={t('modal.close')}>
          &times;
        </span>
        <h2 id="modal-title">{t('modal.title')}</h2>

        <form className="modal-form" onSubmit={handleSubmit}>
          <label htmlFor="nameUpdate">{t('modal.name')}</label>
          <input
            type="text"
            id="nameUpdate"
            value={values.name}
            onChange={handleChange('name')}
            required
          />

          <label htmlFor="priceUpdate">{t('modal.price')}</label>
          <input
            type="number"
            id="priceUpdate"
            value={values.price}
            onChange={handleChange('price')}
            required
          />

          <label htmlFor="urlUpdate">{t('modal.image')}</label>
          <input type="url" id="urlUpdate" value={values.url} onChange={handleChange('url')} required />

          <button type="submit">{t('modal.update')}</button>
        </form>
      </div>
    </div>
  )
}
