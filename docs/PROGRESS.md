# Progreso

Estado del desarrollo por bloques. Leer junto a `docs/DECISIONS.md`.

## Estado actual

- Bloque 0 completado.
- La app sigue siendo React + Vite con CRUD contra `json-server` (local) y mockAPI (producción).
- Voz natural, lightbox y botón "Limpiar" ya están implementados y commiteados.

## Bloques

- [x] 0. Base: commits, CI y documentación
- [ ] 1. API: esqueleto Express + TS, healthcheck, entorno y conexión a Mongo
- [ ] 2. Productos: modelo, seed, lectura con paginación y búsqueda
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

Bloque 1: crear `server/` con Express 5 + TypeScript, configuración de entorno,
healthcheck, conexión a Mongo y primer test de integración. No tocar el frontend.
