import { Router, type Response } from 'express'
import { isValidObjectId } from 'mongoose'
import type { ZodError } from 'zod'
import {
  productInputSchema,
  productListQuerySchema,
  productPatchSchema,
} from '../../../shared/products'
import { Product, toProductDto } from '../models/product'

export const productsRouter = Router()

/** Escapa caracteres especiales para que la búsqueda sea literal. */
function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function sendInvalidBody(res: Response, error: ZodError): void {
  res.status(400).json({
    error: 'invalid_body',
    details: error.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    })),
  })
}

function isValidId(id: string): boolean {
  return isValidObjectId(id)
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

productsRouter.post('/', async (req, res) => {
  const parsed = productInputSchema.safeParse(req.body)

  if (!parsed.success) {
    sendInvalidBody(res, parsed.error)
    return
  }

  const product = await Product.create(parsed.data)

  res
    .status(201)
    .location(`/api/products/${product._id.toString()}`)
    .json(toProductDto(product))
})

productsRouter.put('/:id', async (req, res) => {
  if (!isValidId(req.params.id)) {
    res.status(400).json({ error: 'invalid_id' })
    return
  }

  const parsed = productInputSchema.safeParse(req.body)

  if (!parsed.success) {
    sendInvalidBody(res, parsed.error)
    return
  }

  const product = await Product.findByIdAndUpdate(req.params.id, parsed.data, {
    returnDocument: 'after',
    runValidators: true,
  })

  if (!product) {
    res.status(404).json({ error: 'not_found' })
    return
  }

  res.json(toProductDto(product))
})

productsRouter.patch('/:id', async (req, res) => {
  if (!isValidId(req.params.id)) {
    res.status(400).json({ error: 'invalid_id' })
    return
  }

  const parsed = productPatchSchema.safeParse(req.body)

  if (!parsed.success) {
    sendInvalidBody(res, parsed.error)
    return
  }

  const product = await Product.findByIdAndUpdate(req.params.id, parsed.data, {
    returnDocument: 'after',
    runValidators: true,
  })

  if (!product) {
    res.status(404).json({ error: 'not_found' })
    return
  }

  res.json(toProductDto(product))
})

productsRouter.delete('/:id', async (req, res) => {
  if (!isValidId(req.params.id)) {
    res.status(400).json({ error: 'invalid_id' })
    return
  }

  const product = await Product.findByIdAndDelete(req.params.id)

  if (!product) {
    res.status(404).json({ error: 'not_found' })
    return
  }

  res.status(204).end()
})
