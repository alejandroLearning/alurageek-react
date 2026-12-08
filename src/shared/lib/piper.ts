import type { Progress, VoiceId } from '@diffusionstudio/vits-web'

/**
 * Voz neuronal local (Piper/VITS) para los navegadores que no tienen voces
 * neuronales propias, como Brave o Firefox.
 *
 * El modelo se descarga una sola vez desde el CDN de HuggingFace y queda
 * guardado en el almacenamiento del navegador (OPFS), así que las siguientes
 * visitas lo cargan al instante. Todo gratis y sin API key.
 */
export const PIPER_VOICE: VoiceId = 'es_MX-claude-high'

export type PiperStatus = 'idle' | 'loading' | 'ready' | 'error'

export interface PiperState {
  status: PiperStatus
  /** Progreso de la descarga, de 0 a 1. */
  progress: number
}

let state: PiperState = { status: 'idle', progress: 0 }
let currentDownload: Promise<boolean> | null = null
let lastPercent = -1

const listeners = new Set<(state: PiperState) => void>()

function setState(next: Partial<PiperState>) {
  state = { ...state, ...next }
  for (const listener of listeners) listener(state)
}

/** Estado actual de la voz natural (para mostrar el progreso en la interfaz). */
export function getPiperState(): PiperState {
  return state
}

/** Permite a React suscribirse a los cambios de estado. */
export function subscribePiper(listener: (state: PiperState) => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function handleProgress({ loaded, total }: Progress) {
  if (total <= 0) return

  const percent = Math.round((loaded / total) * 100)
  // El navegador avisa muchas veces por segundo: solo redibujamos al cambiar el %.
  if (percent === lastPercent) return

  lastPercent = percent
  setState({ progress: Math.min(percent / 100, 1) })
}

/**
 * Descarga el modelo por adelantado.
 *
 * Varias llamadas seguidas comparten la misma descarga. Devuelve `true` si la
 * voz quedó lista y `false` si algo falló (sin red, navegador sin OPFS, etc.).
 */
export function preloadPiper(): Promise<boolean> {
  if (state.status === 'ready') return Promise.resolve(true)
  if (currentDownload) return currentDownload

  lastPercent = -1
  setState({ status: 'loading', progress: 0 })

  currentDownload = import('@diffusionstudio/vits-web')
    .then((tts) => tts.download(PIPER_VOICE, handleProgress))
    .then(() => {
      setState({ status: 'ready', progress: 1 })
      return true
    })
    .catch((error: unknown) => {
      console.warn('[piper] No se pudo descargar la voz natural:', error)
      setState({ status: 'error', progress: 0 })
      return false
    })
    .finally(() => {
      currentDownload = null
    })

  return currentDownload
}

/**
 * Convierte texto en un WAV usando la voz local.
 *
 * Si el modelo aún no está descargado, `predict` lo descarga primero y reporta
 * el progreso. Lanza el error si el navegador no puede ejecutar el modelo.
 */
export async function synthesizeSpeech(text: string): Promise<Blob> {
  // Si hay una descarga en curso (precarga), esperamos a que termine para no
  // bajar el modelo dos veces en paralelo.
  if (currentDownload) {
    const ready = await currentDownload
    if (!ready) throw new Error('La voz natural no está disponible')
  }

  if (state.status !== 'ready') {
    lastPercent = -1
    setState({ status: 'loading', progress: 0 })
  }

  const tts = await import('@diffusionstudio/vits-web')
  const blob = await tts.predict({ text, voiceId: PIPER_VOICE }, handleProgress)

  setState({ status: 'ready', progress: 1 })
  return blob
}

/** Vuelve al estado inicial. Pensado para los tests. */
export function resetPiperState() {
  state = { status: 'idle', progress: 0 }
  currentDownload = null
  lastPercent = -1
}
