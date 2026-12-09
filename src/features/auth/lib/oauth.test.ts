import { describe, expect, it } from 'vitest'
import { buildOAuthStartUrl } from './oauth'

describe('buildOAuthStartUrl', () => {
  it('apunta al proveedor con la ruta de vuelta codificada', () => {
    expect(buildOAuthStartUrl('google', '/cuenta')).toBe(
      '/api/auth/oauth/google?redirect=%2Fcuenta',
    )
  })

  it('conserva la query interna de la ruta de vuelta', () => {
    expect(buildOAuthStartUrl('facebook', '/carrito?paso=2')).toBe(
      '/api/auth/oauth/facebook?redirect=%2Fcarrito%3Fpaso%3D2',
    )
  })
})
