# AluraGeek React

Migración de mi reto AluraGeek a una aplicación **MERN**: React + Vite en el
frontend y una API propia con Node, Express y MongoDB.

## Requisitos

- Node 22 o superior.
- MongoDB: **no hace falta instalarlo**. `npm start` levanta un MongoDB local
  automáticamente (binario de `mongodb-memory-server`, datos en
  `server/.data/mongo`). Si prefieres Atlas M0, cambia `MONGODB_URI` en
  `server/.env`.

## Puesta en marcha

```powershell
npm install
npm --prefix server install

# Configura la API (por defecto ya apunta al MongoDB local)
Copy-Item server/.env.example server/.env

# Carga los productos iniciales desde server/db.json
npm run seed:api

# Levanta MongoDB local, web y API a la vez
npm start
```

- Web: `http://localhost:5173`
- API: `http://localhost:4000/api/health`

El frontend pide siempre a `/api`. En local, Vite reenvía `/api` a
`http://localhost:4000` (ver `vite.config.ts`); en producción hace lo mismo el
proxy de Vercel. Por eso no hace falta configurar CORS ni una URL absoluta en el
navegador. La API valida sus variables en `server/.env`; ninguna de las dos se
sube al repositorio.

Si usas Atlas y la API responde `db: "disconnected"`, añade tu IP pública en
*Network Access* de Atlas o vuelve a `mongodb://127.0.0.1:27017/alurageek`.

## Scripts

| Comando | Qué hace |
|---|---|
| `npm start` | MongoDB local + web + API |
| `npm run dev:db` | Solo el MongoDB local persistente |
| `npm run dev` | Solo la web (Vite) |
| `npm run dev:api` | Solo la API (tsx watch) |
| `npm run seed:api` | Borra y recarga los productos desde `server/db.json` |
| `npm run role:set -- --email ... --role ...` | Asigna un rol a una cuenta existente |
| `npm run db:drop-legacy-indexes` | Borra índices OAuth heredados de `users` (`--dry-run` para simular) |
| `npm run build` | Build del frontend |
| `npm run build:api` | Build de la API |
| `npm run lint` | oxlint |
| `npm run typecheck` | Tipos del frontend |
| `npm test` | Tests del frontend |
| `npm run test:e2e` | E2E de Playwright con API simulada |
| `npm run test:e2e:ui` | E2E en modo interactivo |
| `npm run check` | Lint + tipos + tests del frontend |
| `npm run check:api` | Tipos + tests de la API |
| `npm run lint:openapi` | Valida `docs/openapi.yaml` con Redocly |
| `npm run smoke:prod` | Comprueba health, proxy, productos, OAuth y rutas SPA en producción |

## API

| Método | Ruta | Descripción |
|---|---|---|
| `GET` | `/api/health` | Estado de la API y de Mongo |
| `GET` | `/api/products` | Lista paginada (`page`, `limit`, `search`) |
| `GET` | `/api/products/:id` | Producto por id |
| `GET` | `/api/cart` | Carrito del usuario (user+) |
| `POST` | `/api/cart/items` | Añadir producto; fusiona líneas |
| `PATCH` | `/api/cart/items/:productId` | Cambiar cantidad (`0` elimina) |
| `DELETE` | `/api/cart/items/:productId` | Quitar una línea |
| `DELETE` | `/api/cart` | Vaciar el carrito |
| `POST` | `/api/orders` | Crear pedido y sesión de pago (user+) |
| `GET` | `/api/orders` | Historial de pedidos del usuario (user+) |
| `GET` | `/api/orders/:id` | Detalle de un pedido propio (user+) |
| `POST` | `/api/orders/:id/confirm` | Confirmar pago y descontar stock (user+) |
| `POST` | `/api/orders/:id/cancel` | Cancelar un pedido pendiente (user+) |
| `POST` | `/api/admin/products` | Crear (admin+) |
| `PUT` | `/api/admin/products/:id` | Reemplazar (admin+) |
| `PATCH` | `/api/admin/products/:id` | Actualizar campos sueltos (admin+) |
| `DELETE` | `/api/admin/products/:id` | Borrar (admin+) |
| `GET` | `/api/admin/users` | Listar cuentas (admin+) |
| `PATCH` | `/api/admin/users/:id/role` | Cambiar rol (solo superadmin) |
| `POST` | `/api/auth/register` | Crear cuenta e iniciar sesión |
| `POST` | `/api/auth/login` | Iniciar sesión |
| `POST` | `/api/auth/logout` | Cerrar la sesión actual |
| `POST` | `/api/auth/logout-all` | Revocar todas las sesiones |
| `GET` | `/api/auth/me` | Usuario de la sesión actual |
| `POST` | `/api/auth/verify-email` | Confirmar el email con el token |
| `POST` | `/api/auth/resend-verification` | Reenviar el enlace (user+) |
| `GET` | `/api/auth/oauth/providers` | Proveedores OAuth habilitados |
| `GET` | `/api/auth/oauth/:provider` | Inicia el consentimiento OAuth |
| `GET` | `/api/auth/oauth/:provider/callback` | Callback del proveedor |

Los precios se guardan como enteros en centavos (`priceCents`). Los errores
siguen un formato JSON único (`invalid_body`, `invalid_id`, `not_found`, ...).

El contrato completo está en [`docs/openapi.yaml`](docs/openapi.yaml) (OpenAPI
3.0.3): esquemas, códigos de error y cookies. Para validarlo:

```bash
npm run lint:openapi
```

## Seguridad y cabeceras

- La API usa Helmet con una CSP cerrada (`default-src 'none'`), `nosniff`,
  `Referrer-Policy: no-referrer` y sin `X-Powered-By`.
- El frontend aplica su CSP desde `vercel.json`, con una allowlist explícita
  para Google Fonts, Font Awesome, Lordicon y el stream de la radio. Si añades
  un recurso externo, actualiza esa lista.
- No hay scripts inline: el arranque del tema vive en `public/theme-init.js`,
  así `script-src` no necesita `'unsafe-inline'`.
- Las cookies de sesión son `httpOnly` y `SameSite=Lax`; las peticiones que
  cambian estado se validan por `Origin`. Los límites de peticiones y el bloqueo
  por intentos fallidos viven en la API.

## Portada en secciones

- `/` organiza el catálogo como una tienda: un hero con el producto más reciente,
  una barra de anclas (Destacado, Catálogo, Sorpresa, Envíos) y una rejilla con
  el buscador y la paginación. En escritorio, una columna lateral muestra un
  producto sorpresa y las ventajas de compra; en móvil pasa debajo.
- La portada no inventa categorías ni valoraciones: usa los datos reales del
  catálogo (nombre, precio e imagen) y oculta el stock, igual que antes.
- Al buscar, el hero y su ancla se ocultan para que los resultados queden
  arriba; se muestra el número de coincidencias.

## Carrito

- Un carrito por cuenta en MongoDB (`Cart`), con `userId` único. Los endpoints
  exigen sesión (`user` o superior).
- La API guarda solo `productId` y `quantity`; nombre, imagen, precio, stock y
  totales se calculan al leer, así nunca se confía en precios del cliente.
- Añadir un producto ya presente fusiona la línea. Se valida el stock y el
  máximo de 99 unidades por producto (`409 insufficient_stock` /
  `quantity_limit`).
- Si un producto se borra, su línea se limpia al leer el carrito. Si baja el
  stock, la línea queda con `inStock: false` para que el frontend avise.
- `PATCH` con `quantity: 0` equivale a eliminar la línea. Todas las respuestas
  devuelven el carrito completo con `totalItems` y `totalPriceCents`.
- El checkout vuelve a validar stock y precios antes de cobrar.

En el frontend:

- `/carrito` exige sesión y el header muestra el número de unidades. Al entrar o
  salir de la cuenta, `CartSessionSync` carga o limpia el carrito.
- Zustand guarda solo la copia para la UI. Cada mutación de la API devuelve el
  carrito completo y se reemplaza tal cual; nunca se suman precios en el cliente.
- Las tarjetas del catálogo tienen un botón de añadir. Un invitado va a `/login`
  y vuelve al catálogo después de entrar.
- Los códigos de error de la API se traducen en `features/cart/lib/cartErrors.ts`
  (`insufficient_stock`, `quantity_limit`, `not_in_cart`, ...). SweetAlert avisa
  de los conflictos y confirma el vaciado del carrito.
- Si una línea supera el stock actual se muestra un aviso y el botón `+` se
  desactiva; el usuario puede bajar la cantidad o quitar la línea.

## Pedidos y pagos (Stripe en modo test)

- `POST /api/orders` revalida el carrito en el servidor, congela nombre, imagen y
  precio de cada producto en el pedido y crea una sesión de Stripe Checkout. Si
  el stock ya no alcanza responde `409 insufficient_stock`.
- El pago usa Stripe Checkout alojado **solo con clave de prueba**. Al volver a
  `/pedido/:id?session_id=...`, la API verifica la sesión antes de marcar el
  pedido como pagado, descontar stock y vaciar el carrito. La operación es
  idempotente.
- Un pedido pagado conserva el precio del momento de la compra aunque el
  producto cambie después. Un pedido pendiente puede cancelarse; uno pagado no.
- En el frontend, `/pedidos` muestra el historial y `/pedido/:id` el detalle y el
  resultado del pago. Ambas rutas exigen sesión y enlazan desde “Mi cuenta”.
- Sin `STRIPE_SECRET_KEY`, el checkout responde `503
  payments_not_configured`; el catálogo, el carrito y el historial siguen
  funcionando. No se piden datos bancarios reales.

## Auth

- Contraseñas con argon2id (`@node-rs/argon2`).
- Sesión opaca en cookie `alurageek_session`: `httpOnly`, `SameSite=Lax`,
  `Secure` en producción y 7 días de duración.
- En MongoDB solo se guarda el SHA-256 del token, nunca el token real.
- Login con error genérico `invalid_credentials`.
- El registro responde siempre `202 { status: 'accepted' }`, exista o no el
  email; el frontend confirma la sesión con `GET /api/auth/me`.
- CSRF por validación de `Origin`/`Referer` contra `CORS_ORIGIN`.
- Rate limit en `/api`, registro y login; bloqueo progresivo por cuenta
  (email): 5 fallos → 1 min, 10 → 5 min, 15 → 30 min.
- `POST /api/auth/logout-all` revoca todas las sesiones; login y registro
  renuevan la sesión de la cookie.
- El frontend ya usa estos endpoints: ver `features/auth`. El registro se
  confirma con `me` y las rutas privadas redirigen a `/login`.

### Verificación de email

- El registro crea la cuenta con `emailVerified: false` y envía un enlace a
  `/verificar-email?token=...` cuando hay proveedor de correo configurado.
- En MongoDB solo se guarda el SHA-256 del token; caduca a las 24 h y es de un
  solo uso. Un token nuevo invalida el anterior.
- `POST /api/auth/verify-email` confirma el email; un enlace inválido o
  caducado responde `400 invalid_token`.
- `POST /api/auth/resend-verification` exige sesión, espera 60 s entre envíos y
  responde `409 already_verified` si ya estaba confirmado.
- Las cuentas OAuth nacen verificadas porque el proveedor ya confirmó el email.
- El envío usa [Resend](https://resend.com) (plan gratuito) por HTTP. Si
  `RESEND_API_KEY` no está configurada, el registro sigue funcionando y en
  desarrollo el enlace se escribe en la consola de la API.

## Roles y panel de administración

Los roles son acumulativos: `user` (cliente) < `admin` < `superadmin`.

- El registro y OAuth crean siempre `user`; el rol nunca se acepta del cliente.
- `GET /api/admin/*` y las escrituras del catálogo exigen `admin`.
- `PATCH /api/admin/users/:id/role` exige `superadmin` y no permite dejar la
  tienda sin ningún superusuario.
- El rol se lee de la base en cada petición, así que un cambio se aplica al
  instante sin cerrar sesiones.
- En el frontend, `/admin` (productos) exige `admin` o `superadmin`; 
  `/admin/usuarios` exige `superadmin`. La portada `/` es un catálogo de solo
  lectura.

No hay endpoint público de bootstrap. Para crear el primer superadmin, registra
una cuenta normal y ejecuta:

```powershell
npm run role:set -- --email tu@email.com --role superadmin
```

Contra producción, apunta `MONGODB_URI` a Atlas antes de ejecutarlo (o edita el
campo `role` de esa cuenta en Atlas).

## Idiomas (es/en)

- La interfaz está en español e inglés; los datos de producto no se traducen.
- El selector de idioma vive en **Ajustes / Settings** (`/preferencias`) como
  grupo de radios. Cambia el idioma al instante y guarda la preferencia en
  `localStorage` (`alurageek_lang`).
- Idioma inicial: la preferencia guardada, después el navegador si está en
  inglés, y español como fallback.
- Las traducciones viven en `src/shared/i18n/translations/`. El diccionario
  español define las claves y el inglés está tipado para que no falte ninguna.
- Precios y fechas usan `Intl` con el locale activo. Los códigos de error de la
  API se traducen en el frontend.
- El header incluye un reproductor de radio (K-DST, GTA San Andreas) con el
  stream público de Zeno.FM. No arranca solo, recuerda el volumen y sigue
  sonando al cambiar de página.

## Tema y preferencias

- `/preferencias` (enlace **Ajustes** del header) permite elegir tema
  **Sistema**, **Claro** u **Oscuro** y mostrar **6, 12 o 24** productos por
  página. Se guarda automáticamente en `localStorage` (`alurageek_prefs`).
- El tema se aplica con `data-theme` en `<html>`; un script en `index.html` lo
  fija antes del primer pintado para evitar el destello oscuro.
- Las preferencias viven en `src/shared/preferences/` con el mismo patrón de
  contexto que i18n. Cambiar cuántos productos se muestran vuelve a la página 1.
- El tema claro está en `src/styles/preferences.css`, que sobrescribe los colores
  del tema oscuro original.

## OAuth (Google y Yahoo)

Flujo completo (bloques 10 y 11): los botones de `/login` y `/register` solo
aparecen para los proveedores configurados.

1. El frontend navega a `/api/auth/oauth/{provider}?redirect=/cuenta`.
2. La API crea un `state` de un solo uso, guarda solo su SHA-256 (caduca en
   10 minutos) y lo liga a una cookie `httpOnly` `alurageek_oauth`.
3. Google y Yahoo usan PKCE (`S256`). Yahoo exige además un `nonce` en la
   petición de autorización.
4. El callback valida `state` y cookie, canjea el código y exige un email
   verificado (`email_verified` en ambos proveedores). Sin email se responde
   `email_missing`.
5. Crea la cuenta o inicia sesión si el id del proveedor ya existe. Una cuenta
   creada con OAuth puede vincular el otro proveedor si el email coincide.
6. Rota la sesión (anti-fijación) y redirige solo a rutas internas.

Una cuenta local con contraseña solo se vincula cuando su email ya está
verificado; entonces el proveedor demuestra ser el dueño. Mientras siga sin
verificar se responde `account_exists` para evitar el secuestro previo de la
cuenta.

Los errores vuelven a `/login?oauth=error&reason=...` con códigos cortos:
`invalid_state`, `access_denied`, `missing_code`, `exchange_failed`,
`profile_failed`, `email_unverified`, `email_missing`, `account_exists` y
`account_conflict`.

## Estructura

```
alurageek-react/
├─ src/       frontend React (feature-based)
│  ├─ features/products/
│  │  ├─ api/         cliente HTTP y servicio de productos
│  │  ├─ components/  formulario, lista, tarjetas, modal
│  │  ├─ hooks/       lectura (TanStack Query) y acciones
│  │  └─ lib/         validaciones, formato y alertas
│  ├─ features/auth/  API, hooks de sesión, rutas y páginas de cuenta
│  ├─ features/admin/ panel de productos y gestión de usuarios
│  ├─ features/cart/  API, store de Zustand, página y sincronización de sesión
│  ├─ pages/          HomePage, PreferencesPage y NotFoundPage
│  └─ shared/         UI, layout, i18n, preferencias, cliente HTTP y hooks
├─ server/    API Express + Mongoose
│  ├─ src/models/     modelos Product, Cart, User, Session, LoginAttempt y OAuthState
│  ├─ src/routes/     health, products, cart, adminProducts, adminUsers, auth y oauth
│  ├─ src/middleware/ CSRF por origen, rate limit y requireRole
│  ├─ src/services/   hashing, sesiones, intentos, OAuth y cuentas OAuth
│  ├─ src/scripts/    seed desde db.json y asignación de roles
│  └─ tests/          Vitest + Supertest + MongoDB en memoria
├─ shared/    tipos y esquemas Zod compartidos (products, auth y admin)
├─ scripts/   smoke test del despliegue
├─ docs/      PROGRESS.md, DECISIONS.md, openapi.yaml y reglas de Redocly
├─ public/    imágenes, fondo del tema claro y theme-init.js
├─ render.yaml  blueprint de la API en Render
└─ vercel.json  build, proxy /api y cabeceras CSP en Vercel
```

## Tests

- Frontend: Vitest + Testing Library (219 tests en 35 archivos, con español por
  defecto y casos específicos de cambio de idioma, tema, paginación, carrito,
  pedidos y verificación de email).
- API: Vitest + Supertest + `mongodb-memory-server` (164 tests en 15 archivos,
  no necesita Mongo real).
- E2E: Playwright + Chromium (8 escenarios en `e2e/`) contra una API falsa
  determinista (`e2e/mock-api.mjs`). Cubren portada y buscador, preferencias,
  guardas de rol, alta y cantidades del carrito, checkout y vaciado tras pagar.
  No necesitan Mongo, Stripe ni red.
- OpenAPI: Redocly valida `docs/openapi.yaml` en local y en CI.
- CI: lint, tipos, OpenAPI, tests y build de ambos paquetes, más los E2E en
  GitHub Actions.

Para ejecutar los E2E en local, los puertos `4000` y `5173` deben estar libres
(Playwright levanta su propia API y su propio Vite):

```bash
npx playwright install chromium
npm run test:e2e
```

## Despliegue (gratis)

```
Vercel (React)  ──/api/*──►  Render (Express)  ──►  MongoDB Atlas M0
```

Vercel hace de proxy para que el navegador vea un único origen. Así las cookies
de sesión (bloques 7+) funcionarán con `SameSite=Lax` y sin CORS en el navegador.

### 1. MongoDB Atlas M0

- Crea un clúster M0 y una base de datos llamada `alurageek`.
- Crea un usuario de base de datos con permiso `readWrite` **solo** sobre
  `alurageek`; no uses un usuario administrador.
- En *Network Access*, permite `0.0.0.0/0`: Render free no ofrece IPs de salida
  fijas. Compensa con una contraseña larga y única.
- Copia la cadena `mongodb+srv://.../alurageek?retryWrites=true&w=majority`.

### 2. API en Render

- En Render: **New → Blueprint**, conecta este repositorio y aplica
  `render.yaml`.
- El blueprint crea el servicio `alurageek-api-alejandro` con plan free,
  `rootDir: server`, build `npm ci --include=dev && npm run build` y healthcheck
  `/health`.
- Si el nombre ya está ocupado, cámbialo en `render.yaml` **y** en el
  `destination` de `vercel.json`.
- Configura las variables que Render pedirá:
  - `MONGODB_URI`: la cadena de Atlas.
  - `CORS_ORIGIN`: la URL de Vercel, por ejemplo
    `https://alurageek.vercel.app`. Puedes añadir varias separadas por comas.
  - `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `YAHOO_CLIENT_ID` y
    `YAHOO_CLIENT_SECRET`: opcionales; ver el apartado de OAuth.
  - `STRIPE_SECRET_KEY`: opcional; solo una clave de prueba (`sk_test_...`).
    Sin ella, el checkout responde `503` y el resto de la app sigue igual.
  - `RESEND_API_KEY` y, si usas un dominio propio, `EMAIL_FROM`: opcionales;
    sin ellos no se envían correos de verificación. Ver el apartado de
    verificación de email.
- Al terminar, abre `https://alurageek-api-alejandro.onrender.com/health`:
  debe responder `"db": "connected"`.
- El servicio free se duerme por inactividad; la primera petición puede tardar
  entre 30 y 60 segundos.

### 3. Frontend en Vercel

- Importa el repositorio en Vercel. `vercel.json` fija el framework Vite, el
  build y la salida `dist`.
- No hace falta configurar `VITE_API_URL`: la app usa `/api` por defecto.
- `vercel.json` reescribe `/api/:path*` hacia
  `https://alurageek-api-alejandro.onrender.com/api/:path*` y el resto de rutas
  a `/index.html`, para que `/login` o `/cuenta` funcionen al recargar.
- Tras el primer deploy, copia la URL final y actualiza `CORS_ORIGIN` en Render.

### 4. OAuth (opcional)

> **Importante:** el `redirect_uri` siempre es el dominio del **frontend**
> (Vercel), nunca el de Render. El callback pasa por el proxy `/api/*` de
> Vercel para que la cookie OAuth siga siendo de primer origen. Si registras el
> dominio de Render en Google/Yahoo, el consentimiento fallará con
> `redirect_uri_mismatch` o `invalid redirect uri`.

- Google Cloud Console → *OAuth consent screen* (tipo External; añade tu email
  como test user) → *Credentials* → *OAuth client ID* (Web). Añade estas
  redirect URIs **exactas** (sin barra final):
  - `http://localhost:5173/api/auth/oauth/google/callback`
  - `http://localhost:4173/api/auth/oauth/google/callback`
  - `https://TU-APP.vercel.app/api/auth/oauth/google/callback`

  En *Authorized JavaScript origins* añade `https://TU-APP.vercel.app` y
  `http://localhost:5173`. Los cambios de Google pueden tardar unos minutos.
- Yahoo → [Yahoo Developer Network](https://developer.yahoo.com/apps/create/) →
  *Create App* (tipo **Web Application**). El campo *Callback Domain* debe ser
  solo el dominio del frontend, sin protocolo ni ruta:
  - producción: `TU-APP.vercel.app`
  - local (otra app): `localhost`

  Yahoo enviará el callback a
  `https://TU-APP.vercel.app/api/auth/oauth/yahoo/callback`. Exige `nonce`,
  soporta PKCE S256 y devuelve `email_verified`. Si solo admite un callback
  domain por app, crea una app para local y otra para producción. Si rechaza
  `localhost`, deja `YAHOO_*` vacío en local y usa Yahoo solo en producción.
- En local pega los pares en `server/.env`. En Render, añade las cuatro
  variables (`*_CLIENT_ID` y `*_CLIENT_SECRET`). Si un par falta, ese proveedor
  se desactiva: `/api/auth/oauth/providers` no lo lista y su ruta responde
  `503 oauth_not_configured`.
- El callback pasa por el proxy de Vercel para que la cookie siga siendo de
  primer origen.

### 5. Stripe (pago de prueba)

- En [Stripe Dashboard](https://dashboard.stripe.com/test/apikeys) copia la
  **Secret key de test** (`sk_test_...`). No uses claves `sk_live_`.
- En local, añádela a `server/.env`; en Render, como variable
  `STRIPE_SECRET_KEY`.
- Tarjeta de prueba: `4242 4242 4242 4242`, cualquier fecha futura y cualquier
  CVC. No se cobra dinero real.
- Las URLs de retorno se construyen con el primer valor de `CORS_ORIGIN`, así que
  deben coincidir con el dominio del frontend (local o Vercel).

### 6. Verificación de email (Resend)

- Crea una cuenta gratuita en [Resend](https://resend.com) y genera una API key.
- En local, añádela a `server/.env`; en Render, como `RESEND_API_KEY`.
- Sin dominio propio puedes enviar desde `onboarding@resend.dev`, pero Resend
  solo entrega al email de la cuenta. Para enviar a cualquier destinatario
  verifica un dominio y ajusta `EMAIL_FROM`.
- Si prefieres no configurarlo, la app funciona igual: las cuentas quedan sin
  verificar y el botón de reenvío explica que el envío no está disponible.
- En desarrollo, sin clave, el enlace de verificación aparece en la consola de
  la API.

### 7. Datos iniciales

El seed ya se ejecutó contra Atlas en el bloque 2. Para recargar los 21
productos desde `server/db.json`:

```powershell
npm run seed:api
```

El seed borra la colección antes de insertar. En producción exige `--force` de
forma explícita.

### 8. Verificar el despliegue

```powershell
npm run smoke:prod -- https://tu-app.vercel.app
```

Comprueba a la vez el frontend, el proxy `/api`, el healthcheck, la lectura de
productos, los proveedores OAuth y que `/login` sirve el HTML de la SPA. Si la
API estaba dormida, espera unos segundos y repite.

> Las escrituras del catálogo y el panel de administración ya exigen sesión con
> rol `admin` o superior. Aun así, no uses datos reales hasta completar los
> bloques de carrito, órdenes y endurecimiento (13–18).
