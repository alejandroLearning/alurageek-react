import { Schema, model, type HydratedDocument, type InferSchemaType } from 'mongoose'

const sessionSchema = new Schema(
  {
    // Solo guardamos el hash SHA-256; el token real vive en la cookie.
    tokenHash: {
      type: String,
      required: true,
      unique: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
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

// Mongo borra las sesiones caducadas; además las consultas comprueban expiresAt.
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 })

export type SessionAttrs = InferSchemaType<typeof sessionSchema>
export type SessionDocument = HydratedDocument<SessionAttrs>

export const Session = model('Session', sessionSchema)
