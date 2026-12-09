import { describe, expect, it } from 'vitest'
import { parseEnv } from '../src/config/env'
import { buildOAuthConfig } from '../src/config/oauth'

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

  it('deja OAuth sin configurar por defecto', () => {
    const env = parseEnv({})

    expect(env.GOOGLE_CLIENT_ID).toBeUndefined()
    expect(env.GOOGLE_CLIENT_SECRET).toBeUndefined()
    expect(env.FACEBOOK_CLIENT_ID).toBeUndefined()
    expect(env.FACEBOOK_CLIENT_SECRET).toBeUndefined()
  })

  it('acepta cada proveedor con su par de credenciales', () => {
    const env = parseEnv({
      GOOGLE_CLIENT_ID: 'google-id',
      GOOGLE_CLIENT_SECRET: 'google-secret',
      FACEBOOK_CLIENT_ID: 'facebook-id',
      FACEBOOK_CLIENT_SECRET: 'facebook-secret',
    })

    expect(env.GOOGLE_CLIENT_ID).toBe('google-id')
    expect(env.FACEBOOK_CLIENT_SECRET).toBe('facebook-secret')
  })

  it('trata los valores vacíos como no configurados', () => {
    const env = parseEnv({
      GOOGLE_CLIENT_ID: '',
      GOOGLE_CLIENT_SECRET: '  ',
    })

    expect(env.GOOGLE_CLIENT_ID).toBeUndefined()
    expect(env.GOOGLE_CLIENT_SECRET).toBeUndefined()
  })

  it('exige client id y secret juntos', () => {
    expect(() => parseEnv({ GOOGLE_CLIENT_ID: 'solo-id' })).toThrow(
      /GOOGLE_CLIENT_ID y GOOGLE_CLIENT_SECRET deben configurarse juntos/,
    )

    expect(() => parseEnv({ FACEBOOK_CLIENT_SECRET: 'solo-secret' })).toThrow(
      /FACEBOOK_CLIENT_ID y FACEBOOK_CLIENT_SECRET deben configurarse juntos/,
    )
  })

  it('no exige OAuth en producción', () => {
    const env = parseEnv({
      NODE_ENV: 'production',
      MONGODB_URI: atlasUri,
      CORS_ORIGIN: 'https://alurageek.vercel.app',
    })

    expect(env.GOOGLE_CLIENT_ID).toBeUndefined()
  })
})

describe('buildOAuthConfig', () => {
  it('crea solo los proveedores completos', () => {
    const config = buildOAuthConfig({
      GOOGLE_CLIENT_ID: 'google-id',
      GOOGLE_CLIENT_SECRET: 'google-secret',
      FACEBOOK_CLIENT_ID: undefined,
      FACEBOOK_CLIENT_SECRET: undefined,
    })

    expect(Object.keys(config.providers)).toEqual(['google'])
    expect(config.providers.google).toMatchObject({
      clientId: 'google-id',
      pkce: true,
      tokenMethod: 'POST',
      scope: 'openid email profile',
    })
  })

  it('marca Facebook sin PKCE, con canje GET y scope de email', () => {
    const config = buildOAuthConfig({
      GOOGLE_CLIENT_ID: undefined,
      GOOGLE_CLIENT_SECRET: undefined,
      FACEBOOK_CLIENT_ID: 'facebook-id',
      FACEBOOK_CLIENT_SECRET: 'facebook-secret',
    })

    expect(config.providers.facebook).toMatchObject({
      clientId: 'facebook-id',
      pkce: false,
      tokenMethod: 'GET',
      scope: 'email',
    })
  })
})
