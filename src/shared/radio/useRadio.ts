import { useSyncExternalStore } from 'react'
import { RADIO_STATION, type RadioStation } from './stations'

export type RadioStatus = 'idle' | 'loading' | 'playing' | 'error'

export interface RadioState {
  status: RadioStatus
  /** Volumen de 0 a 1. */
  volume: number
  station: RadioStation
}

export interface RadioControls {
  play: () => Promise<void>
  pause: () => void
  toggle: () => Promise<void>
  setVolume: (volume: number) => void
}

export interface RadioStore extends RadioControls {
  getState: () => RadioState
  subscribe: (listener: () => void) => () => void
  dispose: () => void
}

type Listener = () => void

const VOLUME_STORAGE_KEY = 'alurageek_radio_volume'
const DEFAULT_VOLUME = 0.6
/** Si el stream no empieza a sonar en este tiempo, mostramos el error. */
const START_TIMEOUT_MS = 15_000

export function clampVolume(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_VOLUME
  return Math.min(1, Math.max(0, value))
}

function readVolume(): number {
  if (typeof localStorage === 'undefined') return DEFAULT_VOLUME

  try {
    const stored = localStorage.getItem(VOLUME_STORAGE_KEY)
    return stored === null ? DEFAULT_VOLUME : clampVolume(Number(stored))
  } catch {
    return DEFAULT_VOLUME
  }
}

/**
 * Reproductor de la radio.
 *
 * Es un singleton: el `HTMLAudioElement` vive fuera de React para que la música
 * siga sonando al cambiar de página. Usamos el elemento nativo (no Web Audio)
 * porque un stream ICY en directo no se puede decodificar de antemano.
 *
 * La fábrica recibe el creador del audio para poder probarla sin navegador.
 */
export function createRadioStore(
  createAudio: () => HTMLAudioElement = () => new Audio(),
): RadioStore {
  let state: RadioState = {
    status: 'idle',
    volume: readVolume(),
    station: RADIO_STATION,
  }
  const listeners = new Set<Listener>()
  let audio: HTMLAudioElement | null = null
  let startTimer: ReturnType<typeof setTimeout> | null = null
  // El evento "pause" también salta cuando nos rendimos por un fallo; este flag
  // evita que borre el mensaje de error con un "idle".
  let failed = false

  function emit(next: Partial<RadioState>) {
    state = { ...state, ...next }
    for (const listener of listeners) listener()
  }

  function clearTimer() {
    if (startTimer !== null) {
      clearTimeout(startTimer)
      startTimer = null
    }
  }

  function fail() {
    failed = true
    clearTimer()
    audio?.pause()
    emit({ status: 'error' })
  }

  function handlePlaying() {
    failed = false
    clearTimer()
    emit({ status: 'playing' })
  }

  function handleWaiting() {
    if (state.status === 'playing') emit({ status: 'loading' })
  }

  function handlePause() {
    clearTimer()
    if (!failed) emit({ status: 'idle' })
  }

  function ensureAudio(): HTMLAudioElement | null {
    if (audio) return audio
    if (typeof window === 'undefined') return null

    const element = createAudio()
    element.preload = 'none'
    element.volume = state.volume
    element.addEventListener('playing', handlePlaying)
    element.addEventListener('waiting', handleWaiting)
    element.addEventListener('pause', handlePause)
    element.addEventListener('error', fail)
    audio = element
    return element
  }

  function play(): Promise<void> {
    const element = ensureAudio()
    if (!element) return Promise.resolve()
    if (state.status === 'playing' || state.status === 'loading') {
      return Promise.resolve()
    }

    failed = false
    // Un stream en directo no tiene posición que conservar: recargamos en cada
    // reproducción para que un reintento tras un fallo siempre abra conexión.
    element.src = state.station.streamUrl
    element.load()

    clearTimer()
    emit({ status: 'loading' })
    startTimer = setTimeout(() => {
      if (state.status !== 'playing') fail()
    }, START_TIMEOUT_MS)

    return element.play().catch(() => fail())
  }

  function pause() {
    failed = false
    clearTimer()
    audio?.pause()
    emit({ status: 'idle' })
  }

  async function toggle() {
    if (state.status === 'playing' || state.status === 'loading') {
      pause()
      return
    }
    await play()
  }

  function setVolume(value: number) {
    const volume = clampVolume(value)
    const element = ensureAudio()
    if (element) element.volume = volume

    try {
      localStorage.setItem(VOLUME_STORAGE_KEY, String(volume))
    } catch {
      // Modo privado o almacenamiento lleno: la radio funciona igual.
    }

    emit({ volume })
  }

  function dispose() {
    clearTimer()
    if (audio) {
      audio.removeEventListener('playing', handlePlaying)
      audio.removeEventListener('waiting', handleWaiting)
      audio.removeEventListener('pause', handlePause)
      audio.removeEventListener('error', fail)
      audio.pause()
      audio = null
    }
    listeners.clear()
  }

  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    play,
    pause,
    toggle,
    setVolume,
    dispose,
  }
}

/** Instancia compartida por toda la app. */
export const radioStore = createRadioStore()

/** Estado de la radio + acciones. Se suscribe al singleton. */
export function useRadio(): RadioState & RadioControls {
  const state = useSyncExternalStore(
    radioStore.subscribe,
    radioStore.getState,
    radioStore.getState,
  )

  return {
    ...state,
    play: radioStore.play,
    pause: radioStore.pause,
    toggle: radioStore.toggle,
    setVolume: radioStore.setVolume,
  }
}
