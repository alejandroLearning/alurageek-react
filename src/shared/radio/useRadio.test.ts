import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createRadioStore, type RadioStore } from './useRadio'
import { RADIO_STATION } from './stations'

class FakeAudio {
  src = ''
  preload = ''
  volume = 1
  error: MediaError | null = null
  paused = true

  load = vi.fn()
  play = vi.fn(async () => {
    this.paused = false
  })
  pause = vi.fn(() => {
    if (!this.paused) {
      this.paused = true
      this.emit('pause')
    }
  })

  private listeners = new Map<string, Set<() => void>>()

  addEventListener(type: string, listener: () => void) {
    const set = this.listeners.get(type) ?? new Set()
    set.add(listener)
    this.listeners.set(type, set)
  }

  removeEventListener(type: string, listener: () => void) {
    this.listeners.get(type)?.delete(listener)
  }

  emit(type: string) {
    for (const listener of this.listeners.get(type) ?? []) listener()
  }
}

let stores: RadioStore[] = []

function setup() {
  const fake = new FakeAudio()
  const store = createRadioStore(
    () => fake as unknown as HTMLAudioElement,
  )
  stores.push(store)
  return { store, fake }
}

beforeEach(() => {
  localStorage.clear()
})

afterEach(() => {
  for (const store of stores) store.dispose()
  stores = []
  localStorage.clear()
  vi.useRealTimers()
})

describe('radio', () => {
  it('no crea el audio hasta que se pulsa play', () => {
    const { store } = setup()

    expect(store.getState().status).toBe('idle')
    expect(store.getState().station).toBe(RADIO_STATION)
  })

  it('reproduce el stream y pasa a "playing" cuando arranca', async () => {
    const { store, fake } = setup()

    await store.play()

    expect(fake.src).toBe(RADIO_STATION.streamUrl)
    expect(fake.load).toHaveBeenCalledTimes(1)
    expect(fake.play).toHaveBeenCalledTimes(1)
    expect(store.getState().status).toBe('loading')

    fake.emit('playing')

    expect(store.getState().status).toBe('playing')
  })

  it('pausa y vuelve a idle', async () => {
    const { store, fake } = setup()
    await store.play()
    fake.emit('playing')

    store.pause()

    expect(fake.pause).toHaveBeenCalled()
    expect(store.getState().status).toBe('idle')
  })

  it('muestra el error si el navegador rechaza la reproducción', async () => {
    const { store, fake } = setup()
    fake.play.mockRejectedValueOnce(new Error('blocked'))

    await store.play()

    expect(store.getState().status).toBe('error')
  })

  it('mantiene el error aunque el elemento emita "pause"', async () => {
    const { store, fake } = setup()
    await store.play()

    fake.emit('error')
    fake.emit('pause')

    expect(store.getState().status).toBe('error')
  })

  it('reintenta volviendo a cargar el stream tras un error', async () => {
    const { store, fake } = setup()
    await store.play()
    fake.emit('error')

    await store.play()

    expect(fake.load).toHaveBeenCalledTimes(2)
    expect(store.getState().status).toBe('loading')

    fake.emit('playing')
    expect(store.getState().status).toBe('playing')
  })

  it('da error si el stream no arranca en 15 segundos', async () => {
    vi.useFakeTimers()
    const { store } = setup()

    await store.play()
    vi.advanceTimersByTime(15_000)

    expect(store.getState().status).toBe('error')
  })

  it('guarda el volumen y lo aplica al audio', async () => {
    const { store, fake } = setup()

    store.setVolume(0.25)

    expect(fake.volume).toBe(0.25)
    expect(store.getState().volume).toBe(0.25)
    expect(localStorage.getItem('alurageek_radio_volume')).toBe('0.25')
  })

  it('limita el volumen al rango 0-1', () => {
    const { store } = setup()

    store.setVolume(3)
    expect(store.getState().volume).toBe(1)

    store.setVolume(-2)
    expect(store.getState().volume).toBe(0)
  })

  it('recupera el volumen guardado al crear el reproductor', () => {
    localStorage.setItem('alurageek_radio_volume', '0.4')

    const { store } = setup()

    expect(store.getState().volume).toBe(0.4)
  })

  it('no vuelve a cargar si ya está sonando', async () => {
    const { store, fake } = setup()
    await store.play()
    fake.emit('playing')

    await store.play()

    expect(fake.play).toHaveBeenCalledTimes(1)
    expect(fake.load).toHaveBeenCalledTimes(1)
  })
})
