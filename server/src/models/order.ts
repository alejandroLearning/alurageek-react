import { Schema, model, type InferSchemaType } from 'mongoose'
import { ORDER_STATUSES } from '../../../shared/orders'
import { CART_MAX_QUANTITY } from '../../../shared/cart'

const orderItemSchema = new Schema(
  {
    productId: {
      type: Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    // Snapshot: aunque el producto cambie o se borre, el pedido conserva lo comprado.
    name: { type: String, required: true, trim: true, maxlength: 120 },
    imageUrl: { type: String, required: true, trim: true, maxlength: 2048 },
    priceCents: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'priceCents debe ser un entero (centavos)',
      },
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
    lineTotalCents: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'lineTotalCents debe ser un entero (centavos)',
      },
    },
  },
  { _id: false },
)

const orderSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: ORDER_STATUSES,
      default: 'pending',
      required: true,
    },
    items: {
      type: [orderItemSchema],
      required: true,
    },
    totalItems: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: 'totalItems debe ser un entero',
      },
    },
    totalPriceCents: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'totalPriceCents debe ser un entero (centavos)',
      },
    },
    currency: {
      type: String,
      default: 'usd',
      required: true,
      lowercase: true,
      trim: true,
      maxlength: 3,
    },
    stripeSessionId: {
      type: String,
      default: null,
      trim: true,
    },
    paidAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
)

// Historial por usuario, del más nuevo al más antiguo.
orderSchema.index({ userId: 1, createdAt: -1, _id: -1 })

export type OrderAttrs = InferSchemaType<typeof orderSchema>

export const Order = model('Order', orderSchema)

/** Tipo exacto que devuelven las consultas de Mongoose para un pedido. */
export type OrderDocument = NonNullable<
  Awaited<ReturnType<typeof Order.findOne>>
>
