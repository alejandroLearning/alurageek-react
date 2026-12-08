import { describe, expect, it } from 'vitest'
import { isNaturalVoice, pickBestSpanishVoice } from './speech'
import type { VoiceLike } from './speech'

function voice(name: string, lang: string, localService = false): VoiceLike {
  return { name, lang, localService }
}

describe('pickBestSpanishVoice', () => {
  it('prefiere Dalia sobre las voces locales y Google', () => {
    const dalia = voice('Microsoft Dalia Online (Natural) - Spanish (Mexico)', 'es-MX')
    const voices = [
      voice('Microsoft Sabina - Spanish (Mexico)', 'es-MX', true),
      voice('Google español', 'es-ES'),
      dalia,
    ]

    expect(pickBestSpanishVoice(voices)).toBe(dalia)
  })

  it('usa Salome si Dalia no está disponible', () => {
    const salome = voice('Microsoft Salome Online (Natural) - Spanish (Colombia)', 'es-CO')
    const voices = [
      voice('Google español', 'es-ES'),
      salome,
    ]

    expect(pickBestSpanishVoice(voices)).toBe(salome)
  })

  it('prefiere una voz neuronal online sobre Google', () => {
    const paloma = voice('Microsoft Paloma Online (Natural) - Spanish (United States)', 'es-US')
    const voices = [
      voice('Google español', 'es-ES'),
      paloma,
    ]

    expect(pickBestSpanishVoice(voices)).toBe(paloma)
  })

  it('usa Google en español si no hay voces naturales de Microsoft', () => {
    const google = voice('Google español de Estados Unidos', 'es-US')
    const voices = [
      voice('Microsoft Sabina - Spanish (Mexico)', 'es-MX', true),
      google,
    ]

    expect(pickBestSpanishVoice(voices)).toBe(google)
  })

  it('cae a la mejor voz local en español', () => {
    const sabina = voice('Microsoft Sabina - Spanish (Mexico)', 'es-MX', true)
    const helena = voice('Microsoft Helena - Spanish (Spain)', 'es-ES', true)

    expect(pickBestSpanishVoice([helena, sabina])).toBe(sabina)
  })

  it('ignora las voces que no son en español', () => {
    const voices = [
      voice('Microsoft Aria Online (Natural) - English (United States)', 'en-US'),
      voice('Microsoft Zira - English (United States)', 'en-US', true),
    ]

    expect(pickBestSpanishVoice(voices)).toBeNull()
  })

  it('devuelve null si no hay ninguna voz', () => {
    expect(pickBestSpanishVoice([])).toBeNull()
  })
})

describe('isNaturalVoice', () => {
  it('reconoce las voces neuronales de Edge', () => {
    expect(isNaturalVoice(voice('Microsoft Dalia Online (Natural) - Spanish (Mexico)', 'es-MX'))).toBe(
      true,
    )
  })

  it('reconoce las voces de Google (Chrome)', () => {
    expect(isNaturalVoice(voice('Google español', 'es-ES'))).toBe(true)
  })

  it('descarta las voces locales antiguas', () => {
    expect(isNaturalVoice(voice('Microsoft Sabina - Spanish (Mexico)', 'es-MX', true))).toBe(false)
    expect(isNaturalVoice(null)).toBe(false)
  })
})
