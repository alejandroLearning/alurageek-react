import { createServer } from 'node:http'

/**
 * API falsa para las pruebas E2E.
 *
 * La API real se cubre con Vitest + Supertest (incluida la pasarela de pagos),
 * así que aquí solo necesitamos respuestas deterministas para los flujos de
 * navegador: sesión, catálogo, carrito, pedidos y confirmación del pago.
 *
 * El checkout simulado devuelve la URL de éxito real de la app, de modo que
 * Playwright recorre el mismo camino que al volver de Stripe (carga completa,
 * confirmación y vaciado del carrito).
 */
const PORT = Number(process.env.E2E_API_PORT ?? 4000)
const WEB_URL = process.env.E2E_WEB_URL ?? 'http://127.0.0.1:5173'
const CONFIRM_DELAY_MS = Number(process.env.E2E_CONFIRM_DELAY ?? 400)

const NOW = '2026-12-15T10:00:00.000Z'
const IMAGES = ['/img/eyeglasses.png', '/img/plantilla.jpeg']

const BASE_PRODUCTS = [
  ['Robot explorador', 2599, 9],
  ['Mecha azul', 7999, 4],
  ['Consola retro', 12500, 6],
  ['Teclado mecánico', 4599, 12],
  ['Reloj pixel', 3299, 3],
  ['Lámpara neón', 1899, 15],
  ['Taza geek', 999, 20],
  ['Póster arcade', 1499, 7],
].map(([name, priceCents, stock], index) => ({
  id: `66a1b2c3d4e5f6a7b8c9e${String(index).padStart(3, '0')}`,
  name,
  description: `Producto de prueba: ${name}.`,
  priceCents,
  imageUrl: IMAGES[index % IMAGES.length],
  stock,
  createdAt: NOW,
  updatedAt: NOW,
}))

const USERS = [
  {
    id: '66a1b2c3d4e5f6a7b8c9d001',
    email: 'cliente@ejemplo.com',
    role: 'user',
    emailVerified: true,
    createdAt: NOW,
  },
  {
    id: '66a1b2c3d4e5f6a7b8c9d002',
    email: 'admin@ejemplo.com',
    role: 'admin',
    emailVerified: true,
    createdAt: NOW,
  },
  {
    id: '66a1b2c3d4e5f6a7b8c9d003',
    email: 'superadmin@ejemplo.com',
    role: 'superadmin',
    emailVerified: true,
    createdAt: NOW,
  },
]

let products = []
let cartItems = []
let orders = []
let session = null
let orderSequence = 0

function resetState() {
  products = BASE_PRODUCTS.map((product) => ({ ...product }))
  cartItems = []
  orders = []
  session = null
  orderSequence = 0
}

function send(res, status, data) {
  if (status === 204) {
    res.writeHead(204)
    res.end()
    return
  }

  res.writeHead(status, { 'Content-Type': 'application/json' })
  res.end(JSON.stringify(data))
}

function readBody(req) {
  return new Promise((resolve) => {
    let raw = ''
    req.on('data', (chunk) => {
      raw += chunk
    })
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {})
      } catch {
        resolve({})
      }
    })
  })
}

function requireSession(res) {
  if (session) return true
  send(res, 401, { error: 'unauthorized' })
  return false
}

function buildCart() {
  const items = cartItems
    .map(({ productId, quantity }) => {
      const product = products.find((entry) => entry.id === productId)
      if (!product) return null

      return {
        productId,
        name: product.name,
        imageUrl: product.imageUrl,
        priceCents: product.priceCents,
        quantity,
        stock: product.stock,
        lineTotalCents: product.priceCents * quantity,
        inStock: quantity <= product.stock,
      }
    })
    .filter(Boolean)

  return {
    items,
    totalItems: items.reduce((sum, item) => sum + item.quantity, 0),
    totalPriceCents: items.reduce((sum, item) => sum + item.lineTotalCents, 0),
    updatedAt: new Date().toISOString(),
  }
}

function setCartQuantity(productId, quantity) {
  const index = cartItems.findIndex((line) => line.productId === productId)

  if (quantity <= 0) {
    if (index !== -1) cartItems.splice(index, 1)
    return
  }

  if (index === -1) cartItems.push({ productId, quantity })
  else cartItems[index].quantity = quantity
}

function createOrder() {
  orderSequence += 1
  const cart = buildCart()
  const order = {
    id: `66a1b2c3d4e5f6a7b8c9d1${String(orderSequence).padStart(2, '0')}`,
    status: 'pending',
    items: cart.items.map(
      ({ productId, name, imageUrl, priceCents, quantity, lineTotalCents }) => ({
        productId,
        name,
        imageUrl,
        priceCents,
        quantity,
        lineTotalCents,
      }),
    ),
    totalItems: cart.totalItems,
    totalPriceCents: cart.totalPriceCents,
    currency: 'usd',
    createdAt: new Date().toISOString(),
    paidAt: null,
  }

  orders.unshift(order)
  return order
}

function decrementStock(order) {
  for (const item of order.items) {
    const product = products.find((entry) => entry.id === item.productId)
    if (product) product.stock = Math.max(0, product.stock - item.quantity)
  }
}

resetState()

createServer(async (req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost')
  const path = url.pathname

  if (req.method === 'OPTIONS') {
    send(res, 204)
    return
  }

  if (path === '/api/__test/reset' && req.method === 'POST') {
    resetState()
    send(res, 204)
    return
  }

  if (path === '/api/auth/me') {
    if (!session) {
      send(res, 401, { error: 'unauthorized' })
      return
    }
    send(res, 200, { user: session })
    return
  }

  if (path === '/api/auth/oauth/providers') {
    send(res, 200, { providers: [] })
    return
  }

  if (path === '/api/auth/login' && req.method === 'POST') {
    const body = await readBody(req)
    const user = USERS.find((entry) => entry.email === body.email)

    if (!user || !body.password) {
      send(res, 401, { error: 'invalid_credentials' })
      return
    }

    session = { ...user }
    send(res, 200, { user: session })
    return
  }

  if (path === '/api/auth/logout' && req.method === 'POST') {
    session = null
    send(res, 204)
    return
  }

  if (path === '/api/products') {
    const search = (url.searchParams.get('search') ?? '').trim().toLowerCase()
    const page = Math.max(1, Number(url.searchParams.get('page') ?? 1))
    const limit = Math.min(
      48,
      Math.max(1, Number(url.searchParams.get('limit') ?? 12)),
    )
    const filtered = products.filter((product) =>
      product.name.toLowerCase().includes(search),
    )
    const start = (page - 1) * limit
    const items = filtered.slice(start, start + limit)

    send(res, 200, {
      items,
      pagination: {
        page,
        limit,
        total: filtered.length,
        stockTotal: filtered.reduce((sum, product) => sum + product.stock, 0),
        totalPages: Math.max(1, Math.ceil(filtered.length / limit)),
      },
    })
    return
  }

  if (path === '/api/cart') {
    if (!requireSession(res)) return

    if (req.method === 'DELETE') {
      cartItems = []
      send(res, 200, buildCart())
      return
    }

    send(res, 200, buildCart())
    return
  }

  if (path === '/api/cart/items' && req.method === 'POST') {
    if (!requireSession(res)) return

    const body = await readBody(req)
    const product = products.find((entry) => entry.id === body.productId)

    if (!product) {
      send(res, 404, { error: 'product_not_found' })
      return
    }

    const current =
      cartItems.find((line) => line.productId === body.productId)?.quantity ?? 0
    const quantity = current + (body.quantity ?? 1)

    if (quantity > product.stock) {
      send(res, 409, {
        error: 'insufficient_stock',
        available: product.stock,
      })
      return
    }

    setCartQuantity(body.productId, quantity)
    send(res, 200, buildCart())
    return
  }

  if (path.startsWith('/api/cart/items/')) {
    if (!requireSession(res)) return

    const productId = decodeURIComponent(path.split('/').pop())

    if (req.method === 'PATCH') {
      const body = await readBody(req)
      setCartQuantity(productId, body.quantity ?? 0)
      send(res, 200, buildCart())
      return
    }

    if (req.method === 'DELETE') {
      setCartQuantity(productId, 0)
      send(res, 200, buildCart())
      return
    }
  }

  if (path === '/api/orders' && req.method === 'POST') {
    if (!requireSession(res)) return

    const cart = buildCart()

    if (cart.items.length === 0) {
      send(res, 409, { error: 'cart_empty' })
      return
    }

    const order = createOrder()
    send(res, 201, {
      order,
      checkoutUrl: `${WEB_URL}/pedido/${order.id}?session_id=cs_test_e2e`,
    })
    return
  }

  if (path === '/api/orders') {
    if (!requireSession(res)) return
    send(res, 200, { items: orders })
    return
  }

  if (path.startsWith('/api/orders/')) {
    if (!requireSession(res)) return

    const [, , , id, action] = path.split('/')
    const order = orders.find((entry) => entry.id === id)

    if (!order) {
      send(res, 404, { error: 'order_not_found' })
      return
    }

    if (action === 'confirm' && req.method === 'POST') {
      // Simula la verificación contra Stripe: la carga inicial del carrito
      // suele responder antes y la app debe resincronizarla al confirmar.
      await new Promise((resolve) => setTimeout(resolve, CONFIRM_DELAY_MS))

      if (order.status === 'pending') {
        order.status = 'paid'
        order.paidAt = new Date().toISOString()
        decrementStock(order)
        cartItems = []
      }

      send(res, 200, order)
      return
    }

    if (action === 'cancel' && req.method === 'POST') {
      if (order.status === 'pending') order.status = 'cancelled'
      send(res, 200, order)
      return
    }

    send(res, 200, order)
    return
  }

  if (path === '/api/admin/users') {
    if (!session || session.role === 'user') {
      send(res, 403, { error: 'forbidden' })
      return
    }
    send(res, 200, { users: USERS })
    return
  }

  if (path.startsWith('/api/admin/products/') && req.method === 'PATCH') {
    if (!session || session.role === 'user') {
      send(res, 403, { error: 'forbidden' })
      return
    }

    const id = path.split('/').pop()
    const index = products.findIndex((product) => product.id === id)

    if (index === -1) {
      send(res, 404, { error: 'not_found' })
      return
    }

    const body = await readBody(req)
    products[index] = {
      ...products[index],
      ...body,
      updatedAt: new Date().toISOString(),
    }
    send(res, 200, products[index])
    return
  }

  send(res, 404, { error: 'not_found' })
}).listen(PORT, () => {
  console.log(`E2E mock API on http://127.0.0.1:${PORT}`)
})
