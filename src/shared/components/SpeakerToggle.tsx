import { publicAsset } from '@/shared/config'

interface SpeakerToggleProps {
  isMuted: boolean
  onToggle: () => void
}

/**
 * Interruptor del altavoz (voz activada / silenciada).
 * El HTML conserva el orden input -> label -> span porque speaker.css depende de él:
 *   #checkboxInput:checked + .toggleSwitch  (cambia el icono al estar silenciado)
 *   .toggleSwitch:hover + .tooltiptext      (muestra el tooltip)
 * Como en tu app original: checkbox marcado = silenciado.
 */
export default function SpeakerToggle({ isMuted, onToggle }: SpeakerToggleProps) {
  return (
    <>
      <input id="checkboxInput" type="checkbox" checked={isMuted} onChange={onToggle} />
      <label className="toggleSwitch" htmlFor="checkboxInput">
        <div className="speaker">
          <img src={publicAsset('img/normal-speaker.svg')} alt="Voz activada" />
        </div>
        <div className="mute-speaker">
          <img src={publicAsset('img/muted-speaker.svg')} alt="Voz silenciada" />
        </div>
      </label>
      <span className="tooltiptext">{isMuted ? 'Activar síntesis de voz' : 'Silenciar síntesis de voz'}</span>
    </>
  )
}
