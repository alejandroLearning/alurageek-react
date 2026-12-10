import type { CartDto, CartItemDto } from '../../../shared/cart'
import { Cart, type CartDocument } from '../models/cart'
import { Product } from '../models/product'

type CartItemDocument = CartDocument['items'][number]

/** Carrito vacío para cuentas que aún no han añadido nada. */
export function emptyCartDto(): CartDto {
  return {
    items: [],
    totalItems: 0,
    totalPriceCents: 0,
    updatedAt: null,
  }
}

/** Devuelve el carrito del usuario, creándolo si es la primera escritura. */
export async function getOrCreateCart(userId: string): Promise<CartDocument> {
  const cart = await Cart.findOneAndUpdate(
    { userId },
    { $setOnInsert: { userId, items: [] } },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true },
  )

  if (!cart) {
    throw new Error('No se pudo crear el carrito')
  }

  return cart
}

export function findCartItem(
  cart: CartDocument,
  productId: string,
): CartItemDocument | undefined {
  return cart.items.find((item) => item.productId.toString() === productId)
}

/**
 * Construye el DTO con precios y stock actuales.
 *
 * Las líneas cuyo producto ya no existe se eliminan del carrito, así no quedan
 * referencias huérfanas. La cantidad no se recorta si baja el stock: se marca
 * `inStock: false` para que el cliente avise y el checkout lo valide.
 */
export async function hydrateCart(cart: CartDocument): Promise<CartDto> {
  const ids = cart.items.map((item) => item.productId)
  const products = await Product.find({ _id: { $in: ids } })
  const productsById = new Map(
    products.map((product) => [product._id.toString(), product]),
  )

  const kept: CartItemDocument[] = []
  const items: CartItemDto[] = []
  let totalItems = 0
  let totalPriceCents = 0

  for (const item of cart.items) {
    const product = productsById.get(item.productId.toString())

    if (!product) continue

    kept.push(item)

    const lineTotalCents = product.priceCents * item.quantity
    totalItems += item.quantity
    totalPriceCents += lineTotalCents

    items.push({
      productId: product._id.toString(),
      name: product.name,
      imageUrl: product.imageUrl,
      priceCents: product.priceCents,
      quantity: item.quantity,
      stock: product.stock,
      lineTotalCents,
      inStock: item.quantity <= product.stock,
    })
  }

  if (kept.length !== cart.items.length) {
    cart.set('items', kept)
    await cart.save()
  }

  return {
    items,
    totalItems,
    totalPriceCents,
    updatedAt: cartUpdatedAt(cart),
  }
}

/** Mongoose añade `updatedAt` por `timestamps`, pero no al tipo inferido. */
function cartUpdatedAt(cart: CartDocument): string {
  const updatedAt = (cart as unknown as { updatedAt?: Date }).updatedAt
  return (updatedAt ?? new Date()).toISOString()
}
