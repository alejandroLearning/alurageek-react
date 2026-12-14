import { useCallback } from 'react'
import { publicAsset } from '@/shared/config'

/** Nombres de los .mp3 disponibles en public/sound/. */
export type SoundName = 'clean' | 'eliminate' | 'send_message'

/**
 * Efectos de sonido de la app: los .mp3 de public/sound/.
 *
 * La voz sintetizada y Piper se retiraron; los mensajes ya no se leen en voz
 * alta. La música ambiental la pone la radio de la cabecera.
 */
export function useSound() {
  const playSound = useCallback((soundName: SoundName) => {
    // publicAsset respeta el base de Vite (en GitHub Pages la app vive en una subcarpeta).
    const audio = new Audio(publicAsset(`sound/${soundName}.mp3`))
    audio.play().catch((error) => console.error('Error playing sound:', error))
  }, [])

  return { playSound }
}
