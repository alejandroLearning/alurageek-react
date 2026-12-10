import { Router } from 'express'
import type { Response } from 'express'
import {
  cartItemInputSchema,
  cartQuantitySchema,
  CART_MAX_QUANTITY,
} from '../../../shared/cart'
import { isValidId } from '../lib/objectId'
import { Cart } from '../models/cart'
import { Product } from '../models/product'
import { sessionUser } from '../middleware/requireRole'
import {
  emptyCartDto,
  findCartItem,
  getOrCreateCart,
  hydrateCart,
} from '../services/cart'
import { sendInvalidBody } from './helpers'

/**
 * Carrito del usuario autenticado. `app.ts` monta este router detrás de
 * `requireRole('user')`, así que aquí siempre hay sesión.
 *
 * Los precios, totales y stock se leen de la base en cada respuesta; el cliente
 * nunca los envía. Las cantidades se fusionan por producto.
 */
export const cartRouter = Router()

function currentUserId(res: Response): string {
  return sessionUser(res)._id.toString()
}

function insufficientStock(res: Response, available: number): void {
  res.status(409).json({ error: 'insufficient_stock', available })
}

cartRouter.get('/', async (_req, res) => {
  const cart = await Cart.findOne({ userId: currentUserId(res) })

  if (!cart) {
    res.json(emptyCartDto())
    return
  }

  res.json(await hydrateCart(cart))
})

cartRouter.post('/items', async (req, res) => {
  const parsed = cartItemInputSchema.safeParse(req.body)

  if (!parsed.success) {
    sendInvalidBody(res, parsed.error)
    return
  }

  const { productId, quantity } = parsed.data
  const product = await Product.findById(productId)

  if (!product) {
    res.status(404).json({ error: 'product_not_found' })
    return
  }

  const cart = await getOrCreateCart(currentUserId(res))
  const item = findCartItem(cart, productId)
  const current = item?.quantity ?? 0
  const next = current + quantity

  if (next > product.stock) {
    insufficientStock(res, Math.max(0, product.stock - current))
    return
  }

  if (next > CART_MAX_QUANTITY) {
    res.status(409).json({ error: 'quantity_limit', max: CART_MAX_QUANTITY })
    return
  }

  if (item) {
    item.quantity = next
  } else {
    cart.items.push({ productId: product._id, quantity })
  }

  await cart.save()

  res.json(await hydrateCart(cart))
})

cartRouter.patch('/items/:productId', async (req, res) => {
  const { productId } = req.params

  if (!isValidId(productId)) {
    res.status(400).json({ error: 'invalid_id' })
    return
  }

  const parsed = cartQuantitySchema.safeParse(req.body)

  if (!parsed.success) {
    sendInvalidBody(res, parsed.error)
    return
  }

  const { quantity } = parsed.data
  const cart = await Cart.findOne({ userId: currentUserId(res) })
  const item = cart ? findCartItem(cart, productId) : undefined

  if (!cart || !item) {
    res.status(404).json({ error: 'not_in_cart' })
    return
  }

  if (quantity === 0) {
    cart.set(
      'items',
      cart.items.filter(
        (entry) => entry.productId.toString() !== productId,
      ),
    )
    await cart.save()
    res.json(await hydrateCart(cart))
    return
  }

  const product = await Product.findById(productId)

  if (!product) {
    // El producto desapareció: limpiamos la línea huérfana.
    cart.set(
      'items',
      cart.items.filter(
        (entry) => entry.productId.toString() !== productId,
      ),
    )
    await cart.save()
    res.status(404).json({ error: 'product_not_found' })
    return
  }

  if (quantity > product.stock) {
    insufficientStock(res, product.stock)
    return
  }

  item.quantity = quantity
  await cart.save()

  res.json(await hydrateCart(cart))
})

cartRouter.delete('/items/:productId', async (req, res) => {
  const { productId } = req.params

  if (!isValidId(productId)) {
    res.status(400).json({ error: 'invalid_id' })
    return
  }

  const cart = await Cart.findOne({ userId: currentUserId(res) })
  const item = cart ? findCartItem(cart, productId) : undefined

  if (!cart || !item) {
    res.status(404).json({ error: 'not_in_cart' })
    return
  }

  cart.set(
    'items',
    cart.items.filter((entry) => entry.productId.toString() !== productId),
  )
  await cart.save()

  res.json(await hydrateCart(cart))
})

cartRouter.delete('/', async (_req, res) => {
  const cart = await Cart.findOne({ userId: currentUserId(res) })

  if (!cart) {
    res.json(emptyCartDto())
    return
  }

  cart.set('items', [])
  await cart.save()

  res.json(await hydrateCart(cart))
})
