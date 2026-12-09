#!/usr/bin/env node
// Comprueba el despliegue real: frontend de Vercel, proxy /api y API de Render.
// Uso: npm run smoke:prod -- https://tu-app.vercel.app

const baseUrl = process.argv[2]?.replace(/\/+$/, '')

if (!baseUrl) {
  console.error('Uso: npm run smoke:prod -- https://tu-app.vercel.app')
  process.exit(1)
}

async function getJson(path) {
  const response = await fetch(`${baseUrl}${path}`, {
    signal: AbortSignal.timeout(90_000),
  })

  const body = await response.json().catch(() => null)

  if (!response.ok) {
    throw new Error(
      `${path} devolvió ${response.status}: ${JSON.stringify(body)}`,
    )
  }

  return body
}

try {
  const health = await getJson('/api/health')

  if (health.db !== 'connected') {
    throw new Error(`La API no está conectada a Mongo (db: ${health.db})`)
  }

  const products = await getJson('/api/products?page=1&limit=1')

  if (
    !Array.isArray(products.items) ||
    typeof products.pagination?.total !== 'number'
  ) {
    throw new Error('La respuesta de /api/products no tiene el formato esperado')
  }

  console.log(`OK ${baseUrl}`)
  console.log(`  db: ${health.db}`)
  console.log(`  productos: ${products.pagination.total}`)
  console.log('  proxy /api y API de Render funcionando')
} catch (error) {
  console.error(`Fallo comprobando ${baseUrl}`)
  console.error(`  ${error instanceof Error ? error.message : error}`)
  console.error(
    '  Si la API estaba dormida, espera unos segundos y vuelve a intentarlo.',
  )
  process.exitCode = 1
}
