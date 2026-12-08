import { useState } from 'react'
import type { FormEvent } from 'react'
import FormField from '@/shared/components/FormField'
import type { SoundName } from '@/shared/hooks/useSound'
import type { ProductFormValues, ProductInput } from '../types'
import { validateProductForm } from '../lib/validators'

const EMPTY_FORM: ProductFormValues = { name: '', price: '', url: '' }

interface ProductFormProps {
  onSubmit: (product: ProductInput) => Promise<boolean>
  playSound: (soundName: SoundName) => void
}

/**
 * Formulario "AGREGAR PRODUCTO".
 *
 * - Cada input es "controlado": su valor vive en el estado `values` de React.
 * - La validez NO se guarda en estado: se calcula en cada render a partir de `values`.
 *   Así el botón "Enviar" se habilita solo cuando los tres campos son válidos.
 *
 * Props:
 *   onSubmit(producto) -> debe devolver una promesa con true/false (viene de useProductActions)
 *   playSound          -> para el sonido del botón "Limpiar"
 */
export default function ProductForm({ onSubmit, playSound }: ProductFormProps) {
  const [values, setValues] = useState<ProductFormValues>(EMPTY_FORM)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const validity = validateProductForm(values)
  const isFormValid = validity.name && validity.price && validity.url
  const hasData = values.name.length > 0 || values.price.length > 0 || values.url.length > 0
  const canClean = hasData && !isSubmitting

  // Devuelve una función que actualiza SOLO el campo indicado, conservando los demás.
  const handleChange =
    (field: keyof ProductFormValues) =>
    (value: string): void =>
      setValues((current) => ({ ...current, [field]: value }))

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault() // evita que el navegador recargue la página
    if (!isFormValid || isSubmitting) return

    setIsSubmitting(true)
    const wasCreated = await onSubmit({
      name: values.name.trim(),
      priceCents: Math.round(Number(values.price) * 100),
      imageUrl: values.url.trim(),
    })
    setIsSubmitting(false)

    if (wasCreated) setValues(EMPTY_FORM) // solo limpiamos si se guardó bien
  }

  function handleClean() {
    if (!canClean) return

    setValues(EMPTY_FORM)
    playSound('clean')
  }

  return (
    <form className="product-form" aria-labelledby="add-product-title" onSubmit={handleSubmit} autoComplete="off">
      <h2 id="add-product-title" className="product-form__title title">
        AGREGAR PRODUCTO:
      </h2>

      <FormField
        iconSrc="https://cdn.lordicon.com/jprtoagx.json"
        name="product-name"
        placeholder="Producto..."
        label="Product Name"
        value={values.name}
        onChange={handleChange('name')}
        isValid={validity.name}
        errorMessage="Digitar de 3 a 13 caracteres, letras, números, - ó '."
      />

      <FormField
        iconSrc="https://cdn.lordicon.com/bsdkzyjd.json"
        name="product-price"
        placeholder="Precio..."
        label="Product Price"
        inputMode="numeric"
        value={values.price}
        onChange={handleChange('price')}
        isValid={validity.price}
        errorMessage="Digitar número entero positivo, y menor a 99999."
      />

      <FormField
        iconSrc="https://cdn.lordicon.com/rszslpey.json"
        name="product-image"
        placeholder="Imagen-URL..."
        label="Product Image URL"
        value={values.url}
        onChange={handleChange('url')}
        isValid={validity.url}
        errorMessage="Por favor, introduce una URL válida."
      />

      <div className="button_pair">
        <button
          type="submit"
          className={`bttn_send bttn_base ${isFormValid ? '' : 'disabled'}`}
          disabled={!isFormValid || isSubmitting}
          aria-label="Send Product"
        >
          Enviar
        </button>

        <button
          type="button"
          className={`bttn_clean bttn_base ${canClean ? '' : 'disabled'}`}
          onClick={handleClean}
          aria-label="Clear Form"
          disabled={!canClean}
        >
          Limpiar
        </button>
      </div>
    </form>
  )
}
