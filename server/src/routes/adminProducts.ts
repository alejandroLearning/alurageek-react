import { Router } from 'express'
import {
  productInputSchema,
  productPatchSchema,
} from '../../../shared/products'
import { isValidId } from '../lib/objectId'
import { Product, toProductDto } from '../models/product'
import { sendInvalidBody } from './helpers'

/**
 * Escrituras del catálogo. `app.ts` monta este router detrás de
 * `requireRole('admin')`, así que aquí ya hay sesión de administrador.
 */
export const adminProductsRouter = Router()

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * El nombre se compara sin distinguir mayúsculas y sin espacios sobrantes;
 * la URL debe ser exactamente la misma. Se ignora el propio producto al editar.
 */
async function findDuplicate(
  fields: { name?: string; imageUrl?: string },
  excludeId?: string,
): Promise<'product_name_exists' | 'product_image_exists' | null> {
  const filter = excludeId ? { _id: { $ne: excludeId } } : {}

  if (fields.name) {
    const sameName = await Product.exists({
      ...filter,
      name: { $regex: `^${escapeRegExp(fields.name)}$`, $options: 'i' },
    })

    if (sameName) return 'product_name_exists'
  }

  if (fields.imageUrl) {
    const sameImage = await Product.exists({
      ...filter,
      imageUrl: fields.imageUrl,
    })

    if (sameImage) return 'product_image_exists'
  }

  return null
}

adminProductsRouter.post('/', async (req, res) => {
  const parsed = productInputSchema.safeParse(req.body)

  if (!parsed.success) {
    sendInvalidBody(res, parsed.error)
    return
  }

  const duplicate = await findDuplicate(parsed.data)

  if (duplicate) {
    res.status(409).json({ error: duplicate })
    return
  }

  const product = await Product.create(parsed.data)

  res
    .status(201)
    .location(`/api/admin/products/${product._id.toString()}`)
    .json(toProductDto(product))
})

adminProductsRouter.put('/:id', async (req, res) => {
  if (!isValidId(req.params.id)) {
    res.status(400).json({ error: 'invalid_id' })
    return
  }

  const parsed = productInputSchema.safeParse(req.body)

  if (!parsed.success) {
    sendInvalidBody(res, parsed.error)
    return
  }

  const duplicate = await findDuplicate(parsed.data, req.params.id)

  if (duplicate) {
    res.status(409).json({ error: duplicate })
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

adminProductsRouter.patch('/:id', async (req, res) => {
  if (!isValidId(req.params.id)) {
    res.status(400).json({ error: 'invalid_id' })
    return
  }

  const parsed = productPatchSchema.safeParse(req.body)

  if (!parsed.success) {
    sendInvalidBody(res, parsed.error)
    return
  }

  const duplicate = await findDuplicate(parsed.data, req.params.id)

  if (duplicate) {
    res.status(409).json({ error: duplicate })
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

adminProductsRouter.delete('/:id', async (req, res) => {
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
