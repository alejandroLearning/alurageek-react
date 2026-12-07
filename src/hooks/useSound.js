import { useCallback, useEffect, useState } from 'react'

/**
 * Maneja los sonidos de la app. Reemplaza a soundButtons.js y speech.js.
 *
 * - playSound('clean' | 'eliminate' | 'send_message'): reproduce un .mp3 de public/sound/
 * - speak('texto'): lee un mensaje en voz alta (síntesis de voz del navegador)
 * - isMuted / toggleMute: el interruptor del altavoz. Igual que en tu app original,
 *   silencia la VOZ; los efectos .mp3 siguen sonando.
 *   (Si quieres que también silencie los .mp3, agrega `if (isMuted) return` al inicio de playSound.)
 */
export function useSound() {
  const [isMuted, setIsMuted] = useState(false)

  // Al silenciar, cortamos cualquier mensaje de voz que esté sonando.
  useEffect(() => {
    if (isMuted && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
  }, [isMuted])

  const playSound = useCallback((soundName) => {
    // "/sound/..." apunta a la carpeta public/sound del proyecto.
    const audio = new Audio(`/sound/${soundName}.mp3`)
    audio.play().catch((error) => console.error('Error playing sound:', error))
  }, [])

  const speak = useCallback(
    (message) => {
      if (isMuted || !('speechSynthesis' in window)) return

      const utterance = new SpeechSynthesisUtterance(message)
      utterance.volume = 0.8
      utterance.rate = 0.8
      utterance.pitch = 1.2
      utterance.lang = 'es-MX'
      window.speechSynthesis.speak(utterance)
    },
    [isMuted],
  )

  const toggleMute = useCallback(() => setIsMuted((current) => !current), [])

  return { isMuted, toggleMute, playSound, speak }
}
