import { publicAsset } from '@/shared/config'
import { useI18n } from '@/shared/i18n'
import type { PiperStatus } from '@/shared/lib/piper'

interface SpeakerToggleProps {
  isMuted: boolean
  onToggle: () => void
  voiceStatus?: PiperStatus
  voiceProgress?: number
}

/**
 * Interruptor del altavoz (voz activada / silenciada).
 * El HTML conserva el orden input -> label -> span porque speaker.css depende de él:
 *   #checkboxInput:checked + .toggleSwitch  (cambia el icono al estar silenciado)
 *   .toggleSwitch:hover + .tooltiptext      (muestra el tooltip)
 * Como en tu app original: checkbox marcado = silenciado.
 */
export default function SpeakerToggle({
  isMuted,
  onToggle,
  voiceStatus,
  voiceProgress = 0,
}: SpeakerToggleProps) {
  const { t } = useI18n()
  // Mientras se descarga la voz natural mostramos el avance, para que el usuario
  // sepa por qué la primera frase tarda un poco.
  let tooltip = isMuted ? t('speaker.enable') : t('speaker.mute')

  if (!isMuted && voiceStatus === 'loading') {
    const percent = Math.round(voiceProgress * 100)
    tooltip =
      percent > 0
        ? t('speaker.downloading', { percent })
        : t('speaker.preparing')
  } else if (!isMuted && voiceStatus === 'error') {
    tooltip = t('speaker.unavailable')
  }

  return (
    <>
      <input id="checkboxInput" type="checkbox" checked={isMuted} onChange={onToggle} />
      <label className="toggleSwitch" htmlFor="checkboxInput" title={tooltip}>
        <div className="speaker">
          <img src={publicAsset('img/normal-speaker.svg')} alt={t('speaker.onAlt')} />
        </div>
        <div className="mute-speaker">
          <img src={publicAsset('img/muted-speaker.svg')} alt={t('speaker.offAlt')} />
        </div>
      </label>
      <span className="tooltiptext">{tooltip}</span>
    </>
  )
}
