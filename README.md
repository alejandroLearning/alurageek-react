# AluraGeek React

Migración de mi reto AluraGeek a una aplicación **MERN**: React + Vite en el
frontend y una API propia con Node, Express y MongoDB.

## Requisitos

- Node 22 o superior.
- Una base de datos MongoDB: Atlas M0 (gratis) o MongoDB Community local.

## Puesta en marcha

```powershell
npm install
npm --prefix server install

# Configura la API
Copy-Item server/.env.example server/.env
# Edita server/.env y pon tu MONGODB_URI de Atlas

# Carga los productos iniciales desde server/db.json
npm run seed:api

# Levanta web y API a la vez
npm start
```

- Web: `http://localhost:5173`
- API: `http://localhost:4000/api/health`

El frontend lee `VITE_API_URL` del `.env` de la raíz
(`http://localhost:4000/api` por defecto). La API valida sus variables en
`server/.env`; ninguna de las dos se sube al repositorio.

## Scripts

| Comando | Qué hace |
|---|---|
| `npm start` | Web + API a la vez |
| `npm run dev` | Solo la web (Vite) |
| `npm run dev:api` | Solo la API (tsx watch) |
| `npm run seed:api` | Borra y recarga los productos desde `server/db.json` |
| `npm run build` | Build del frontend |
| `npm run build:api` | Build de la API |
| `npm run lint` | oxlint |
| `npm run typecheck` | Tipos del frontend |
| `npm test` | Tests del frontend |
| `npm run check` | Lint + tipos + tests del frontend |
| `npm run check:api` | Tipos + tests de la API |

## API

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/api/health` | Estado de la API y de Mongo |
| `GET` | `/api/products` | Lista paginada (`page`, `limit`, `search`) |
| `GET` | `/api/products/:id` | Producto por id |
| `POST` | `/api/products` | Crear |
| `PUT` | `/api/products/:id` | Reemplazar |
| `PATCH` | `/api/products/:id` | Actualizar campos sueltos |
| `DELETE` | `/api/products/:id` | Borrar |

Los precios se guardan como enteros en centavos (`priceCents`). Los errores
siguen un formato JSON único (`invalid_body`, `invalid_id`, `not_found`, ...).

## Estructura

```
alurageek-react/
├─ src/       frontend React (feature-based)
│  ├─ features/products/
│  │  ├─ api/         cliente HTTP y servicio de productos
│  │  ├─ components/  formulario, lista, tarjetas, modal
│  │  ├─ hooks/       lectura (TanStack Query) y acciones
│  │  └─ lib/         validaciones, formato y alertas
│  └─ shared/         UI y hooks reutilizables
├─ server/    API Express + Mongoose
│  ├─ src/models/     modelo Product
│  ├─ src/routes/     health y products
│  ├─ src/scripts/    seed desde db.json
│  └─ tests/          Vitest + Supertest + MongoDB en memoria
├─ shared/    tipos y esquemas Zod compartidos
└─ docs/      PROGRESS.md y DECISIONS.md
```

## Tests

- Frontend: Vitest + Testing Library.
- API: Vitest + Supertest + `mongodb-memory-server` (no necesita Mongo real).
- CI: lint, tipos, tests y build de ambos paquetes en GitHub Actions.

## Despliegue

Pendiente del bloque 6: frontend en Vercel, API en Render y MongoDB Atlas M0.
El antiguo despliegue a GitHub Pages con mockAPI se retiró junto con los
backends temporales.
