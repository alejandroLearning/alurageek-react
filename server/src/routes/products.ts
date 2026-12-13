import { Router } from 'express'
import { productListQuerySchema } from '../../../shared/products'
import { isValidId } from '../lib/objectId'
import { Product, toProductDto } from '../models/product'

/**
 * Catálogo público: solo lectura. Las escrituras viven en
 * `adminProducts.ts`, protegidas por rol.
 */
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

  const [total, stockAggregate, products] = await Promise.all([
    Product.countDocuments(filter),
    Product.aggregate<{ stockTotal: number }>([
      { $match: filter },
      { $group: { _id: null, stockTotal: { $sum: '$stock' } } },
    ]),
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
      stockTotal: stockAggregate[0]?.stockTotal ?? 0,
      totalPages: Math.ceil(total / limit),
    },
  })
})

productsRouter.get('/:id', async (req, res) => {
  if (!isValidId(req.params.id)) {
    res.status(400).json({ error: 'invalid_id' })
    return
  }

  const product = await Product.findById(req.params.id)

  if (!product) {
    res.status(404).json({ error: 'not_found' })
    return
  }

  res.json(toProductDto(product))
})
