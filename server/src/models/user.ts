import { Schema, model } from 'mongoose'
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
    passwordHash: {
      type: String,
      required: true,
      select: false,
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

export const User = model('User', userSchema)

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
