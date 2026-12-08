/**
 * Selección de la voz más natural disponible para leer los mensajes de la app.
 *
 * El navegador expone las voces instaladas y, en Edge/Chrome, también voces
 * neuronales online. Si no elegimos una voz explícitamente, el navegador puede
 * usar una voz local antigua (por ejemplo, Microsoft Sabina), que suena robótica.
 */

export interface VoiceLike {
  name: string
  lang: string
  localService?: boolean
}

/** Voces preferidas, de mayor a menor calidad para este proyecto. */
const PREFERRED_VOICES = [
  { fragment: 'dalia online (natural)', score: 100 }, // México
  { fragment: 'salome online (natural)', score: 95 }, // Colombia
  { fragment: 'elvira online (natural)', score: 90 }, // España
] as const

/** ¿La voz es neuronal (Edge/Chrome online) y no una voz local antigua? */
export function isNaturalVoice(voice: VoiceLike | null): boolean {
  if (!voice) return false

  const name = voice.name.toLowerCase()
  return (
    name.includes('online (natural)') ||
    name.includes('natural') ||
    name.includes('neural') ||
    name.includes('google')
  )
}

/**
 * Devuelve la mejor voz en español que encuentre.
 *
 * Orden de preferencia:
 *   1. Dalia / Salome / Elvira (voces neuronales de Microsoft Edge).
 *   2. Cualquier voz "Online (Natural)" en español.
 *   3. Voces Google en español (Chrome).
 *   4. La mejor voz local disponible (es-MX primero, luego es-ES, luego cualquier es).
 *
 * Si no hay ninguna voz en español, devuelve null.
 */
export function pickBestSpanishVoice<T extends VoiceLike>(voices: readonly T[]): T | null {
  const spanishVoices = voices.filter((voice) => voice.lang.toLowerCase().startsWith('es'))
  if (spanishVoices.length === 0) return null

  let bestVoice: T | null = null
  let bestScore = -Infinity

  for (const voice of spanishVoices) {
    const name = voice.name.toLowerCase()
    const lang = voice.lang.toLowerCase()

    let score = 0
    const preferred = PREFERRED_VOICES.find((candidate) => name.includes(candidate.fragment))

    if (preferred) {
      score = preferred.score
    } else if (name.includes('online (natural)')) {
      score = 70
    } else if (name.includes('natural') || name.includes('neural')) {
      score = 60
    } else if (name.includes('google')) {
      score = 50
    } else if (lang === 'es-mx') {
      score = 20
    } else if (lang === 'es-es') {
      score = 15
    } else {
      score = 5
    }

    // Las voces online suelen sonar mejor que las locales; es-MX rompe empates.
    if (!voice.localService) score += 2
    if (lang === 'es-mx') score += 1

    if (score > bestScore) {
      bestVoice = voice
      bestScore = score
    }
  }

  return bestVoice
}
