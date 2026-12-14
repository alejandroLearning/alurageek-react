import { useEffect, useRef, useState } from 'react'
import { useI18n } from '@/shared/i18n'
import { useRadio } from '@/shared/radio/useRadio'

/**
 * Reproductor compacto de la radio en la cabecera.
 *
 * - El botón redondo reproduce o pausa.
 * - El nombre de la emisora abre un panel con el estado, el volumen y el
 *   enlace a Zeno.FM.
 *
 * Nunca arranca solo: los navegadores bloquean el audio sin un gesto previo y
 * no queremos música de golpe al entrar.
 */
export default function RadioPlayer() {
  const { t } = useI18n()
  const { status, volume, station, toggle, setVolume } = useRadio()
  const [isOpen, setIsOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)

  const isOn = status === 'playing' || status === 'loading'

  // Cierra el panel al hacer clic fuera y devuelve el foco con Escape,
  // igual que el menú de la cuenta.
  useEffect(() => {
    if (!isOpen) return

    function handlePointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setIsOpen(false)
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false)
        triggerRef.current?.focus()
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  const pauseLabel = t('radio.pause', { station: station.name })
  const playLabel = t('radio.play', { station: station.name })

  let buttonIcon = 'fa-solid fa-play'
  if (status === 'playing') buttonIcon = 'fa-solid fa-pause'
  else if (status === 'loading') buttonIcon = 'fa-solid fa-circle-notch fa-spin'

  const statusText = {
    idle: t('radio.ready'),
    loading: t('radio.connecting'),
    playing: t('radio.live'),
    error: t('radio.error'),
  }[status]

  return (
    <div className="radio" ref={rootRef}>
      <button
        type="button"
        className={
          isOn ? 'radio__button radio__button--on' : 'radio__button'
        }
        aria-label={isOn ? pauseLabel : playLabel}
        title={isOn ? pauseLabel : playLabel}
        onClick={() => void toggle()}
      >
        <i className={buttonIcon} aria-hidden="true"></i>
      </button>

      <button
        type="button"
        ref={triggerRef}
        className="radio__station"
        aria-label={t('radio.openPanel', { station: station.name })}
        aria-expanded={isOpen}
        aria-controls="radio-panel"
        onClick={() => setIsOpen((open) => !open)}
      >
        <span className="radio__name">{station.name}</span>
        <i
          className="fa-solid fa-chevron-down radio__chevron"
          aria-hidden="true"
        ></i>
      </button>

      {/* Los errores se anuncian aunque el panel esté cerrado. */}
      {status === 'error' && (
        <span className="radio__sr" role="alert">
          {t('radio.error')}
        </span>
      )}

      {isOpen && (
        <div
          className="radio__panel"
          id="radio-panel"
          role="group"
          aria-label={t('radio.panelTitle', { station: station.name })}
        >
          <p className="radio__panel-name">{station.name}</p>
          <p className="radio__panel-subtitle">{station.subtitle}</p>

          <p className={`radio__status radio__status--${status}`}>
            <span className="radio__dot" aria-hidden="true"></span>
            {statusText}
          </p>

          <label className="radio__volume">
            <span>{t('radio.volume')}</span>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              value={Math.round(volume * 100)}
              onChange={(event) =>
                setVolume(Number(event.target.value) / 100)
              }
            />
          </label>

          {status === 'error' && (
            <button
              type="button"
              className="radio__retry"
              onClick={() => void toggle()}
            >
              {t('common.retry')}
            </button>
          )}

          <a
            className="radio__source"
            href={station.sourceUrl}
            target="_blank"
            rel="noreferrer noopener"
          >
            {t('radio.source')}
          </a>
        </div>
      )}
    </div>
  )
}
