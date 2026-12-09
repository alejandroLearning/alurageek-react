import {
  Schema,
  model,
  type InferSchemaType,
} from 'mongoose'
import { userRoles, type AuthUserDto, type UserRole } from '../../../shared/auth'

const userSchema = new Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    // select: false evita que el hash salga en consultas normales.
    // No es obligatorio: las cuentas creadas con OAuth no tienen contraseña.
    passwordHash: {
      type: String,
      required: false,
      select: false,
    },
    // Identificador estable del proveedor. `sparse` permite que la mayoría de
    // usuarios (login local) no tengan estos campos sin chocar con el índice.
    googleId: {
      type: String,
      unique: true,
      sparse: true,
    },
    facebookId: {
      type: String,
      unique: true,
      sparse: true,
    },
    role: {
      type: String,
      enum: [...userRoles],
      default: 'user',
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
)

export type UserAttrs = InferSchemaType<typeof userSchema>

export const User = model('User', userSchema)

/** Tipo de documento hidratado tal y como lo infiere Mongoose. */
export type UserDocument = InstanceType<typeof User>

/** Campos mínimos para construir el DTO; acepta documentos de Mongoose. */
export interface UserLike {
  _id: { toString(): string }
  email: string
  role: UserRole
  createdAt: Date
}

export function toAuthUserDto(user: UserLike): AuthUserDto {
  return {
    id: user._id.toString(),
    email: user.email,
    role: user.role,
    createdAt: user.createdAt.toISOString(),
  }
}
