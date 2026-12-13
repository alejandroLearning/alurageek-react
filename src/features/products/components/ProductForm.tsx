import { useState } from 'react'
import type { FormEvent } from 'react'
import FormField from '@/shared/components/FormField'
import type { SoundName } from '@/shared/hooks/useSound'
import { useI18n } from '@/shared/i18n'
import type { ProductFormValues, ProductInput } from '../types'
import { validateProductForm } from '../lib/validators'

const EMPTY_FORM: ProductFormValues = { name: '', price: '', url: '', stock: '' }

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
  const { t } = useI18n()
  const [values, setValues] = useState<ProductFormValues>(EMPTY_FORM)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const validity = validateProductForm(values)
  const isFormValid =
    validity.name && validity.price && validity.url && validity.stock
  const hasData =
    values.name.length > 0 ||
    values.price.length > 0 ||
    values.url.length > 0 ||
    values.stock.length > 0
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
      stock: Number(values.stock),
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
        {t('productForm.title')}
      </h2>

      <FormField
        iconSrc="https://cdn.lordicon.com/jprtoagx.json"
        name="product-name"
        placeholder={t('productForm.namePlaceholder')}
        label={t('productForm.nameLabel')}
        value={values.name}
        onChange={handleChange('name')}
        isValid={validity.name}
        errorMessage={t('productForm.nameError')}
      />

      <FormField
        iconSrc="https://cdn.lordicon.com/bsdkzyjd.json"
        name="product-price"
        placeholder={t('productForm.pricePlaceholder')}
        label={t('productForm.priceLabel')}
        inputMode="numeric"
        value={values.price}
        onChange={handleChange('price')}
        isValid={validity.price}
        errorMessage={t('productForm.priceError')}
      />

      <FormField
        iconSrc="https://cdn.lordicon.com/bsdkzyjd.json"
        name="product-stock"
        placeholder={t('productForm.stockPlaceholder')}
        label={t('productForm.stockLabel')}
        inputMode="numeric"
        value={values.stock}
        onChange={handleChange('stock')}
        isValid={validity.stock}
        errorMessage={t('productForm.stockError')}
      />

      <FormField
        iconSrc="https://cdn.lordicon.com/rszslpey.json"
        name="product-image"
        placeholder={t('productForm.imagePlaceholder')}
        label={t('productForm.imageLabel')}
        value={values.url}
        onChange={handleChange('url')}
        isValid={validity.url}
        errorMessage={t('productForm.imageError')}
      />

      <div className="button_pair">
        <button
          type="submit"
          className={`bttn_send bttn_base ${isFormValid ? '' : 'disabled'}`}
          disabled={!isFormValid || isSubmitting}
          aria-label={t('productForm.submitAria')}
        >
          {t('productForm.submit')}
        </button>

        <button
          type="button"
          className={`bttn_clean bttn_base ${canClean ? '' : 'disabled'}`}
          onClick={handleClean}
          aria-label={t('productForm.cleanAria')}
          disabled={!canClean}
        >
          {t('productForm.clean')}
        </button>
      </div>
    </form>
  )
}
