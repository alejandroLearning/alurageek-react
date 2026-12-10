import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { I18nProvider } from '@/shared/i18n'

const piper = vi.hoisted(() => ({
  synthesizeSpeech: vi.fn(),
  preloadPiper: vi.fn(),
}))

vi.mock('@/shared/lib/piper', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/shared/lib/piper')>()
  return { ...actual, synthesizeSpeech: piper.synthesizeSpeech, preloadPiper: piper.preloadPiper }
})

import { useSound } from './useSound'

const DALIA = {
  name: 'Microsoft Dalia Online (Natural) - Spanish (Mexico)',
  lang: 'es-MX',
  localService: false,
} as SpeechSynthesisVoice

const SABINA = {
  name: 'Microsoft Sabina - Spanish (Mexico)',
  lang: 'es-MX',
  localService: true,
} as SpeechSynthesisVoice

class FakeUtterance {
  text: string
  voice: SpeechSynthesisVoice | null = null
  lang = ''
  volume = 1
  rate = 1
  pitch = 1

  constructor(text: string) {
    this.text = text
  }
}

let speakMock: ReturnType<typeof vi.fn>
let cancelMock: ReturnType<typeof vi.fn>
let startMock: ReturnType<typeof vi.fn>

function stubVoices(voices: SpeechSynthesisVoice[]) {
  vi.stubGlobal('speechSynthesis', {
    getVoices: vi.fn(() => voices),
    speak: speakMock,
    cancel: cancelMock,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  })
}

class FakeAudioContext {
  state = 'running'
  destination = {}
  resume = vi.fn(async () => {})
  close = vi.fn(async () => {})
  decodeAudioData = vi.fn(async () => ({}))
  createBufferSource = vi.fn(() => ({
    buffer: null,
    connect: vi.fn(),
    start: startMock,
    stop: vi.fn(),
    onended: null,
  }))
}

// Blob mínimo: solo necesitamos que se pueda leer como ArrayBuffer.
function fakeAudioBlob() {
  return { arrayBuffer: async () => new ArrayBuffer(8) } as unknown as Blob
}

beforeEach(() => {
  speakMock = vi.fn()
  cancelMock = vi.fn()
  startMock = vi.fn()

  stubVoices([DALIA])
  vi.stubGlobal('SpeechSynthesisUtterance', FakeUtterance)
  vi.stubGlobal('AudioContext', FakeAudioContext)

  piper.synthesizeSpeech.mockResolvedValue(fakeAudioBlob())
  piper.preloadPiper.mockResolvedValue(true)
})

afterAll(() => {
  vi.unstubAllGlobals()
})

describe('useSound', () => {
  it('usa la voz neuronal del navegador cuando existe (Edge)', async () => {
    const { result } = renderHook(() => useSound())

    await act(() => result.current.speak('Producto registrado en la base de datos'))

    expect(piper.synthesizeSpeech).not.toHaveBeenCalled()
    expect(cancelMock).toHaveBeenCalled()
    expect(speakMock).toHaveBeenCalledTimes(1)

    const utterance = speakMock.mock.calls[0][0] as FakeUtterance
    expect(utterance.text).toBe('Producto registrado en la base de datos')
    expect(utterance.voice).toBe(DALIA)
    expect(utterance.lang).toBe('es-MX')
    expect(utterance.rate).toBe(0.95)
    expect(utterance.pitch).toBe(1)
    expect(utterance.volume).toBe(0.9)
  })

  it('usa Piper cuando el navegador solo tiene voces locales (Brave)', async () => {
    stubVoices([SABINA])
    const { result } = renderHook(() => useSound())

    await act(() => result.current.speak('Producto registrado'))

    expect(piper.synthesizeSpeech).toHaveBeenCalledWith('Producto registrado')
    expect(startMock).toHaveBeenCalled()
    expect(speakMock).not.toHaveBeenCalled()
  })

  it('cae a la voz del sistema si Piper falla', async () => {
    stubVoices([SABINA])
    piper.synthesizeSpeech.mockRejectedValueOnce(new Error('sin wasm'))
    vi.spyOn(console, 'warn').mockImplementation(() => {})

    const { result } = renderHook(() => useSound())

    await act(() => result.current.speak('Producto registrado'))

    expect(speakMock).toHaveBeenCalledTimes(1)
    expect((speakMock.mock.calls[0][0] as FakeUtterance).voice).toBe(SABINA)
  })

  it('reutiliza el audio ya sintetizado para el mismo mensaje', async () => {
    stubVoices([SABINA])
    const { result } = renderHook(() => useSound())

    await act(() => result.current.speak('Producto registrado'))
    await act(() => result.current.speak('Producto registrado'))

    expect(piper.synthesizeSpeech).toHaveBeenCalledTimes(1)
    expect(startMock).toHaveBeenCalledTimes(2)
  })

  it('no habla mientras está silenciado', async () => {
    const { result } = renderHook(() => useSound())

    act(() => result.current.toggleMute())
    await act(() => result.current.speak('No debería escucharse'))

    expect(speakMock).not.toHaveBeenCalled()
    expect(piper.synthesizeSpeech).not.toHaveBeenCalled()
  })

  it('no intenta hablar en inglés, idioma sin voz natural', async () => {
    const wrapper = ({ children }: { children: ReactNode }) => (
      <I18nProvider initialLanguage="en">{children}</I18nProvider>
    )
    const { result } = renderHook(() => useSound(), { wrapper })

    await act(() => result.current.speak('Product added'))

    expect(speakMock).not.toHaveBeenCalled()
    expect(piper.synthesizeSpeech).not.toHaveBeenCalled()
  })
})
