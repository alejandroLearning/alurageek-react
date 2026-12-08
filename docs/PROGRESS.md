# Progreso

Estado del desarrollo por bloques. Leer junto a `docs/DECISIONS.md`.

## Estado actual

- Bloques 0, 1, 2 y 3 completados.
- La app sigue siendo React + Vite con CRUD contra `json-server` (local) y mockAPI (producción).
- Voz natural, lightbox y botón "Limpiar" ya están implementados y commiteados.
- La API vive en `server/` (Express 5 + TS) con healthcheck, conexión a Mongo y CRUD de productos.

## Bloques

- [x] 0. Base: commits, CI y documentación
- [x] 1. API: esqueleto Express + TS, healthcheck, entorno y conexión a Mongo
- [x] 2. Productos: modelo, seed, lectura con paginación y búsqueda
- [x] 3. Productos: creación, edición, borrado y errores
- [ ] 4. Frontend: cliente API y lectura con TanStack Query
- [ ] 5. Frontend: escritura contra la API y retirada de json-server/mock
- [ ] 6. Despliegue: Atlas + Render + proxy en Vercel
- [ ] 7. Auth: usuarios, registro, login y sesión
- [ ] 8. Auth: CSRF, rate limit, bloqueo y revocación
- [ ] 9. Frontend: router, sesión, login y rutas protegidas
- [ ] 10. OAuth: Google y GitHub
- [ ] 11. OAuth frontend
- [ ] 12. Roles y panel admin
- [ ] 13. i18n es/en
- [ ] 14. Tema y preferencias (tema, productos por página)
- [ ] 15. Carrito backend (stock, totales, fusión)
- [ ] 16. Carrito frontend
- [ ] 17. Órdenes y Stripe test
- [ ] 18. Endurecer y documentar (email, CSP, OpenAPI, E2E)

## Siguiente paso

Bloque 4: cliente de API en el frontend y lectura de productos con TanStack Query,
sin retirar todavía `json-server`/mockAPI. No tocar la escritura aún.

## Notas del bloque 3

| Método | Ruta | Respuesta |
|---|---|---|
| `GET` | `/api/products` | 200 con lista paginada |
| `GET` | `/api/products/:id` | 200 con el producto |
| `POST` | `/api/products` | 201 + `Location` |
| `PUT` | `/api/products/:id` | 200 (reemplazo completo) |
| `PATCH` | `/api/products/:id` | 200 (solo campos enviados) |
| `DELETE` | `/api/products/:id` | 204 sin cuerpo |

- `PUT` usa el mismo esquema que `POST`: los campos omitidos vuelven a sus valores
  por defecto (`description: ''`, `stock: 0`).
- `PATCH` no aplica defaults y exige al menos un campo.
- Zod elimina campos desconocidos: `_id`, `id`, `role`, etc. no se pueden inyectar.
- Errores homogéneos en JSON:
  - `400 { error: 'invalid_body', details: [{ field, message }] }`
  - `400 { error: 'invalid_query' | 'invalid_id' | 'invalid_json' }`
  - `404 { error: 'not_found' }`
  - `500 { error: 'internal_error' }`
- El manejador central traduce `ValidationError` y `CastError` de Mongoose.
- Las rutas de escritura están abiertas por ahora; la protección con sesión y roles
  llega en los bloques 12+ (no olvidar al llegar a producción).

## Notas del bloque 2

- `GET /api/products?page=1&limit=12&search=texto`.
- Respuesta: `{ items: ProductDto[], pagination: { page, limit, total, totalPages } }`.
- `limit` admitido: 1–48; `page` mínimo 1; búsqueda máxima de 100 caracteres.
- Búsqueda literal e insensible a mayúsculas sobre `name` y `description`
  (se escapan los caracteres de regex, así que `.*` no actúa como comodín).
- Orden: `createdAt` descendente y `_id` descendente para paginación estable.
- Los precios se guardan en `priceCents`; el seed convierte los euros de `db.json`
  con `Math.round(precio * 100)`.
- Seed: `npm run seed:api` (borra y recarga). En producción exige `-- --force`.
- Esquema de consulta y tipos del DTO en `shared/products.ts`.
- `zod` está instalado en la raíz para que `shared/` pueda usarlo desde el frontend;
  la API mantiene su propia dependencia.

## Notas del bloque 1

- `server/` es un paquete independiente (sin workspaces) con su propio `package-lock.json`.
- Scripts en la raíz: `npm run dev:api`, `npm run check:api`, `npm run build:api`.
- Variables en `server/.env.example`; `server/.env` no se sube.
- Tests con Vitest + Supertest + `mongodb-memory-server`.
- El binario de MongoDB para tests se guarda en `server/.cache/mongodb-binaries`
  (ignorado por git) y se cachea en CI.
- La API escucha antes de conectar a Mongo para que el healthcheck responda;
  en producción, si Mongo falla, el proceso termina con código 1.
- Rutas: `GET /health` (Render) y `GET /api/health` (a través del proxy de Vercel).
