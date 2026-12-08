import { Router } from 'express'
import { productListQuerySchema } from '../../../shared/products'
import {
  Product,
  toProductDto,
} from '../models/product'

export const productsRouter = Router()

/** Escapa caracteres especiales para que la búsqueda sea literal. */
function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

productsRouter.get('/', async (req, res) => {
  const parsed = productListQuerySchema.safeParse(req.query)

  if (!parsed.success) {
    res.status(400).json({
      error: 'invalid_query',
      details: parsed.error.issues.map((issue) => ({
        field: issue.path.join('.'),
        message: issue.message,
      })),
    })
    return
  }

  const { page, limit, search } = parsed.data
  const filter: Record<string, unknown> = {}

  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i')
    filter.$or = [{ name: pattern }, { description: pattern }]
  }

  const [total, products] = await Promise.all([
    Product.countDocuments(filter),
    Product.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
  ])

  res.json({
    items: products.map(toProductDto),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  })
})
