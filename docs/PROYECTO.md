# AluraGeek React — Documentación del proyecto

> Última actualización: 2026-12-16.
> Documentos relacionados: [`README.md`](../README.md) (puesta en marcha y despliegue),
> [`PROGRESS.md`](PROGRESS.md) (detalle por bloques), [`DECISIONS.md`](DECISIONS.md)
> (decisiones de diseño) y [`openapi.yaml`](openapi.yaml) (contrato de la API).

## 1. Qué es

**AluraGeek React** es una tienda en línea de productos geek construida como una
aplicación **MERN** completa: React + Vite + TypeScript en el frontend y una API
propia con Node, Express 5, Mongoose y MongoDB en el backend.

Nació como migración del reto original de AluraGeek (un catálogo estático con
`json-server`/mockAPI) a una aplicación real con autenticación, roles, carrito
persistente, pedidos, pagos de prueba, OAuth, verificación de email, i18n,
temas, panel de administración, pruebas automatizadas y despliegue gratuito.

- **Frontend en producción:** <https://alurageek-react.vercel.app>
- **API en producción:** <https://alurageek-api-alejandro.onrender.com>
- **Repositorio:** <https://github.com/alejandroLearning/alurageek-react>

### Principios del proyecto

- **Coste 0:** MongoDB Atlas M0, Render free, Vercel free, GitHub Actions,
  Stripe únicamente en modo test y Resend en plan gratuito.
- **Seguridad desde el diseño:** contraseñas con argon2id, sesiones opacas en
  cookie `httpOnly`, CSRF por origen, rate limit, bloqueo progresivo por cuenta,
  validación Zod compartida, CSP cerrada y secretos solo en variables de entorno.
- **Servidor como fuente de verdad:** precios, stock, totales del carrito y
  pedidos se calculan siempre en la API; el cliente no puede falsificar importes.
- **Tipado estricto:** TypeScript en frontend, API y contratos compartidos.
- **Interfaz cuidada:** responsive, accesible, con temas claro/oscuro/sistema,
  español/inglés y un acabado visual neón coherente en todas las pantallas.

## 2. Funcionalidades

### 2.1 Portada y catálogo público

- Portada organizada como tienda: **hero** con el producto más reciente, barra
  de anclas (Destacado, Catálogo, Sorpresa, Envíos), catálogo con buscador y
  paginación, y columna lateral con producto sorpresa y ventajas de compra.
- En móvil la columna lateral pasa debajo del catálogo. La paginación se mantiene
  en una sola fila.
- Búsqueda literal por nombre/descripción con debounce, insensible a mayúsculas
  y con escapado de caracteres especiales de expresión regular.
- Tarjetas responsivas con nombre truncado, precio formateado con `Intl`,
  botón de añadir al carrito, botones de cantidad `+`/`-` en administración y
  lightbox al pulsar la imagen.
- **Stock oculto en la portada:** la vista pública no muestra ningún dato de
  stock ni el título interno «MIS PRODUCTOS», incluso para administradores.

### 2.2 Autenticación y sesiones

- Registro e inicio de sesión con email y contraseña.
- Contraseñas cifradas con **argon2id** (`@node-rs/argon2`).
- Sesión opaca de 7 días en cookie `alurageek_session` (`httpOnly`,
  `SameSite=Lax`, `Secure` en producción). En MongoDB solo se guarda el SHA-256
  del token.
- `POST /api/auth/login` devuelve siempre `invalid_credentials` ante email o
  contraseña incorrectos y verifica un hash dummy para igualar tiempos.
- Registro sin enumeración de cuentas: responde siempre
  `202 { status: "accepted" }` exista o no el email, y el frontend confirma la
  sesión con `GET /api/auth/me`.
- Logout, logout global (`logout-all`) y revocación de la sesión previa al
  iniciar sesión (anti-fijación).
- Bloqueo progresivo por cuenta (email): 5 fallos → 1 min, 10 → 5 min,
  15 → 30 min. Los intentos caducan a las 24 h; un login correcto los borra.
- Endurecimiento del frontend: `/login` y `/register` son solo para invitados;
  rutas privadas redirigen a `/login` guardando el origen.
- Página «Mi cuenta» con datos de la sesión, estado de verificación de email,
  enlace a pedidos y acción de reenvío de verificación.

### 2.3 Verificación de email

- El registro crea la cuenta con `emailVerified: false` y envía un enlace a
  `/verificar-email?token=...` si hay proveedor de correo configurado.
- El token es aleatorio de 32 bytes; en MongoDB solo se guarda su SHA-256,
  caduca en 24 h y es de un solo uso. Un token nuevo invalida el anterior.
- `POST /api/auth/verify-email` confirma el email y devuelve el usuario
  actualizado; un enlace inválido o caducado responde `400 invalid_token`.
- `POST /api/auth/resend-verification` exige sesión, respeta 60 s entre envíos y
  responde `409 already_verified` si la cuenta ya estaba verificada.
- Las cuentas creadas con OAuth nacen verificadas porque el proveedor ya confirmó
  el email.
- El envío usa la API HTTP de **Resend** (sin SDK). Sin `RESEND_API_KEY` el
  registro sigue funcionando; en desarrollo el enlace se escribe en la consola
  de la API y el reenvío responde `503 email_not_configured`.

### 2.4 OAuth (Google y Yahoo)

- Proveedores soportados: **Google** y **Yahoo**. Los botones de `/login` y
  `/register` solo aparecen si el proveedor está configurado
  (`GET /api/auth/oauth/providers`).
- Flujo:
  1. El frontend navega a `/api/auth/oauth/{provider}?redirect=...`.
  2. La API genera un `state` de un solo uso (32 bytes), guarda solo su SHA-256
     en `OAuthState` con TTL de 10 minutos y lo liga a una cookie `httpOnly`
     `alurageek_oauth`.
  3. PKCE `S256` en ambos proveedores; Yahoo exige además un `nonce`.
  4. El callback valida `state` y cookie, canjea el código por un token y lee el
     perfil OIDC (`sub`, `email`, `email_verified`). Se exige email verificado.
  5. Si el `googleId`/`yahooId` ya existe inicia sesión; si el email verificado
     coincide con una cuenta OAuth existente vincula el proveedor; si no, crea
     una cuenta con rol `user`. Nunca se confía en un rol enviado por el cliente.
  6. Rota la sesión (anti-fijación) y redirige solo a rutas internas.
- Una cuenta local con contraseña solo se vincula automáticamente cuando su email
  ya está verificado; si no, responde `account_exists` para evitar el secuestro
  previo de cuentas no verificadas.
- Errores del callback redirigidos a `/login?oauth=error&reason=...` con códigos
  cortos traducidos en el frontend.
- El callback siempre usa el dominio del **frontend** (Vercel) y pasa por su
  proxy `/api/*` para que la cookie siga siendo de primer origen.

### 2.5 Roles y panel de administración

- Roles acumulativos: `user` (cliente) < `admin` < `superadmin`.
- El registro y OAuth crean siempre `user`; el rol se lee de MongoDB en cada
  petición, por lo que un cambio se aplica al instante sin cerrar sesiones.
- API:
  - `GET /api/products` y `GET /api/products/:id`: públicos de solo lectura.
  - Escrituras del catálogo (`/api/admin/products`): `admin` o superior.
  - `GET /api/admin/users`: `admin` o superior.
  - `PATCH /api/admin/users/:id/role`: solo `superadmin`.
- Protección del último superadmin: la API impide degradar al último
  (`409 last_superadmin`); un superadmin puede degradarse a sí mismo solo si
  queda otro. La fila propia queda deshabilitada en la UI.
- El primer superadmin se asigna con el script
  `npm run role:set -- --email ... --role superadmin`; no existe endpoint de
  bootstrap.
- Frontend:
  - `/admin` (productos) exige `admin` o `superadmin`; muestra una tabla con
    miniatura, nombre, precio, stock y acciones. El alta se revela tras pulsar
    «Agregar producto» y pide la cantidad inicial de unidades.
  - `+`/`-` ajustan stock por producto; con ≤3 unidades el stock se resalta en
    rojo. «En stock» muestra la suma real de unidades del catálogo y se recalcula
    al crear o ajustar stock.
  - La API rechaza nombres o imágenes duplicados con
    `409 product_name_exists` / `409 product_image_exists`.
  - `/admin/usuarios` exige `superadmin` y permite cambiar roles.
  - `admin` y `superadmin` aterrizan en `/admin` tras iniciar sesión; un `user`
    que intenta entrar en `/admin` ve la pantalla «Acceso restringido».
  - En el header la cuenta se agrupa en un menú desplegable con Mi cuenta,
    Ajustes, Administración/Usuarios según rol y Salir.

### 2.6 Carrito

- Un carrito persistente por usuario en MongoDB (`Cart`), con `userId` único.
- Endpoints privados (`/api/cart`, rol `user` o superior):
  - `GET /api/cart`, `POST /api/cart/items`,
    `PATCH /api/cart/items/:productId`, `DELETE /api/cart/items/:productId` y
    `DELETE /api/cart`.
- Las líneas guardan solo `productId` y `quantity`; nombre, imagen, precio,
  stock, subtotales y totales se hidratan en cada lectura con el producto actual.
- Añadir un producto ya presente fusiona la línea; máximo 99 unidades por
  producto. Se valida stock con `409 insufficient_stock` y cantidad con
  `409 quantity_limit`.
- Si un producto se borra, su línea se limpia al leer; si el stock baja, la
  línea se conserva con `inStock: false` para que la UI avise y bloquee `+`.
- En el frontend:
  - `/carrito` exige sesión; el header muestra el contador de unidades.
  - Zustand guarda solo la copia de UI; cada mutación reemplaza el carrito
    completo con la respuesta de la API. Nunca se calculan totales en el cliente.
  - `CartSessionSync` carga el carrito al iniciar sesión y lo limpia al salir.
  - `cartStore.refresh()` sincroniza el carrito tras un pago usando un contador
    de secuencia que descarta respuestas antiguas; las mutaciones invalidan
    cargas en vuelo. `OrderPage` lo invoca cuando el pedido queda `paid`, por lo
    que el carrito desaparece automáticamente sin recargar.
  - SweetAlert2 se usa para confirmar el vaciado y avisar conflictos; los
    códigos de error se traducen en `cartErrors.ts`.
  - El carrito tiene diseño tipo consola: líneas numeradas, barra de cantidad,
    resumen tipo recibo, insignia «Modo prueba» y código de barras decorativo.

### 2.7 Pedidos y pagos (Stripe en modo test)

- `POST /api/orders` revalida carrito, stock y precios en el servidor, crea un
  pedido en estado `pending` con snapshot de nombre, imagen, precio y cantidad,
  y crea una sesión de **Stripe Checkout** alojada.
- Si Stripe falla, el pedido pendiente se borra para no dejar huérfanos.
- Al volver a `/pedido/:id?session_id=...`, la API verifica la sesión contra
  Stripe, comprueba que pertenece al pedido y que está pagada, marca el pedido
  como `paid`, descuenta stock y vacía el carrito. La confirmación es
  idempotente y usa decrementos atómicos que nunca dejan stock negativo.
- Un pedido pagado conserva el snapshot aunque el producto cambie o se borre.
- `POST /api/orders/:id/cancel` cancela solo pedidos pendientes; uno pagado
  responde `409 order_paid`.
- Historial `/pedidos` y detalle `/pedido/:id` exigen sesión y enlazan desde
  «Mi cuenta».
- Solo se aceptan claves `sk_test_...`. Sin `STRIPE_SECRET_KEY` el checkout
  responde `503 payments_not_configured` y el resto de la app sigue funcionando.
  No se solicitan datos bancarios reales; la UI avisa de que el pago es de prueba.

### 2.8 Preferencias, idioma y tema

- `/preferencias` (Ajustes) reúne:
  - **Tema:** `system`, `light` o `dark`, aplicado con `data-theme` y
    `color-scheme` en `<html>`. El tema `system` escucha cambios de
    `prefers-color-scheme`.
  - **Productos por página:** 6, 12 o 24. Al cambiarlo se vuelve a la página 1.
  - **Idioma:** español o inglés como grupo de radios; es el único selector de
    idioma de la app (no hay conmutador en el header).
- Preferencias e idioma se guardan en `localStorage` (`alurageek_prefs` y
  `alurageek_lang`), con saneado de valores corruptos.
- `public/theme-init.js` aplica el tema antes del primer pintado para evitar el
  destello oscuro; al ser un archivo externo permite una CSP sin scripts inline.
- i18n propia y tipada: el diccionario español define las claves y el inglés se
  tipa como `Record<TranslationKey, string>`, por lo que falta una traducción
  falla en TypeScript. Precios y fechas usan `Intl` con el locale activo.
- Temas claro y oscuro con fondos propios (`/img/light-theme_background.svg` y
  `/img/dark.svg`) y `background-attachment: fixed` para que el fondo no se
  reescale al cambiar idioma.
- El tema claro se implementa con tokens y sobrescrituras en
  `src/styles/preferences.css` y `polish.css`; el oscuro conserva la base.

### 2.9 Cabecera, radio y acabado visual

- **Logo animado:** «ALURA_GEEK» se escribe y borra en bucle con un cursor cian
  parpadeante, mediante pseudo-elementos y `aria-label` para que el lector de
  pantalla anuncie la marca completa. Con `prefers-reduced-motion` queda la marca
  completa y en 320 px baja a `0.8rem`.
- **Radio:** reproductor de **K-DST (GTA San Andreas)** en la cabecera con el
  stream público de Zeno.FM. Usa un `HTMLAudioElement` singleton fuera de React
  para seguir sonando al navegar; no tiene autoplay, recuerda el volumen
  (`alurageek_radio_volume`), muestra estado/error/reintento y enlaza la ficha de
  la emisora. La síntesis de voz y Piper fueron retiradas.
- **Diseño neón:** tokens en `src/styles/polish.css` (`--polish-neon-*`,
  `--polish-glow-*`), degradados violeta→rosa→cian, halos, superficies tipo
  consola y botones con fondos profundos para mantener contraste en claro y
  oscuro.
- **Modales y diálogos:** el modal de edición de producto es un panel tipo
  consola con vista previa, bloqueo de scroll, cierre con Escape/fondo y foco
  restaurado. SweetAlert2 está tematizado globalmente (no se usa
  `window.confirm`). El lightbox tiene marco neón, caption y pista de cierre.
- **Responsive:** revisado en escritorio y móvil, sin desbordes horizontales y
  con contraste AA en las rutas auditadas.

## 3. Arquitectura

```
Local:
  Navegador ──► Vite :5173 ──/api──► Express :4000 ──► MongoDB local
                                                      (mongodb-memory-server)

Producción:
  Navegador ──► Vercel (React) ──/api/*──► Render (Express) ──► MongoDB Atlas M0
                                               │
                                               ├─► Stripe Checkout (modo test)
                                               ├─► Resend (email, opcional)
                                               └─► Google / Yahoo OAuth
```

- El navegador siempre habla con `/api` en el mismo origen: en local lo proxya
  Vite y en producción lo proxya Vercel. Así las cookies funcionan con
  `SameSite=Lax` sin cookies de terceros.
- El frontend no conoce la URL absoluta de la API ni necesita configurar CORS.
- `render.yaml` define el servicio free de Render; `vercel.json` define build,
  rewrites, proxy `/api/*` y cabeceras CSP del frontend.

### 3.1 Estructura de carpetas

```
alurageek-react/
├─ src/                       Frontend React + Vite + TypeScript
│  ├─ features/
│  │  ├─ products/            catálogo, búsqueda, tarjetas, tabla, modal y home
│  │  ├─ auth/                API, hooks de sesión, rutas, páginas y OAuth UI
│  │  ├─ admin/               panel de productos y gestión de usuarios
│  │  ├─ cart/                API, store Zustand, página, sincronización y alertas
│  │  └─ orders/              API, historial, detalle y flujo de pago
│  ├─ pages/                  HomePage, PreferencesPage, NotFoundPage
│  ├─ shared/                 layout, i18n, preferencias, radio, hooks, UI y HTTP
│  ├─ styles/                 CSS propio (neón, temas, modales, carrito, etc.)
│  └─ test/                   setup Vitest, mocks y render con providers
├─ server/                    API Express + Mongoose + TypeScript
│  ├─ src/
│  │  ├─ config/              validación de entorno, OAuth y opciones de sesión
│  │  ├─ db/                  conexión y desconexión de Mongo
│  │  ├─ lib/                 utilidades (ObjectId, cookies)
│  │  ├─ middleware/          requireRole, Origin check, rate limits
│  │  ├─ models/              Product, User, Session, LoginAttempt, OAuthState, Cart, Order
│  │  ├─ routes/              health, products, auth, oauth, admin, cart, orders
│  │  ├─ services/            auth, oauth, cuentas OAuth, carrito, pedidos, pagos, mailer, índices
│  │  └─ scripts/             seed, setRole, devMongo, dropLegacyIndexes
│  ├─ tests/                  Vitest + Supertest + mongodb-memory-server
│  └─ db.json                 catálogo inicial para el seed
├─ shared/                    esquemas Zod, DTOs y constantes compartidas
├─ e2e/                       Playwright: specs, helpers y mock-api.mjs
├─ scripts/                   smoke test de producción
├─ docs/                      documentación, PROGRESS, DECISIONS, OpenAPI
├─ public/                    imágenes, fuentes/iconos estáticos y theme-init.js
└─ .github/workflows/ci.yml   CI de GitHub Actions
```

### 3.2 Frontend

- **React 19** con **React Router 7** (`BrowserRouter`) y **Vite 8**.
- **TanStack Query 5** para datos del servidor: catálogo (`['products', ...]`),
  sesión (`['auth', 'me']`), proveedores OAuth (`['auth', 'oauth-providers']`)
  y pedidos. El estado de sesión se invalida/actualiza al login y logout.
- **Zustand 5** solo para la copia de UI del carrito; la fuente de verdad es la
  API. El store incluye contador de secuencia para descartar respuestas viejas.
- **Contextos propios** para i18n y preferencias, sin dependencias externas.
- **Cliente HTTP** en `src/shared/lib/http.ts` con `credentials: 'same-origin'`,
  lectura JSON y `ApiError`.
- Validaciones de formularios con esquemas Zod compartidos; errores de API
  traducidos en `lib/errors.ts` de cada feature.
- Rutas principales (`src/App.tsx`):

  | Ruta | Acceso | Contenido |
  |---|---|---|
  | `/` | Público | Portada y catálogo |
  | `/preferencias` | Público | Tema, productos por página e idioma |
  | `/verificar-email` | Público | Confirmación de email con token |
  | `/login`, `/register` | Solo invitados | Acceso y registro (con OAuth) |
  | `/cuenta` | Sesión (`user`+) | Datos de cuenta y verificación |
  | `/carrito` | Sesión (`user`+) | Carrito y checkout |
  | `/pedidos` | Sesión (`user`+) | Historial de pedidos |
  | `/pedido/:id` | Sesión (`user`+) | Detalle, confirmación o cancelación |
  | `/admin` | `admin`+ | Tabla y CRUD de productos con stock |
  | `/admin/usuarios` | `superadmin` | Gestión de roles |
  | `*` | Público | Página 404 |

- Guardas: `GuestOnly` (redirige a `/cuenta` o `/admin` según rol),
  `RequireAuth` (guarda `state.from`) y `RequireRole` (sin sesión → login; rol
  insuficiente → pantalla 403 «Acceso restringido»).

### 3.3 Backend

- **Express 5** con TypeScript, ESM y build con `tsup`; desarrollo con `tsx`.
- `createApp()` permite inyectar `oauth`, `payments` y `mailer` para pruebas
  deterministas sin red.
- Middleware en orden: Helmet, CORS con allowlist, JSON limitado a 100 kb,
  cookie-parser, validación de Origin para métodos mutantes, rate limits por
  ruta, routers y manejador central de errores.
- Routers:
  - `/health` y `/api/health`: estado de la API y de Mongo.
  - `/api/products`: catálogo público de solo lectura.
  - `/api/auth`: registro, login, logout, logout-all, me, verificación de email.
  - `/api/auth/oauth`: proveedores, inicio y callback OAuth.
  - `/api/cart`: carrito privado (`requireRole('user')`).
  - `/api/orders`: pedidos y checkout (`requireRole('user')`).
  - `/api/admin/products` y `/api/admin/users`: administración (`requireRole('admin')`).
- Errores homogéneos en JSON: `invalid_body`, `invalid_query`, `invalid_id`,
  `invalid_json`, `not_found`, `unauthorized`, `forbidden`, `rate_limited`,
  `invalid_origin`, `invalid_credentials`, `too_many_attempts`, etc.
- En producción, la API exige `MONGODB_URI` y `CORS_ORIGIN`, rechaza Mongo
  localhost, valida pares OAuth y que `STRIPE_SECRET_KEY` empiece por `sk_test_`.
  Si Mongo falla al arrancar, el proceso termina con código 1.

### 3.4 Contratos compartidos (`shared/`)

- `products.ts`: esquemas de consulta/creación/edición y DTO de producto.
- `auth.ts`: email/contraseña, registro/login/verificación, roles, proveedores y
  DTO `AuthUserDto`.
- `cart.ts`: cantidad máxima (99), esquemas de mutación y DTO `CartDto`.
- `orders.ts`: estados, esquemas de confirmación y DTO de pedido.
- `admin.ts`: cambio de rol y respuestas de administración.
- Se importan como `@shared/*`; en el frontend solo se importan tipos para que
  Zod no entre en el bundle del navegador.

## 4. Modelo de datos

MongoDB con Mongoose. Todos los modelos usan `timestamps` y `versionKey: false`
salvo donde no aplica. Las colecciones principales son `products`, `users`,
`sessions`, `loginattempts`, `oauthstates`, `carts` y `orders`.

| Colección | Modelo | Campos y reglas clave |
|---|---|---|
| `products` | `Product` | `name` (2–120), `description` (≤2000, por defecto `''`), `priceCents` (entero en centavos), `imageUrl` (http/https), `stock` (entero ≥0), `createdAt`, `updatedAt`. Índice `{ createdAt: -1, _id: -1 }`. Nombres e imágenes únicos validados antes de escribir. |
| `users` | `User` | `email` único en minúsculas, `passwordHash` (`select: false`, opcional en cuentas OAuth), `googleId`/`yahooId` únicos sparse, `role` (`user`/`admin`/`superadmin`), `emailVerifiedAt` y campos del token de verificación (`select: false`). |
| `sessions` | `Session` | `tokenHash` único (SHA-256), `userId`, `expiresAt` con índice TTL. |
| `loginattempts` | `LoginAttempt` | Hash del email, contador de fallos, `lockedUntil` y TTL de 24 h. |
| `oauthstates` | `OAuthState` | Hash SHA-256 del `state`, proveedor, `codeVerifier`, `nonce`, `webOrigin`, `returnTo`, TTL de 10 min. Se consume con `findOneAndDelete`. |
| `carts` | `Cart` | `userId` único, `items: [{ productId, quantity }]` sin `_id` por línea, cantidad 1–99. |
| `orders` | `Order` | `userId`, `status` (`pending`/`paid`/`cancelled`), `items` con snapshot (`name`, `imageUrl`, `priceCents`, `quantity`, `lineTotalCents`), `totalItems`, `totalPriceCents`, `currency` (`usd`), `stripeSessionId`, `paidAt`. Índice `{ userId: 1, createdAt: -1, _id: -1 }`. |

### Reglas de integridad

- Todos los precios son enteros en centavos; nunca se persisten floats.
- El DTO expone `id` string y fechas ISO; nunca `_id` ni `__v`.
- `connectToDatabase()` llama a `Product.init()`, `User.init()`,
  `Session.init()`, `LoginAttempt.init()` y `OAuthState.init()` para garantizar
  índices únicos y TTL al arrancar.
- Los índices obsoletos `githubId_1` y `facebookId_1` fueron eliminados de Atlas
  con `npm run db:drop-legacy-indexes`; `yahooId_1` se crea automáticamente.

## 5. API

Base local: `http://localhost:4000/api` (en producción a través del proxy de
Vercel en `/api`). Contrato completo y códigos de error en
[`docs/openapi.yaml`](openapi.yaml) (OpenAPI 3.0.3, 30 operaciones).

| Método | Ruta | Acceso | Descripción |
|---|---|---|---|
| `GET` | `/health`, `/api/health` | Público | Estado de la API y conexión a Mongo |
| `GET` | `/api/products` | Público | Lista paginada (`page`, `limit`, `search`) con `stockTotal` |
| `GET` | `/api/products/:id` | Público | Producto por id |
| `POST` | `/api/auth/register` | Público | Crea cuenta (202 genérico) |
| `POST` | `/api/auth/login` | Público | Inicia sesión |
| `POST` | `/api/auth/logout` | Sesión | Cierra sesión actual |
| `POST` | `/api/auth/logout-all` | Sesión | Revoca todas las sesiones |
| `GET` | `/api/auth/me` | Sesión | Usuario actual |
| `POST` | `/api/auth/verify-email` | Público | Verifica el email con token |
| `POST` | `/api/auth/resend-verification` | Sesión | Reenvía enlace de verificación |
| `GET` | `/api/auth/oauth/providers` | Público | Proveedores OAuth configurados |
| `GET` | `/api/auth/oauth/:provider` | Público | Inicia consentimiento OAuth |
| `GET` | `/api/auth/oauth/:provider/callback` | Público | Callback OAuth (usa cookie de state) |
| `GET` | `/api/cart` | `user`+ | Carrito del usuario |
| `POST` | `/api/cart/items` | `user`+ | Añade o fusiona producto |
| `PATCH` | `/api/cart/items/:productId` | `user`+ | Cambia cantidad (`0` elimina) |
| `DELETE` | `/api/cart/items/:productId` | `user`+ | Quita una línea |
| `DELETE` | `/api/cart` | `user`+ | Vacía el carrito |
| `POST` | `/api/orders` | `user`+ | Crea pedido y sesión de Stripe Checkout |
| `GET` | `/api/orders` | `user`+ | Últimos pedidos del usuario |
| `GET` | `/api/orders/:id` | `user`+ | Detalle de pedido propio |
| `POST` | `/api/orders/:id/confirm` | `user`+ | Confirma pago, descuenta stock y vacía carrito |
| `POST` | `/api/orders/:id/cancel` | `user`+ | Cancela pedido pendiente |
| `POST` | `/api/admin/products` | `admin`+ | Crea producto (con stock inicial) |
| `PUT` | `/api/admin/products/:id` | `admin`+ | Reemplaza producto |
| `PATCH` | `/api/admin/products/:id` | `admin`+ | Actualiza campos sueltos (incluido stock) |
| `DELETE` | `/api/admin/products/:id` | `admin`+ | Borra producto |
| `GET` | `/api/admin/users` | `admin`+ | Lista cuentas |
| `PATCH` | `/api/admin/users/:id/role` | `superadmin` | Cambia rol (protege último superadmin) |

## 6. Seguridad

- **Contraseñas:** argon2id (`m=19456`, `t=2`, `p=1`); hash dummy en login para
  no filtrar existencia de cuentas por tiempo.
- **Sesiones:** token aleatorio de 32 bytes en cookie `httpOnly`,
  `SameSite=Lax`, `Secure` en producción, 7 días; solo SHA-256 en Mongo; índice
  TTL para caducidad; rotación al autenticar y `logout-all`.
- **CSRF:** validación de `Origin` (o `Referer` como respaldo) contra
  `CORS_ORIGIN` en `POST`/`PUT`/`PATCH`/`DELETE`; sin origen se permite porque
  clientes como curl/healthchecks no llevan cookies ambientales.
- **Rate limiting** con `express-rate-limit` (store en memoria, suficiente para
  una instancia free):
  - General `/api`: 1000 peticiones / 15 min.
  - Registro: 30 / hora.
  - Login: 20 fallos / 15 min (`skipSuccessfulRequests`).
  - OAuth: 60 / 15 min.
  - Verificación/reenvío de email: 60 / hora.
- **Bloqueo progresivo por cuenta:** por email (no por IP, porque el proxy de
  Vercel cambia la IP de salida), 5/10/15 fallos → 1/5/30 min, TTL 24 h.
- **Validación:** Zod en todos los endpoints; los campos desconocidos se
  descartan; búsqueda escapada; `ObjectId` validado; body limitado a 100 kb.
- **OAuth:** `state` de un solo uso ligado a cookie, hash en Mongo, TTL 10 min;
  PKCE S256; `nonce` en Yahoo; email verificado obligatorio; anti-fijación de
  sesión; `returnTo` solo interno; vinculación segura de cuentas.
- **Verificación de email:** token aleatorio de 32 bytes, hash SHA-256, un solo
  uso, 24 h, reenvío limitado a 60 s.
- **Cabeceras de la API:** Helmet con CSP `default-src 'none'`,
  `base-uri 'none'`, `frame-ancestors 'none'`, `form-action 'none'`; sin
  `X-Powered-By`; `Referrer-Policy: no-referrer`.
- **Cabeceras del frontend (`vercel.json`):** CSP con allowlist explícita para
  Google Fonts, Font Awesome, Lordicon y el stream de la radio (`media-src`
  Zeno.FM/surfernetwork); `script-src 'self'` sin `'unsafe-inline'` ni
  `'unsafe-eval'` (el tema se inicializa con `public/theme-init.js`);
  `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`,
  `Permissions-Policy` y `Cross-Origin-Opener-Policy`.
- **Pagos:** solo claves `sk_test_`; validación server-side de carrito, stock,
  precios y de la sesión de Stripe antes de confirmar; confirmación idempotente.
- **Secretos:** solo en variables de entorno (`server/.env` ignorado por git,
  variables de Render); nunca en el repositorio. Logs sin PII.

## 7. Tecnologías utilizadas

### 7.1 Base y herramientas de desarrollo

- **TypeScript 7.0** en modo estricto para frontend, API y contratos.
- **Node.js ≥22** (`Render` usa 22; CI usa Node 24) y **npm**.
- **Git + GitHub** para versionado, ramas, commits y CI.
- **oxlint 1.94** para lint y **`tsc --noEmit`** para tipos.
- **`concurrently` 10.1** para `npm start`; **tsx 4.23** para desarrollo
  (`watch`); **tsup 9** para el build de la API; **dotenv 18** para `.env`.

### 7.2 Frontend

- **React 19.3** + **React DOM 19.3**.
- **Vite 8.4** + `@vitejs/plugin-react` 6.
- **React Router DOM 7.18** (`BrowserRouter`).
- **TanStack Query 5.108** para datos del servidor y caché.
- **Zustand 5.1** para la copia de UI del carrito.
- **Zod 4.6** para validaciones y contratos compartidos.
- **SweetAlert2 11.26** para diálogos, confirmaciones y toasts tematizados.
- **CSS propio** en `src/styles/` (tokens neón, temas claro/oscuro, modales,
  carrito, home, admin, pedidos, radio, auth y 404), sin framework de UI.
- **Fuentes e iconos externos:** Google Fonts, Font Awesome y Lordicon (CDN
  permitidos por la CSP).

### 7.3 Backend y datos

- **Express 5.3** + **TypeScript** sobre Node.
- **Mongoose 9.13** con **MongoDB Atlas M0** en producción.
- **MongoDB local de desarrollo:** `mongodb-memory-server` 12 con datos
  persistentes en `server/.data/mongo`.
- **`@node-rs/argon2` 2.2** para contraseñas (argon2id).
- **Helmet 8.3**, **cors 2.8**, **cookie-parser 1.4** y
  **express-rate-limit 8.7** para cabeceras, CORS, cookies y límites.
- **Zod 4.6** para validar cuerpos, query y variables de entorno.

### 7.4 Servicios externos

- **Stripe SDK 23.3** (solo `sk_test_...` y Checkout alojado).
- **Resend** por API HTTP con `fetch` (sin SDK) para verificación de email.
- **Google OAuth** y **Yahoo OAuth** (OIDC, PKCE S256; Yahoo añade `nonce`).
- **Zeno.FM** para el stream público de la radio K-DST.
- **Vercel** (frontend + proxy `/api`) y **Render free** (API).

### 7.5 Pruebas y calidad

- **Vitest 5.1** como runner común.
- **Frontend:** Testing Library (`@testing-library/react` 16, `user-event` 14,
  `jest-dom` 8) + **jsdom 31**.
- **API:** **Supertest 7.3** + **mongodb-memory-server 12**.
- **E2E:** **Playwright 1.66** + Chromium y `e2e/mock-api.mjs`.
- **OpenAPI:** **Redocly CLI 2.90** sobre `docs/openapi.yaml`.
- **CI/CD:** **GitHub Actions** con 3 jobs (`check`, `api`, `e2e`).

## 8. Variables de entorno

### Frontend (`.env`, opcional)

| Variable | Valor por defecto | Uso |
|---|---|---|
| `VITE_API_URL` | `/api` | Base de la API; normalmente no hace falta cambiarla |

### API (`server/.env`)

| Variable | Obligatoria | Uso |
|---|---|---|
| `NODE_ENV` | No (`development`) | `development`, `test` o `production` |
| `PORT` | No (`4000`) | Puerto de escucha |
| `MONGODB_URI` | Sí en producción | URI `mongodb://` o `mongodb+srv://`; en prod no puede ser localhost |
| `CORS_ORIGIN` | Sí en producción | Orígenes permitidos separados por coma |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | No (par) | Activan OAuth Google |
| `YAHOO_CLIENT_ID` / `YAHOO_CLIENT_SECRET` | No (par) | Activan OAuth Yahoo |
| `STRIPE_SECRET_KEY` | No | Solo `sk_test_...`; sin ella el checkout da 503 |
| `RESEND_API_KEY` | No | Envío de verificación de email |
| `EMAIL_FROM` | No | Remitente de Resend (`onboarding@resend.dev` por defecto) |

Los pares OAuth incompletos hacen fallar la validación del entorno; si faltan
ambas variables el proveedor se desactiva y no se muestra en la UI.

## 9. Scripts

| Comando | Qué hace |
|---|---|
| `npm install` / `npm --prefix server install` | Instala dependencias de frontend y API |
| `npm start` | MongoDB local + Vite + API a la vez |
| `npm run dev` / `npm run dev:api` / `npm run dev:db` | Ejecuta solo web / API / Mongo local |
| `npm run seed:api` | Borra y recarga productos desde `server/db.json` (en prod exige `--force`) |
| `npm run role:set -- --email ... --role ...` | Asigna rol a una cuenta existente |
| `npm run db:drop-legacy-indexes` | Borra índices OAuth heredados (`--dry-run` simula) |
| `npm run build` / `npm run build:api` | Build de frontend / API |
| `npm run lint` | oxlint |
| `npm run typecheck` | Tipos del frontend |
| `npm test` | Tests del frontend |
| `npm run test:e2e` / `npm run test:e2e:ui` | E2E Playwright (headless / UI) |
| `npm run check` | Lint + tipos + tests del frontend |
| `npm run check:api` | Tipos + tests de la API |
| `npm run lint:openapi` | Valida `docs/openapi.yaml` con Redocly |
| `npm run smoke:prod -- https://tu-app.vercel.app` | Comprueba health, proxy, productos, OAuth y SPA en producción |

Para E2E local, los puertos `4000` y `5173` deben estar libres: Playwright
levanta su propia API falsa y su propio Vite.

## 10. Pruebas y CI

- **Frontend:** Vitest + Testing Library, **219 tests en 35 archivos**. Cubre
  componentes, hooks, páginas, auth, carrito, pedidos, i18n, preferencias,
  modal, lightbox, radio, cabecera y lógica de sincronización del carrito.
- **API:** Vitest + Supertest + `mongodb-memory-server`, **164 tests en 15
  archivos**. Cubre health, entorno, cabeceras, productos, auth, seguridad,
  OAuth, usuarios admin, carrito, pedidos, verificación de email e índices
  heredados. No requiere MongoDB real ni red.
- **E2E:** Playwright + Chromium, **8 escenarios** contra `e2e/mock-api.mjs` y
  Vite reales en `:4000` y `:5173`:
  1. Portada pública sin datos de administración.
  2. Buscador filtrando el catálogo.
  3. Preferencias de tema e idioma persistentes tras recargar.
  4. Sin sesión, `/admin` redirige al login.
  5. Administrador aterriza en `/admin` y ve el stock.
  6. Cliente compra pero en `/admin` ve «Acceso restringido».
  7. Comprar vacía el carrito sin recargar la página.
  8. Cancelar el pago conserva el carrito.
- **OpenAPI:** Redocly valida el contrato en local y en CI.
- **CI (`.github/workflows/ci.yml`):**
  - `check`: Node 24, `npm ci`, lint, typecheck, OpenAPI, tests y build del
    frontend.
  - `api`: Node 24, caché del binario de MongoDB de pruebas, `npm ci` en
    `server/` y raíz, `npm run check` y build.
  - `e2e`: Node 24, instala Chromium con `--with-deps`, ejecuta
    `npm run test:e2e` y sube el informe como artefacto si falla.

## 11. Despliegue

1. **MongoDB Atlas M0** con base `alurageek` y usuario `readWrite` solo sobre
   esa base. Network Access permite `0.0.0.0/0` porque Render free no ofrece IPs
   de salida fijas; se compensa con contraseña larga y única.
2. **Render** usa el blueprint `render.yaml`: servicio
   `alurageek-api-alejandro`, plan free, `rootDir: server`, build
   `npm ci --include=dev && npm run build`, start `npm start`, healthcheck
   `/health`. `--include=dev` fuerza la instalación de `tsup`/TypeScript aunque
   Render fije `NODE_ENV=production` durante el build.
3. **Vercel** sirve `dist`, reescribe `/api/:path*` hacia
   `https://alurageek-api-alejandro.onrender.com/api/:path*`, reescribe el resto
   a `/index.html` para las rutas del router y aplica las cabeceras CSP.
4. **OAuth:** el callback siempre es el dominio del frontend
   (`https://alurageek-react.vercel.app/api/auth/oauth/{provider}/callback`).
   Google usa redirect URIs de Vercel y locales; Yahoo configura el *callback
   domain* del frontend.
5. **Stripe:** `sk_test_...` como variable de Render. Las URLs de retorno se
   construyen con el primer valor de `CORS_ORIGIN`.
6. **Resend:** `RESEND_API_KEY` y `EMAIL_FROM` opcionales.
7. **Verificación:** `npm run smoke:prod -- https://alurageek-react.vercel.app`
   debe mostrar `db: connected`, productos, `oauth: google, yahoo`, proxy `/api`
   y SPA en `/login`.

Render free duerme el servicio por inactividad: la primera petición puede tardar
30–60 s. El smoke test espera hasta 90 s para tolerar el arranque en frío.

## 12. Estado actual y limitaciones conocidas

- **Bloques 0–18 completados** (incluidos 18a CSP/cabeceras, 18b OpenAPI/CI,
  18c verificación de email y 18d E2E con Playwright). No hay tareas de
  desarrollo pendientes.
- **Producción operativa:** frontend y API desplegados, Atlas conectado, 24
  productos, OAuth Google y Yahoo visibles y probados con cuentas reales.
- **Contraseña de Atlas rotada** y `MONGODB_URI` actualizada en Render; smoke de
  producción OK tras el cambio.
- **Índices heredados `githubId_1` y `facebookId_1` eliminados** de Atlas.
- **Riesgo residual aceptado — secreto de Yahoo:** YDN no ofrece regenerar el
  secreto desde la interfaz y la eliminación de la app no se completa. Se acepta
  el riesgo porque el callback está fijado a Render, `state` va ligado a cookie y
  se usa PKCE S256. Si se retoma: crear una app nueva de Yahoo y actualizar
  `YAHOO_CLIENT_ID`/`YAHOO_CLIENT_SECRET` en Render (posible ajuste de `yahooId`
  en Atlas si cambia el `sub`), o retirar `YAHOO_*` para ocultar Yahoo.
- **Yahoo en local:** no se prueba porque la app actual solo admite el callback
  de producción; requeriría una segunda app con callback local.
- **Stripe en modo test:** por requisito no se usan pagos reales ni claves
  `sk_live_`.
- **Resend:** sin dominio verificado solo entrega al email de la cuenta; sin
  clave el registro funciona sin enviar correos.
- **Render free:** arranque en frío de 30–60 s tras inactividad.

## 13. Diagrama de tecnologías y conexiones

Resumen visual de todas las piezas del proyecto y cómo se conectan, tanto en
desarrollo local como en producción, con servicios externos, pruebas y
despliegue.

### 13.1 Diagrama general

```mermaid
flowchart TB

  subgraph CLIENTE["Cliente"]
    UI["Navegador<br/>React 19 + TypeScript<br/>React Router · TanStack Query · Zustand<br/>Zod · SweetAlert2 · i18n propia · CSS neón"]
  end

  subgraph LOCAL["Desarrollo local"]
    VITE["Vite 8 :5173<br/>proxy /api"]
    API_DEV["Express 5 :4000<br/>tsx watch · dotenv"]
    MONGO_DEV[("mongodb-memory-server<br/>server/.data/mongo")]
    VITE -->|proxy /api| API_DEV
    API_DEV -->|Mongoose| MONGO_DEV
  end

  subgraph PROD["Producción (gratis)"]
    VERCEL["Vercel<br/>build Vite · rewrites SPA<br/>proxy /api/* · CSP"]
    RENDER["Render free · Node 22<br/>API Express 5<br/>Helmet · CORS · rate limit · Zod"]
    ATLAS[("MongoDB Atlas M0<br/>products · users · sessions<br/>carts · orders · oauthstates")]
  end

  subgraph EXT["Servicios externos"]
    GOOGLE["Google OAuth<br/>OIDC + PKCE"]
    YAHOO["Yahoo OAuth<br/>OIDC + PKCE + nonce"]
    STRIPE["Stripe Checkout<br/>solo modo test sk_test_"]
    RESEND["Resend API HTTP<br/>verificación de email"]
    ZENO["Zeno.FM<br/>stream radio K-DST"]
    CDN["CDNs<br/>Google Fonts<br/>Font Awesome · Lordicon"]
  end

  subgraph DELIVERY["Herramientas, calidad y despliegue"]
    NPM["npm scripts<br/>concurrently · tsx · tsup · dotenv"]
    GIT["Git + GitHub"]
    CI["GitHub Actions<br/>jobs: check · api · e2e"]
    QUALITY["oxlint · tsc<br/>Redocly OpenAPI"]
    TESTS["Vitest<br/>Testing Library + jsdom<br/>Supertest + mongodb-memory-server"]
    E2E["Playwright + Chromium<br/>e2e/mock-api.mjs"]
    SMOKE["scripts/check-production.mjs<br/>npm run smoke:prod"]
  end

  UI -->|HTTPS| VERCEL
  UI -.->|dev local| VITE
  VERCEL -->|proxy /api/*| RENDER
  RENDER -->|Mongoose| ATLAS
  RENDER -->|OAuth| GOOGLE
  RENDER -->|OAuth| YAHOO
  RENDER -->|Checkout y verificación| STRIPE
  RENDER -->|envío de email| RESEND
  UI -->|audio CSP media-src| ZENO
  UI -->|fuentes e iconos CSP| CDN

  NPM --> VITE
  NPM --> API_DEV
  GIT -->|push / PR| CI
  CI -->|lint, tipos, OpenAPI| QUALITY
  CI -->|tests unitarios| TESTS
  CI -->|8 escenarios| E2E
  GIT -->|auto deploy| VERCEL
  GIT -->|auto deploy| RENDER
  SMOKE -.->|health, proxy, productos, SPA| VERCEL
  SMOKE -.->|GET /health| RENDER
```

### 13.2 Lista de piezas y conexiones

- **Cliente / navegador**
  - SPA en **React 19 + TypeScript** con **Vite 8**.
  - Navegación con **React Router 7**; datos con **TanStack Query 5**;
    carrito UI con **Zustand 5**.
  - Validación con **Zod 4**, alertas con **SweetAlert2 11**, i18n y
    preferencias propias, estilos CSS neón propios.
  - Consume la API siempre por `/api` (mismo origen).

- **Desarrollo local** (`npm start`)
  - **concurrently** levanta a la vez MongoDB local, Vite y la API.
  - **Vite** en `:5173` con proxy `/api` → `http://localhost:4000`.
  - **Express** en `:4000` con `tsx watch` y `dotenv`.
  - **mongodb-memory-server** persistente en `server/.data/mongo` (sin instalar
    MongoDB).

- **Producción**
  - **Vercel:** sirve el build de Vite, aplica la CSP y reescribe `/api/*` hacia
    Render; el resto de rutas sirve `index.html`.
  - **Render free (Node 22):** ejecuta la API **Express 5** con Helmet, CORS por
    allowlist, validación de Origin, rate limits, Zod y cookie-parser.
  - **MongoDB Atlas M0:** base `alurageek` con **Mongoose 9**; colecciones
    `products`, `users`, `sessions`, `loginattempts`, `oauthstates`, `carts` y
    `orders`.

- **Servicios externos**
  - **Google OAuth:** OIDC con PKCE S256 y `state` ligado a cookie.
  - **Yahoo OAuth:** OIDC con PKCE S256, `state` y `nonce`.
  - **Stripe Checkout** (solo `sk_test_...`): crea sesiones de pago y se verifica
    server-side al volver a `/pedido/:id`.
  - **Resend:** envía el enlace de verificación por API HTTP; opcional.
  - **Zeno.FM:** stream de audio de la radio K-DST consumido directamente por el
    navegador (permitido en `media-src` de la CSP).
  - **CDNs:** Google Fonts, Font Awesome y Lordicon (permitidos en la CSP del
    frontend).

- **Desarrollo, pruebas y calidad**
  - **npm scripts:** `check`, `check:api`, `build`, `build:api`, `test:e2e`,
    `lint:openapi`, `smoke:prod`, `seed:api`, `role:set`,
    `db:drop-legacy-indexes`.
  - **oxlint + TypeScript (`tsc --noEmit`):** lint y tipos.
  - **Redocly:** valida `docs/openapi.yaml` (30 operaciones).
  - **Vitest + Testing Library + jsdom:** 219 tests del frontend.
  - **Vitest + Supertest + mongodb-memory-server:** 164 tests de la API.
  - **Playwright + Chromium + `e2e/mock-api.mjs`:** 8 escenarios E2E aislados.
  - **GitHub Actions:** ejecuta `check`, `api` y `e2e`; también valida OpenAPI y
    los builds.
  - **Git + GitHub:** origen del código; los pushes disparan CI y los deploys de
    Vercel/Render.
  - **`scripts/check-production.mjs`:** smoke test contra producción (frontend,
    proxy, health, productos, OAuth y SPA).

### 13.3 Flujos principales en una línea

- **Petición normal en producción:** navegador → Vercel → proxy `/api/*` →
  Render → Atlas → respuesta JSON.
- **Desarrollo local:** navegador → Vite `:5173` → proxy `/api` → Express
  `:4000` → MongoDB local.
- **Login/OAuth:** navegador → Render → Google/Yahoo → callback por Vercel →
  Render crea sesión y cookie.
- **Compra:** carrito → Render crea pedido y sesión Stripe → Stripe Checkout →
  vuelta a `/pedido/:id` → Render verifica pago, descuenta stock y vacía carrito.
- **Verificación de email:** registro → Resend → enlace a `/verificar-email` →
  POST a Render → token consumido.
- **Radio:** navegador → stream directo de Zeno.FM (sin pasar por la API).
- **Cambio de código:** Git → GitHub Actions (calidad, tests y E2E) → deploy en
  Vercel/Render → `smoke:prod`.
