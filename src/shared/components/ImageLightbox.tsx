import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useI18n } from '@/shared/i18n'

interface ImageLightboxProps {
  src: string
  alt: string
  onClose: () => void
}

/**
 * Visor de imagen a pantalla completa.
 *
 * Se dibuja con `createPortal` directamente en <body> porque las cards usan
 * `filter` al hacer hover, y un elemento `position: fixed` dentro de un ancestro
 * con `filter` se posicionaría respecto a la card en lugar de la ventana.
 */
export default function ImageLightbox({ src, alt, onClose }: ImageLightboxProps) {
  const { t } = useI18n()
  const closeButtonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null
    const previousOverflow = document.body.style.overflow

    document.body.style.overflow = 'hidden'
    closeButtonRef.current?.focus()

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      previouslyFocused?.focus()
    }
  }, [onClose])

  return createPortal(
    <div
      className="lightbox"
      role="dialog"
      aria-modal="true"
      aria-label={t('catalog.lightboxAria', { name: alt })}
      onClick={(event) => event.target === event.currentTarget && onClose()}
    >
      <div className="lightbox__panel">
        <button
          ref={closeButtonRef}
          type="button"
          className="lightbox__close"
          onClick={onClose}
          aria-label={t('catalog.closeImage')}
        >
          <i className="fa-solid fa-xmark" aria-hidden="true"></i>
        </button>

        <figure className="lightbox__figure">
          <img src={src} alt={alt} className="lightbox__image" />
          <figcaption className="lightbox__caption">
            <span className="lightbox__eyebrow">{t('lightbox.eyebrow')}</span>
            <span className="lightbox__name">{alt}</span>
            <span className="lightbox__hint">{t('lightbox.hint')}</span>
          </figcaption>
        </figure>
      </div>
    </div>,
    document.body,
  )
}
