import { Schema, model } from 'mongoose'

/**
 * Intentos de login fallidos por email.
 *
 * Guardamos el hash del email para no almacenar direcciones en claro en una
 * colección que se limpia sola. El índice TTL borra los registros antiguos.
 */
const loginAttemptSchema = new Schema(
  {
    key: {
      type: String,
      required: true,
      unique: true,
    },
    failures: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    lockedUntil: {
      type: Date,
      default: null,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
)

loginAttemptSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })

export const LoginAttempt = model('LoginAttempt', loginAttemptSchema)
