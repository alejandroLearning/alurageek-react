import { Schema, model, type InferSchemaType } from 'mongoose'
import { CART_MAX_QUANTITY } from '../../../shared/cart'

const cartItemSchema = new Schema(
  {
    productId: {
      type: Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
      max: CART_MAX_QUANTITY,
      validate: {
        validator: Number.isInteger,
        message: 'quantity debe ser un entero',
      },
    },
  },
  { _id: false },
)

const cartSchema = new Schema(
  {
    // Un carrito por cuenta; el índice único evita duplicados.
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    items: {
      type: [cartItemSchema],
      default: [],
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
)

export type CartAttrs = InferSchemaType<typeof cartSchema>

export const Cart = model('Cart', cartSchema)

/** Tipo exacto que devuelven las consultas de Mongoose para un carrito. */
export type CartDocument = NonNullable<
  Awaited<ReturnType<typeof Cart.findOne>>
>
