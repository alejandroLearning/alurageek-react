import { useCallback, useEffect, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { useI18n } from '@/shared/i18n'
import { formatPrice } from '../lib/format'
import type { Product, ProductFormValues, ProductInput } from '../types'
import { confirmDiscard, showError } from '../lib/alerts'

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
  const { t, locale } = useI18n()
  const [values, setValues] = useState<EditValues>({
    name: product.name,
    price: String(product.priceCents / 100),
    url: product.imageUrl,
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const firstFieldRef = useRef<HTMLInputElement>(null)

  // ¿El usuario cambió algo respecto a los datos originales?
  const hasChanges =
    values.name !== product.name ||
    values.price !== String(product.priceCents / 100) ||
    values.url !== product.imageUrl

  const requestClose = useCallback(async () => {
    if (isSubmitting) return
    if (!hasChanges) {
      onClose()
      return
    }

    const discard = await confirmDiscard({
      title: t('modal.discardTitle'),
      text: t('modal.discard'),
      confirm: t('modal.discardConfirm'),
      cancel: t('common.cancel'),
    })
    if (discard) onClose()
  }, [hasChanges, isSubmitting, onClose, t])

  // Bloquea el scroll del fondo y devuelve el foco al cerrar.
  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null
    const previousOverflow = document.body.style.overflow

    document.body.style.overflow = 'hidden'
    firstFieldRef.current?.focus()

    return () => {
      document.body.style.overflow = previousOverflow
      previouslyFocused?.focus()
    }
  }, [])

  // Escape cierra igual que el fondo o la cruz.
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        void requestClose()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [requestClose])

  // Una URL nueva vuelve a intentar cargar la miniatura sin tocar el estado
  // desde un efecto: el fallo queda asociado a la URL que lo provocó.
  const previewFailed = failedUrl === values.url

  const handleChange =
    (field: keyof EditValues) =>
    (event: ChangeEvent<HTMLInputElement>): void =>
      setValues((current) => ({ ...current, [field]: event.target.value }))

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isSubmitting) return

    if (!values.name.trim() || values.price === '' || !values.url.trim()) {
      await showError(t('modal.required'), {
        title: t('common.error'),
        accept: t('common.accept'),
      })
      return
    }

    setIsSubmitting(true)
    try {
      const wasUpdated = await onSubmit(product.id, {
        name: values.name.trim(),
        priceCents: Math.round(Number(values.price) * 100),
        imageUrl: values.url.trim(),
      })
      if (wasUpdated) onClose()
    } finally {
      setIsSubmitting(false)
    }
  }

  const previewPriceCents =
    values.price === ''
      ? product.priceCents
      : Math.round(Number(values.price) * 100)
  const previewPrice = Number.isFinite(previewPriceCents)
    ? formatPrice(previewPriceCents, locale)
    : formatPrice(product.priceCents, locale)

  return (
    // Clic en el fondo oscuro = cerrar. `target === currentTarget` asegura que el clic fue en el fondo
    // y no dentro del panel.
    <div
      className="modal-container"
      onClick={(event) => event.target === event.currentTarget && void requestClose()}
    >
      <div
        className="modal-content"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        aria-describedby="modal-text"
      >
        <header className="modal-header">
          <div className="modal-header__copy">
            <p className="modal-eyebrow">{t('modal.eyebrow')}</p>
            <h2 id="modal-title">{t('modal.title')}</h2>
            <p className="modal-text" id="modal-text">
              {t('modal.text')}
            </p>
          </div>

          <button
            type="button"
            className="modal-close-btn"
            onClick={() => void requestClose()}
            aria-label={t('modal.close')}
          >
            <i className="fa-solid fa-xmark" aria-hidden="true"></i>
          </button>
        </header>

        <div className="modal-body">
          <figure className="modal-preview">
            <div className="modal-preview__frame">
              {previewFailed ? (
                <i
                  className="fa-regular fa-image modal-preview__fallback"
                  aria-hidden="true"
                ></i>
              ) : (
                <img
                  className="modal-preview__image"
                  src={values.url}
                  alt=""
                  onError={() => setFailedUrl(values.url)}
                />
              )}
            </div>
            <figcaption>
              <span className="modal-preview__label">{t('modal.preview')}</span>
              <span className="modal-preview__name">
                {values.name.trim() || product.name}
              </span>
              <span className="modal-preview__price">{previewPrice}</span>
            </figcaption>
          </figure>

          <form className="modal-form" onSubmit={handleSubmit} autoComplete="off">
            <label htmlFor="nameUpdate">{t('modal.name')}</label>
            <input
              ref={firstFieldRef}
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
              min="0"
              step="0.01"
              inputMode="decimal"
              required
            />

            <label htmlFor="urlUpdate">{t('modal.image')}</label>
            <input
              type="url"
              id="urlUpdate"
              value={values.url}
              onChange={handleChange('url')}
              required
            />

            <div className="modal-form__actions">
              <button
                type="button"
                className="modal-cancel"
                onClick={() => void requestClose()}
              >
                {t('common.cancel')}
              </button>
              <button type="submit" className="modal-submit" disabled={isSubmitting}>
                {isSubmitting ? t('modal.saving') : t('modal.update')}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
