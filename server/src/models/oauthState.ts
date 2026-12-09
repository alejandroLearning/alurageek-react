import { Schema, model } from 'mongoose'
import { oauthProviderNames } from '../config/oauth'

/**
 * Consentimiento OAuth en curso.
 *
 * Guardamos solo el SHA-256 del `state`: si alguien leyera la colección no
 * podría reutilizarlo. El índice TTL borra los intentos abandonados y el
 * registro se elimina en cuanto se usa (un solo callback por state).
 */
const oauthStateSchema = new Schema(
  {
    stateHash: {
      type: String,
      required: true,
      unique: true,
    },
    provider: {
      type: String,
      enum: [...oauthProviderNames],
      required: true,
    },
    codeVerifier: {
      type: String,
      default: null,
    },
    webOrigin: {
      type: String,
      required: true,
    },
    returnTo: {
      type: String,
      required: true,
      default: '/cuenta',
    },
    expiresAt: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    versionKey: false,
  },
)

oauthStateSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })

export const OAuthState = model('OAuthState', oauthStateSchema)
