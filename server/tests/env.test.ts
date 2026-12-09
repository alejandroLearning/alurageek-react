import { describe, expect, it } from 'vitest'
import { parseEnv } from '../src/config/env'

const atlasUri = 'mongodb+srv://user:pass@cluster0.mongodb.net/alurageek'

describe('parseEnv', () => {
  it('usa valores locales por defecto en desarrollo', () => {
    const env = parseEnv({})

    expect(env.NODE_ENV).toBe('development')
    expect(env.PORT).toBe(4000)
    expect(env.MONGODB_URI).toBe('mongodb://127.0.0.1:27017/alurageek')
    expect(env.CORS_ORIGIN).toEqual([
      'http://localhost:5173',
      'http://localhost:4173',
    ])
  })

  it('separa varios orígenes por comas', () => {
    const env = parseEnv({
      CORS_ORIGIN: 'http://localhost:5173, https://alurageek.vercel.app/',
    })

    expect(env.CORS_ORIGIN).toEqual([
      'http://localhost:5173',
      'https://alurageek.vercel.app',
    ])
  })

  it('exige la URI y el origen de CORS en producción', () => {
    expect(() => parseEnv({ NODE_ENV: 'production' })).toThrow(
      /MONGODB_URI: obligatoria en producción/,
    )
  })

  it('rechaza un Mongo local en producción', () => {
    expect(() =>
      parseEnv({
        NODE_ENV: 'production',
        MONGODB_URI: 'mongodb://127.0.0.1:27017/alurageek',
        CORS_ORIGIN: 'https://alurageek.vercel.app',
      }),
    ).toThrow(/no puede apuntar a localhost/)
  })

  it('acepta Atlas y un dominio de Vercel en producción', () => {
    const env = parseEnv({
      NODE_ENV: 'production',
      MONGODB_URI: atlasUri,
      CORS_ORIGIN: 'https://alurageek.vercel.app',
    })

    expect(env.NODE_ENV).toBe('production')
    expect(env.MONGODB_URI).toBe(atlasUri)
    expect(env.CORS_ORIGIN).toEqual(['https://alurageek.vercel.app'])
  })

  it('rechaza una URI que no sea de MongoDB', () => {
    expect(() =>
      parseEnv({ MONGODB_URI: 'https://cluster.mongodb.net' }),
    ).toThrow(/mongodb:\/\/ o mongodb\+srv:\/\//)
  })

  it('rechaza orígenes de CORS inválidos', () => {
    expect(() => parseEnv({ CORS_ORIGIN: 'no-es-una-url' })).toThrow(
      /URLs http\(s\) separadas por comas/,
    )
  })
})
