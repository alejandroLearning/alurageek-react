# Progreso

Estado del desarrollo por bloques. Leer junto a `docs/DECISIONS.md`.

## Estado actual

- Bloques 0, 1 y 2 completados.
- La app sigue siendo React + Vite con CRUD contra `json-server` (local) y mockAPI (producción).
- Voz natural, lightbox y botón "Limpiar" ya están implementados y commiteados.
- La API vive en `server/` (Express 5 + TS) con healthcheck, conexión a Mongo y lectura de productos.

## Bloques

- [x] 0. Base: commits, CI y documentación
- [x] 1. API: esqueleto Express + TS, healthcheck, entorno y conexión a Mongo
- [x] 2. Productos: modelo, seed, lectura con paginación y búsqueda
- [ ] 3. Productos: creación, edición, borrado y errores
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

Bloque 3: CRUD de productos en la API (`POST`, `PUT/PATCH` y `DELETE`),
validación del cuerpo con Zod, respuestas de error coherentes y tests de integración.
No tocar el frontend.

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
