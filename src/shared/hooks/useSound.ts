import { useCallback, useEffect, useRef, useState } from 'react'
import { publicAsset } from '@/shared/config'
import { useI18n } from '@/shared/i18n'
import {
  getPiperState,
  preloadPiper,
  subscribePiper,
  synthesizeSpeech,
  type PiperState,
  type PiperStatus,
} from '@/shared/lib/piper'
import { isNaturalVoice, pickBestSpanishVoice } from '@/shared/lib/speech'

/** Nombres de los .mp3 disponibles en public/sound/. */
export type SoundName = 'clean' | 'eliminate' | 'send_message'

/** Estado de la voz natural: permite mostrar el progreso de descarga. */
export type VoiceStatus = PiperStatus

const VOICES_TIMEOUT_MS = 1500
/** Cuántos audios sintetizados guardamos para repetirlos sin volver a sintetizar. */
const MAX_CACHED_AUDIO = 10

/**
 * Espera a que el navegador termine de listar las voces.
 * Algunos navegadores (Brave, por ejemplo) devuelven la lista vacía la primera vez.
 */
function waitForVoices(timeoutMs = VOICES_TIMEOUT_MS): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return Promise.resolve([])

  const synth = window.speechSynthesis
  const immediate = synth.getVoices()
  if (immediate.length > 0) return Promise.resolve(immediate)

  return new Promise((resolve) => {
    let settled = false

    const finish = () => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      synth.removeEventListener('voiceschanged', finish)
      resolve(synth.getVoices())
    }

    const timer = setTimeout(finish, timeoutMs)
    synth.addEventListener('voiceschanged', finish)
  })
}

/**
 * Maneja los sonidos de la app. Reemplaza a soundButtons.js y speech.js.
 *
 * - playSound('clean' | 'eliminate' | 'send_message'): reproduce un .mp3 de public/sound/
 * - speak('texto'): lee un mensaje en voz alta
 * - isMuted / toggleMute: el interruptor del altavoz. Igual que en tu app original,
 *   silencia la VOZ; los efectos .mp3 siguen sonando.
 *
 * Para la voz hay dos caminos:
 *   1. Si el navegador tiene voces neuronales (Edge con Dalia, Chrome con Google),
 *      usamos la Web Speech API: no descarga nada y suena muy natural.
 *   2. Si solo hay voces locales antiguas (Brave, Firefox, Safari), usamos Piper:
 *      un modelo neuronal que se ejecuta en la propia página.
 */
export function useSound() {
  const { language } = useI18n()
  const [isMuted, setIsMuted] = useState(false)
  const [piper, setPiper] = useState<PiperState>(getPiperState)

  const audioContextRef = useRef<AudioContext | null>(null)
  const sourceRef = useRef<AudioBufferSourceNode | null>(null)
  // Los mensajes de la app son casi siempre los mismos: sintetizar una vez y
  // reutilizar el audio hace que la segunda vez suene al instante.
  const audioCacheRef = useRef(new Map<string, AudioBuffer>())
  // Identifica cada mensaje: si llega otro (o se silencia), el anterior se descarta.
  const speechIdRef = useRef(0)
  const isMutedRef = useRef(isMuted)

  useEffect(() => {
    isMutedRef.current = isMuted
  }, [isMuted])

  useEffect(() => subscribePiper(setPiper), [])

  /** Crea (o reanuda) el AudioContext. Debe ocurrir tras un gesto del usuario. */
  const ensureAudioContext = useCallback(async (): Promise<AudioContext | null> => {
    if (typeof AudioContext === 'undefined') return null

    let context = audioContextRef.current
    if (!context) {
      context = new AudioContext()
      audioContextRef.current = context
    }

    if (context.state === 'suspended') {
      try {
        await context.resume()
      } catch {
        // Si el navegador lo bloquea, el mensaje se pierde; no rompemos la app.
      }
    }

    return context
  }, [])

  /** Corta el mensaje actual (Piper o Web Speech). */
  const stopCurrent = useCallback(() => {
    speechIdRef.current += 1

    const source = sourceRef.current
    if (source) {
      source.onended = null
      try {
        source.stop()
      } catch {
        // Ya había terminado.
      }
      sourceRef.current = null
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
  }, [])

  // Al silenciar, cortamos cualquier mensaje de voz que esté sonando.
  useEffect(() => {
    if (isMuted) stopCurrent()
  }, [isMuted, stopCurrent])

  // Cerramos el AudioContext al desmontar.
  useEffect(() => {
    return () => {
      stopCurrent()
      void audioContextRef.current?.close()
      audioContextRef.current = null
    }
  }, [stopCurrent])

  /**
   * Al primer clic o tecla: desbloqueamos el audio y, si el navegador no tiene
   * voces neuronales, empezamos a descargar la voz natural en segundo plano.
   */
  useEffect(() => {
    if (typeof window === 'undefined') return

    let cancelled = false

    const onFirstInteraction = async () => {
      cleanup()
      void ensureAudioContext()

      // La voz natural solo existe en español: en inglés no descargamos Piper.
      if (language !== 'es') return

      const voices = await waitForVoices()
      if (cancelled) return

      if (!isNaturalVoice(pickBestSpanishVoice(voices))) void preloadPiper()
    }

    const cleanup = () => {
      window.removeEventListener('pointerdown', onFirstInteraction)
      window.removeEventListener('keydown', onFirstInteraction)
    }

    window.addEventListener('pointerdown', onFirstInteraction, { once: true })
    window.addEventListener('keydown', onFirstInteraction, { once: true })

    return () => {
      cancelled = true
      cleanup()
    }
  }, [ensureAudioContext, language])

  const playSound = useCallback((soundName: SoundName) => {
    // publicAsset respeta el base de Vite (en GitHub Pages la app vive en una subcarpeta).
    const audio = new Audio(publicAsset(`sound/${soundName}.mp3`))
    audio.play().catch((error) => console.error('Error playing sound:', error))
  }, [])

  const speakWithBrowser = useCallback((message: string) => {
    if (!('speechSynthesis' in window)) return

    const voice = pickBestSpanishVoice(window.speechSynthesis.getVoices())

    const utterance = new SpeechSynthesisUtterance(message)
    utterance.volume = 0.9
    utterance.rate = 0.95
    utterance.pitch = 1

    if (voice) {
      utterance.voice = voice
      utterance.lang = voice.lang
    } else {
      utterance.lang = 'es-MX'
    }

    window.speechSynthesis.speak(utterance)
  }, [])

  /** Reproduce un AudioBuffer ya decodificado, cortando el anterior. */
  const playBuffer = useCallback((context: AudioContext, buffer: AudioBuffer) => {
    const source = context.createBufferSource()
    source.buffer = buffer
    source.connect(context.destination)
    source.onended = () => {
      if (sourceRef.current === source) sourceRef.current = null
    }
    sourceRef.current = source
    source.start()
  }, [])

  /** Guarda el audio sintetizado (con un límite para no crecer sin control). */
  const rememberAudio = useCallback((text: string, buffer: AudioBuffer) => {
    const cache = audioCacheRef.current
    if (cache.size >= MAX_CACHED_AUDIO) {
      const oldest = cache.keys().next().value
      if (oldest !== undefined) cache.delete(oldest)
    }
    cache.set(text, buffer)
  }, [])

  const speak = useCallback(
    async (message: string) => {
      // Política del bloque 13: sin voz inglesa, no hablamos en inglés.
      if (isMuted || language !== 'es') return

      stopCurrent()
      const speechId = speechIdRef.current

      const voices = 'speechSynthesis' in window ? window.speechSynthesis.getVoices() : []
      const browserVoice = pickBestSpanishVoice(voices)
      if (isNaturalVoice(browserVoice)) {
        speakWithBrowser(message)
        return
      }

      try {
        const context = await ensureAudioContext()
        if (!context) throw new Error('AudioContext no disponible')

        // Si este mensaje ya se leyó antes, suena al instante.
        const cached = audioCacheRef.current.get(message)
        if (cached) {
          if (speechId !== speechIdRef.current || isMutedRef.current) return
          playBuffer(context, cached)
          return
        }

        const blob = await synthesizeSpeech(message)
        if (speechId !== speechIdRef.current || isMutedRef.current) return

        const buffer = await context.decodeAudioData(await blob.arrayBuffer())
        if (speechId !== speechIdRef.current || isMutedRef.current) return

        rememberAudio(message, buffer)
        playBuffer(context, buffer)
      } catch (error) {
        if (speechId !== speechIdRef.current) return

        // Sin red, sin WASM o sin almacenamiento: al menos que hable el sistema.
        console.warn('[useSound] Voz natural no disponible, usando la del sistema:', error)
        speakWithBrowser(message)
      }
    },
    [
      isMuted,
      language,
      stopCurrent,
      ensureAudioContext,
      speakWithBrowser,
      playBuffer,
      rememberAudio,
    ],
  )

  const toggleMute = useCallback(() => setIsMuted((current) => !current), [])

  return {
    isMuted,
    toggleMute,
    playSound,
    speak,
    voiceStatus: piper.status,
    voiceProgress: piper.progress,
  }
}
