import { beforeEach, describe, expect, it, vi } from 'vitest'

const tts = vi.hoisted(() => ({
  download: vi.fn(),
  predict: vi.fn(),
}))

vi.mock('@diffusionstudio/vits-web', () => tts)

import {
  PIPER_VOICE,
  getPiperState,
  preloadPiper,
  resetPiperState,
  subscribePiper,
  synthesizeSpeech,
} from './piper'

describe('piper', () => {
  beforeEach(() => {
    resetPiperState()
    vi.spyOn(console, 'warn').mockImplementation(() => {})

    tts.download.mockImplementation(async (_voiceId: string, onProgress?: (progress: unknown) => void) => {
      onProgress?.({ url: 'model', loaded: 40, total: 100 })
      onProgress?.({ url: 'model', loaded: 100, total: 100 })
    })
    tts.predict.mockResolvedValue(new Blob(['wav']))
  })

  it('descarga el modelo una sola vez y lo deja listo', async () => {
    await expect(preloadPiper()).resolves.toBe(true)

    expect(tts.download).toHaveBeenCalledTimes(1)
    expect(tts.download).toHaveBeenCalledWith(PIPER_VOICE, expect.any(Function))
    expect(getPiperState()).toEqual({ status: 'ready', progress: 1 })
  })

  it('comparte la descarga si se pide varias veces seguidas', async () => {
    await Promise.all([preloadPiper(), preloadPiper(), preloadPiper()])

    expect(tts.download).toHaveBeenCalledTimes(1)
  })

  it('marca error y permite reintentar si la descarga falla', async () => {
    tts.download.mockRejectedValueOnce(new Error('sin red'))

    await expect(preloadPiper()).resolves.toBe(false)
    expect(getPiperState().status).toBe('error')

    await expect(preloadPiper()).resolves.toBe(true)
    expect(tts.download).toHaveBeenCalledTimes(2)
  })

  it('sintetiza con la voz configurada y el texto recibido', async () => {
    const blob = await synthesizeSpeech('Producto registrado')

    expect(tts.predict).toHaveBeenCalledWith(
      { text: 'Producto registrado', voiceId: PIPER_VOICE },
      expect.any(Function),
    )
    expect(blob).toBeInstanceOf(Blob)
    expect(getPiperState().status).toBe('ready')
  })

  it('notifica a los suscriptores cuando cambia el estado', async () => {
    const listener = vi.fn()
    const unsubscribe = subscribePiper(listener)

    await preloadPiper()
    unsubscribe()

    expect(listener).toHaveBeenCalled()
    expect(listener).toHaveBeenLastCalledWith({ status: 'ready', progress: 1 })
  })
})
