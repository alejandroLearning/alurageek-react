import { useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import type { Product, ProductFormValues, ProductInput } from '../../types/product'
import { showError } from '../../utils/alerts'

interface UpdateProductModalProps {
  product: Product
  onClose: () => void
  onSubmit: (id: string, product: ProductInput) => Promise<boolean>
}

/**
 * Modal "ACTUALIZAR PRODUCTO".
 * App.tsx solo lo dibuja mientras hay un producto seleccionado (`{editing && <UpdateProductModal ... />}`),
 * por eso no necesita abrir/cerrarse con display:none como el original.
 * Al aparecer, sus campos arrancan con los datos del producto: no hace falta volver a pedirlos a la API.
 */
export default function UpdateProductModal({ product, onClose, onSubmit }: UpdateProductModalProps) {
  const [values, setValues] = useState<ProductFormValues>({
    name: product.productName,
    price: String(product.productPrice),
    url: product.productUrl,
  })

  // ¿El usuario cambió algo respecto a los datos originales?
  const hasChanges =
    values.name !== product.productName ||
    values.price !== String(product.productPrice) ||
    values.url !== product.productUrl

  const handleChange =
    (field: keyof ProductFormValues) =>
    (event: ChangeEvent<HTMLInputElement>): void =>
      setValues((current) => ({ ...current, [field]: event.target.value }))

  // Si hay cambios sin guardar, pedimos confirmación antes de cerrar.
  function requestClose() {
    if (!hasChanges || window.confirm('¿Estás seguro de que deseas cerrar sin guardar los cambios?')) {
      onClose()
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!values.name.trim() || values.price === '' || !values.url.trim()) {
      await showError('Todos los campos son obligatorios.')
      return
    }

    const wasUpdated = await onSubmit(product.id, {
      productName: values.name.trim(),
      productPrice: Number(values.price),
      productUrl: values.url.trim(),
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
        <span className="modal-close-btn" onClick={requestClose} role="button" aria-label="Cerrar">
          &times;
        </span>
        <h2 id="modal-title">ACTUALIZAR PRODUCTO</h2>

        <form className="modal-form" onSubmit={handleSubmit}>
          <label htmlFor="productNameUpdate">Nombre del producto:</label>
          <input
            type="text"
            id="productNameUpdate"
            value={values.name}
            onChange={handleChange('name')}
            required
          />

          <label htmlFor="productPriceUpdate">Precio:</label>
          <input
            type="number"
            id="productPriceUpdate"
            value={values.price}
            onChange={handleChange('price')}
            required
          />

          <label htmlFor="productUrlUpdate">URL de la imagen:</label>
          <input type="url" id="productUrlUpdate" value={values.url} onChange={handleChange('url')} required />

          <button type="submit">Actualizar</button>
        </form>
      </div>
    </div>
  )
}
