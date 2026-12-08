import {
  Schema,
  model,
  type HydratedDocument,
  type InferSchemaType,
} from 'mongoose'
import type { ProductDto } from '../../../shared/products'

const productSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: '',
    },
    priceCents: {
      type: Number,
      required: true,
      min: 0,
      max: 100_000_000,
      validate: {
        validator: Number.isInteger,
        message: 'priceCents debe ser un entero (centavos)',
      },
    },
    imageUrl: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2048,
      match: /^https?:\/\/\S+$/i,
    },
    stock: {
      type: Number,
      required: true,
      min: 0,
      max: 1_000_000,
      default: 0,
      validate: {
        validator: Number.isInteger,
        message: 'stock debe ser un entero',
      },
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
)

// La lectura ordena por novedad; este índice evita un sort en memoria.
productSchema.index({ createdAt: -1, _id: -1 })

export type ProductAttrs = InferSchemaType<typeof productSchema>
export type ProductDocument = HydratedDocument<ProductAttrs>

/** Campos mínimos que necesita el DTO (acepta documentos de Mongoose). */
interface ProductLike {
  _id: { toString(): string }
  name: string
  description?: string | null
  priceCents: number
  imageUrl: string
  stock: number
  createdAt: Date
  updatedAt: Date
}

export const Product = model('Product', productSchema)

export function toProductDto(product: ProductLike): ProductDto {
  return {
    id: product._id.toString(),
    name: product.name,
    description: product.description ?? '',
    priceCents: product.priceCents,
    imageUrl: product.imageUrl,
    stock: product.stock,
    createdAt: product.createdAt.toISOString(),
    updatedAt: product.updatedAt.toISOString(),
  }
}
