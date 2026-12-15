import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  LANGUAGE_STORAGE_KEY,
  detectLanguage,
  en,
  es,
  itemCountKey,
  localeOf,
  persistLanguage,
  translate,
} from './index'

describe('translate', () => {
  it('devuelve el texto del idioma pedido', () => {
    expect(translate('es', 'header.login')).toBe('Ingresar')
    expect(translate('en', 'header.login')).toBe('Sign in')
  })

  it('interpola variables y conserva las que no existen', () => {
    expect(translate('es', 'catalog.expandImage', { name: 'Robot' })).toBe(
      'Ampliar imagen de Robot',
    )
    expect(translate('en', 'errors.tooManyAttempts', { seconds: 30 })).toBe(
      'Too many failed attempts. Try again in 30 seconds.',
    )
    expect(translate('es', 'catalog.expandImage')).toBe(
      'Ampliar imagen de {name}',
    )
  })

  it('tiene una traducción inglesa para cada clave española', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(es).sort())

    for (const key of Object.keys(es) as Array<keyof typeof es>) {
      expect(en[key]).not.toBe('')
    }
  })
})

describe('localeOf', () => {
  it('usa es y en-US para Intl', () => {
    expect(localeOf('es')).toBe('es')
    expect(localeOf('en')).toBe('en-US')
  })
})

describe('itemCountKey', () => {
  it('usa el singular solo con una unidad', () => {
    expect(translate('es', itemCountKey(1), { count: 1 })).toBe('1 unidad')
    expect(translate('en', itemCountKey(1), { count: 1 })).toBe('1 item')
    expect(translate('es', itemCountKey(7), { count: 7 })).toBe('7 unidades')
    expect(translate('en', itemCountKey(7), { count: 7 })).toBe('7 items')
  })
})

describe('detectLanguage', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('prioriza el idioma guardado', () => {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, 'en')
    expect(detectLanguage()).toBe('en')
  })

  it('usa inglés si el navegador está en inglés', () => {
    vi.spyOn(window.navigator, 'languages', 'get').mockReturnValue(['en-GB'])
    expect(detectLanguage()).toBe('en')
  })

  it('cae en español para otros idiomas', () => {
    vi.spyOn(window.navigator, 'languages', 'get').mockReturnValue(['fr-FR'])
    expect(detectLanguage()).toBe('es')
  })

  it('ignora valores guardados desconocidos', () => {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, 'fr')
    vi.spyOn(window.navigator, 'languages', 'get').mockReturnValue(['en-US'])
    expect(detectLanguage()).toBe('en')
  })
})

describe('persistLanguage', () => {
  it('guarda la preferencia para la próxima visita', () => {
    persistLanguage('en')
    expect(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('en')
    persistLanguage('es')
    expect(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe('es')
  })
})
