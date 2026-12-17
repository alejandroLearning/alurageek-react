# Decisiones del proyecto

Registro breve para que las próximas sesiones no tengan que reinvestigar lo ya decidido.
Última actualización: 2026-12-09.

## Objetivo

Convertir AluraGeek en una aplicación MERN completa, desarrollada por bloques, con coste 0 y buenas prácticas de seguridad y código limpio.

Regla de trabajo:

- Un bloque por sesión.
- Cada bloque termina con `npm run check`, `npm run build`, commit y este archivo actualizado.
- Si el contexto se acerca al límite, se corta, se commitea y se continúa en otra sesión.

## Stack decidido

| Área | Elección |
|---|---|
| Frontend | React 19 + Vite + TypeScript (ya existente) |
| Rutas y datos | React Router + TanStack Query |
| Estado del carrito | Zustand en el cliente; carrito persistido en Mongo por usuario |
| i18n | Propia y tipada (es/en), sin dependencias; `I18nProvider` + `useI18n` |
| Tema | Claro/oscuro/sistema con `data-theme` en `<html>` y CSS propio |
| API | Node + Express 5 + TypeScript |
| Base de datos | MongoDB Atlas M0 + Mongoose |
| Validación | Zod (esquemas compartidos en `shared/`) |
| Contraseñas | argon2id |
| Sesiones | Token opaco en cookie `httpOnly` + validación de `Origin` |
| OAuth | Google + Yahoo (`state` ligado a cookie; PKCE S256 y `nonce` en Yahoo) |
| Pagos | Stripe modo test (Checkout alojado) |
| Tests | Vitest + Supertest + `mongodb-memory-server`; Playwright para E2E |
| CI | GitHub Actions |
| Hosting frontend | Vercel free |
| Hosting API | Render free |
| Email | Resend free (API HTTP; sin clave, enlace en consola en desarrollo) |

## Arquitectura

```
alurageek-react/
├─ src/          frontend actual
├─ server/       API Express + Mongoose
├─ shared/       esquemas Zod y tipos compartidos
├─ docs/         PROGRESS.md, DECISIONS.md
└─ server/db.json  seed inicial (se migra a Mongo)
```

- Monorepo sencillo, sin workspaces.
- El frontend importará lo compartido con el alias `@shared`.

## Cookies y dominios

Frontend en Vercel y API en Render son dominios distintos. Para evitar cookies de terceros (Safari las bloquea):

- Vercel hace de proxy: `/api/*` → API de Render.
- Así el navegador ve un único origen y la cookie funciona con `SameSite=Lax`.
- CORS se mantiene con allowlist como defensa adicional.

## Despliegue

- Producción verificada: frontend `https://alurageek-react.vercel.app`, API
  `https://alurageek-api-alejandro.onrender.com`, ambos con Mongo Atlas conectado.
- Atlas M0 con base `alurageek`; usuario de BD con `readWrite` solo en esa base.
- `render.yaml` define la API free: `rootDir: server`, build
  `npm ci --include=dev && npm run build`, start `npm start` y healthcheck `/health`.
  El `--include=dev` es necesario porque Render define `NODE_ENV=production` también
  durante el build y npm omitiría `tsup`/TypeScript.
- Vercel sirve el frontend y reescribe `/api/:path*` a Render. El nombre del
  servicio (`alurageek-api-alejandro`) está en `render.yaml` y `vercel.json`.
- El frontend usa `API_URL = '/api'`: mismo origen en local (proxy de Vite) y en
  producción (proxy de Vercel). No se configura una URL absoluta en el navegador.
- En producción el arranque exige `MONGODB_URI` y `CORS_ORIGIN` y rechaza Mongo
  local. Es preferible fallar al desplegar que arrancar con valores de desarrollo.
- `npm run smoke:prod -- <url>` verifica health, proxy, lectura de productos y
  que las rutas del router (`/login`) devuelven el `index.html` de la SPA.
- Render free se duerme por inactividad; se acepta el arranque en frío de 30–60 s.
- Atlas permite `0.0.0.0/0` porque Render free no ofrece IPs de salida fijas; se
  compensa con contraseña larga y usuario limitado a `alurageek`.

## Modelo de datos

- `priceCents`: entero en centavos. Se formatea con `Intl.NumberFormat`. Nunca usar floats para dinero.
- `stock`: existencias reales por producto. «En stock» en `/admin` es la suma de
  unidades (`pagination.stockTotal`), no el número de productos.
- `Product`: `name`, `description`, `priceCents`, `imageUrl`, `stock`, `createdAt`, `updatedAt`.
- El DTO expone `id` (string) y fechas ISO; nunca `_id` ni `__v`.
- Lectura: `GET /api/products` con `page` (1+), `limit` (1–48) y `search`.
- Escritura: `POST`/`PUT` con cuerpo completo; `PATCH` parcial; `DELETE` sin cuerpo.
- Los campos desconocidos se descartan (Zod) y los errores siguen un formato único
  (`invalid_body`, `invalid_id`, `invalid_json`, `not_found`).
- Colecciones implementadas: `products`, `users`, `sessions`, `loginattempts`,
  `carts` y `orders`. Prevista: `auditlogs`.
- `User`: email único en minúsculas, hash argon2id, rol `user`/`admin`.
  `passwordHash` es opcional (cuentas solo OAuth) y `googleId`/`yahooId` son
  únicos con índice `sparse`. `emailVerifiedAt` y los campos del token de
  verificación completan el modelo; el hash del token usa `select: false`.
- `Session`: token opaco en cookie; en Mongo solo el SHA-256 del token, con TTL.
- `LoginAttempt`: clave SHA-256 del email, fallos, `lockedUntil` y TTL de 24 h.
- `OAuthState`: SHA-256 del `state`, proveedor, `codeVerifier` opcional,
  `webOrigin`, `returnTo` y TTL de 10 min; se consume al usarlo.
- `GET /api/auth/me`, `POST /api/auth/register`, `login`, `logout`,
  `logout-all` y `GET /api/auth/oauth/*` implementados.
- CSRF por validación de `Origin`/`Referer`; rate limit con
  `express-rate-limit` (memoria, suficiente para una instancia free).
## Seguridad

- Cookies `httpOnly`, `Secure`, `SameSite=Lax`; jamás tokens en `localStorage`.
- CSRF por validación de `Origin` (y `Referer` como respaldo); los clientes sin
  origen (curl, healthchecks) pasan porque no llevan cookies ambientales.
- Rate limit en memoria: general `/api`, registro por hora y login por fallos.
  El bloqueo progresivo es por cuenta (email) porque el proxy de Vercel no da
  una IP de cliente estable; así no se elude rotando IPs.
- Validación Zod en todos los endpoints; sanitización contra inyección NoSQL.
- Helmet en la API y CSP en Vercel (ver «Cabeceras y CSP» abajo), CORS con
  allowlist y límite de body.
- OAuth con `state` de un solo uso ligado a cookie, SHA-256 en Mongo y TTL de
  10 min; PKCE S256 en Google y Yahoo, y `nonce` adicional en Yahoo.
- Los emails de Google y Yahoo se aceptan solo con `email_verified === true`;
  sin email se responde `email_missing`. Una cuenta local con contraseña solo se
  vincula si su email ya está verificado; si no, se responde `account_exists`
  para evitar el secuestro previo de cuentas.
- La verificación de email usa un token aleatorio de 32 bytes: en Mongo solo
  queda su SHA-256, caduca en 24 h y se consume una sola vez. Reenviar invalida
  el anterior y respeta 60 s de espera.
- `returnTo` de OAuth limitado a rutas internas; sin redirecciones abiertas.
- Secretos solo en variables de entorno; logs sin PII.
- `npm audit` y Dependabot en CI.

### Cabeceras y CSP

- La API solo devuelve JSON y redirecciones: Helmet con `default-src 'none'`,
  `base-uri 'none'`, `frame-ancestors 'none'`, `form-action 'none'` y
  `Referrer-Policy: no-referrer`. No hay `script-src` porque no sirve HTML.
- El frontend aplica su CSP desde `vercel.json`. La allowlist cubre Google Fonts,
  Font Awesome, Lordicon y el stream de la radio (`media-src`). `script-src` no
  incluye `'unsafe-eval'`. Tras retirar Piper ya no hacen falta
  `'wasm-unsafe-eval'`, `worker-src`, `blob:` en scripts ni los CDN de
  HuggingFace. `style-src` mantiene `'unsafe-inline'` por los estilos de React.
- Al añadir un recurso externo hay que ampliar `vercel.json`; si no, el navegador
  lo bloquea. Se aplica de verdad (no `Report-Only`): no hay servicio de reportes
  y el objetivo es bloquear.
- `server/tests/headers.test.ts` fija las cabeceras de la API, incluidos los 404.

## Gratis y límites asumidos

- Atlas M0: 512 MB.
- Render free: el servicio duerme por inactividad (~30-60 s al despertar).
- Vercel free: 100 GB/mes.
- Stripe test: sin cobros reales.
- GitHub Actions: 2 000 min/mes.

## Modelo de IA y contexto

- Modelo actual: `deepseek-v4.1-flash-free` (OpenCode). Coste 0 y sin presupuesto configurado.
- Límite real: 200 000 tokens de contexto y 32 000 de salida por respuesta.
- Objetivo por sesión: mantener el contexto por debajo de ~120 k.
- Prohibido volcar catálogos, logs completos o archivos enteros innecesarios.

## Hecho y no repetir

- Tarjetas responsivas, truncado a 3 líneas y lightbox de imagen.
- Botón "Limpiar" deshabilitado sin datos.
- Radio K-DST en la cabecera (stream de Zeno.FM), sin autoplay y con el volumen persistido.
- CI básico y documentación de bloques.
- API base en `server/`: Express 5 + TS, `helmet`, `cors` con allowlist, body de 100 kb,
  healthcheck en `/health` y `/api/health`, conexión Mongoose con cierre ordenado.
- Lectura de productos con paginación, búsqueda escapada y seed desde `server/db.json`.
- CRUD de productos con validación Zod, DTO estable y errores JSON homogéneos.
- Frontend con TanStack Query: `useProducts` cachea por `['products', { page, search }]`
  y conserva la página anterior mientras carga la siguiente.
- `expressBackend` es el único backend: traduce el DTO de la API al modelo de la
  UI (`name`, `priceCents`, `imageUrl`, `stock`) sin capas temporales.
- Escritura del frontend conectada: `POST` para crear, `PATCH` para editar y
  `DELETE` para borrar. El alta pide la cantidad inicial de unidades y la envía
  como `stock`; la edición normal no toca stock, pero los botones `+`/`-` de
  cada tarjeta lo ajustan con `PATCH`.
- Nombres (comparados sin mayúsculas) e imágenes no se repiten: la API responde
  `409 product_name_exists` / `product_image_exists` antes de escribir y la UI
  traduce el motivo.
- Alias `@shared` para tipos compartidos; los imports son `import type` para no
  incluir Zod en el bundle del navegador.
- Configuración de despliegue preparada: `render.yaml`, `vercel.json`, proxy
  `/api` en Vite y Vercel, guardas de entorno de producción y smoke test.
- Auth backend: argon2id (`@node-rs/argon2`), cookie `alurageek_session`
  `httpOnly` + `SameSite=Lax` + `Secure` en producción, sesiones de 7 días,
  token aleatorio de 32 bytes y solo SHA-256 en Mongo.
- `DUMMY_PASSWORD_HASH` en el login para igualar el tiempo entre email existente
  e inexistente.
- El registro devuelve `409 email_taken`; se endurece en el bloque 8.
- OAuth backend: `/api/auth/oauth/providers` y `/:provider[/callback]`,
  `OAuthState` con TTL, PKCE S256 en ambos proveedores, emails verificados,
  vinculación entre proveedores OAuth y `returnTo` solo interno. Google y Yahoo
  comparten la lectura de perfil OIDC (`sub`, `email`, `email_verified`); Yahoo
  añade `nonce` y canjea el código por `POST`.
- Las cookies de sesión y de OAuth comparten opciones en
  `server/src/lib/sessionCookie.ts`.
- `createApp({ oauth })` permite inyectar proveedores de prueba; sin
  credenciales, `/providers` devuelve `[]` y el proveedor responde 503.
- Frontend del bloque 9: `BrowserRouter`, rutas `/`, `/login`, `/register`,
  `/cuenta` y 404; sesión con TanStack Query (`['auth', 'me']`, `401` → `null`),
  `GuestOnly`/`RequireAuth` y cliente HTTP compartido en `shared/lib/http.ts`.
- El registro del frontend confirma la sesión con `me` porque la API responde
  `202` tanto para email nuevo como existente; sin sesión muestra aviso neutro.
- `vercel.json` reescribe el resto de rutas a `/index.html` para las recargas
  del router (Vercel sirve primero los archivos estáticos).
- OAuth frontend: `useOAuthProviders` consulta `['auth', 'oauth-providers']` y
  `OAuthButtons` oculta los proveedores no configurados (o todos si falla la
  consulta). El inicio usa `window.location.assign` a
  `/api/auth/oauth/{provider}?redirect=...`, nunca `fetch`, porque hace falta la
  navegación completa al proveedor.
- Los errores del callback se leen de `/login?oauth=error&reason=...` y se
  traducen en `lib/errors.ts`; un motivo desconocido cae en un mensaje genérico,
  sin exponer detalles internos.
- 2026-12-09: GitHub se reemplaza primero por Facebook y después por Yahoo como
  segundo proveedor; Google se mantiene. La cuenta de Facebook del usuario quedó
  bloqueada, así que se descarta. No había credenciales ni cuentas que migrar; se
  eliminan los restos (`FACEBOOK_*`, `facebookId`) y quedan índices obsoletos
  `githubId_1` y `facebookId_1` (sparse, inofensivos), borrados de Atlas el
  2026-12-16 con `npm run db:drop-legacy-indexes` (idempotente y con
  `--dry-run`). Yahoo es OIDC estándar, gratuito, con PKCE S256 y
  `email_verified`.
- 2026-12-16: se rota la contraseña de Atlas y se actualiza `MONGODB_URI` en
  Render; el consentimiento real de Google y Yahoo se verifica en producción con
  cuentas ya creadas. El secreto de Yahoo no se puede regenerar desde YDN y la
  eliminación de la app no completa, así que se acepta como riesgo residual: el
  callback está fijado a Render, `state` va ligado a cookie y se usa PKCE S256.
  Si se retoma, se creará una app nueva (y se ajustará `yahooId` en Atlas si el
  `sub` cambia) o se retirarán `YAHOO_CLIENT_ID/SECRET` de Render para ocultar
  Yahoo.
- 2026-12-09: para que el desarrollo local no dependa de la whitelist de Atlas,
  `npm start` levanta un MongoDB de `mongodb-memory-server` en `127.0.0.1:27017`
  con `dbPath` persistente en `server/.data/mongo` (ignorado por git). Usa el
  binario cacheado de los tests. La API reintenta la conexión 3 veces solo en
  desarrollo; producción mantiene un único intento y Atlas.
- 2026-12-09: roles finales `user`/`admin`/`superadmin` con jerarquía acumulativa
  y sin migrar cuentas. El registro y OAuth siempre asignan `user`; el rol nunca
  se acepta del cliente. Los roles se añaden al enum compartido de `shared/auth.ts`.
- 2026-12-09: un único `POST /api/auth/login` para todos. El rol decide el
  acceso después de autenticar; no hay endpoint separado de administración, para
  no duplicar superficie ni rate limits y evitar enumeración de roles.
- 2026-12-09: las escrituras del catálogo se mueven a `/api/admin/products` y
  `GET /api/products` queda público y de solo lectura. Los endpoints de cliente
  (`/api/me`, `/api/cart`, `/api/orders`) se separan de los de administración en
  los bloques 15–17.
- 2026-12-09: `requireRole(minimum)` en `server/src/middleware/requireRole.ts`
  aplica la jerarquía por rango, responde `401 unauthorized` / `403 forbidden` y
  deja el usuario en `res.locals.user`. El rol se lee de Mongo en cada petición
  para que un cambio se aplique sin invalidar sesiones.
- 2026-12-09: `GET /api/admin/users` exige `admin`; `PATCH
  /api/admin/users/:id/role` exige `superadmin`. La API bloquea dejar la tienda
  sin superadmins (`409 last_superadmin`) y permite la autodegradación solo si
  queda otro superadmin. La UI deshabilita la fila propia.
- 2026-12-09: el primer superadmin se crea con `npm run role:set -- --email ...
  --role ...`, no con un endpoint de bootstrap. El script es idempotente y valida
  email y rol.
- 2026-12-09: frontend con `RequireRole` (sin sesión → `/login` con `state.from`;
  rol insuficiente → pantalla 403) y `LoginPage` que respeta el `from` solo si el
  rol puede acceder. La portada queda como catálogo de solo lectura; el CRUD se
  mueve a `/admin`. Los enlaces de administración aparecen en el header según el
  rol.
- 2026-12-09: i18n propia en `src/shared/i18n/` en lugar de `react-i18next`. El
  diccionario español define `TranslationKey` y el inglés se tipa como
  `Record<TranslationKey, string>`, de modo que una clave sin traducir falla en
  TypeScript. La preferencia vive en `localStorage` (`alurageek_lang`); el idioma
  inicial es el del navegador si es inglés y español en cualquier otro caso.
- 2026-12-09: los datos de producto no se traducen. Precios y fechas usan `Intl`
  con el locale activo (`es`/`en-US`). Los schemas Zod compartidos conservan sus
  mensajes en español: `fieldErrorsOf` mapea campo y código a claves, no muestra
  `issue.message`.
- 2026-12-09: la voz natural solo existe en español (`es_MX-claude-high`). En
  inglés se oculta el altavoz y no se llama a `speak`; los efectos `.mp3` y los
  demás textos sí siguen el idioma. Añadir una voz inglesa queda para un bloque
  posterior. (Sustituido el 2026-12-13: la voz y Piper se retiraron.)
- 2026-12-09: las preferencias visuales (tema y productos por página) viven en
  `src/shared/preferences/` con un contexto propio, igual que i18n, y se guardan
  juntas en `localStorage` (`alurageek_prefs`) como JSON saneado. No se añade
  dependencia de estado global para dos valores. El idioma sigue en
  `alurageek_lang` y también puede cambiarse desde `/preferencias`.
- 2026-12-09: el tema se aplica con `data-theme` en `<html>` y `color-scheme`.
  `system` escucha `prefers-color-scheme`; claro y oscuro son explícitos. Un
  script mínimo aplica el tema antes del primer pintado para evitar el destello;
  desde el bloque 18 vive en `public/theme-init.js` (sin inline) para que la CSP
  pueda usar `script-src 'self'`. Las claves deben seguir sincronizadas.
- 2026-12-09: el tema claro sobrescribe el diseño oscuro original desde
  `src/styles/preferences.css`, importado al final. Es la vía de menor riesgo
  frente a reescribir todos los CSS originales con variables.
- 2026-12-10: el tema claro usa `public/img/light-theme_background.svg` como
  fondo de `body` (`background-size: cover`), en paralelo a `/img/dark.svg` del
  tema oscuro. El color de respaldo es `#ece4ff`.
- 2026-12-09: `itemsPerPage` (6, 12 o 24) forma parte de la query del catálogo y
  se resetea a la página 1 al cambiarlo. 6 sigue siendo el valor por defecto para
  conservar el aspecto y los tests existentes.
- 2026-12-09: el carrito se persiste en Mongo (`Cart`, un documento por usuario)
  y no en el cliente. Zustand (bloque 16) será solo la caché/UI; la API es la
  fuente de verdad para sobrevivir a recargas y cambios de dispositivo.
- 2026-12-09: las líneas guardan únicamente `productId` y `quantity`. Nombre,
  imagen, precio, stock y totales se hidratan en cada lectura, de modo que un
  cambio de precio o stock se refleja al instante y el cliente no puede falsear
  importes.
- 2026-12-09: añadir el mismo producto fusiona la línea. Se valida el stock
  disponible (`409 insufficient_stock` con `available`) y el máximo de 99
  unidades (`409 quantity_limit`). `PATCH` con cantidad 0 elimina la línea.
- 2026-12-09: si un producto se borra, la línea se limpia al leer el carrito. Si
  el stock baja por debajo de la cantidad, la línea se conserva con
  `inStock: false`; el checkout vuelve a validar antes de cobrar.
- 2026-12-09: los endpoints del carrito viven bajo `/api/cart` con
  `requireRole('user')` y devuelven el carrito completo tras cada mutación. El
  `userId` sale siempre de la sesión, nunca del cuerpo.
- 2026-12-09: Zustand se añade en el bloque 16 como caché/UI del carrito, no
  como fuente de verdad. Cada respuesta de la API reemplaza el carrito completo;
  el store nunca suma precios ni inventa cantidades.
- 2026-12-09: `CartSessionSync` se monta en `MainLayout` y carga el carrito al
  confirmar la sesión, limpiándolo al cerrar sesión. Así el contador del header y
  la página `/carrito` comparten estado sin duplicar peticiones.
- 2026-12-09: añadir al carrito desde el catálogo exige sesión. Un invitado se
  redirige a `/login` con `state.from` y vuelve al catálogo después de entrar; el
  botón de añadir no desaparece, para que la función se descubra.
- 2026-12-09: la página `/carrito` no calcula totales. Muestra los importes de la
  API, avisa si una línea supera el stock actual (con `+` desactivado) y pide
  confirmación antes de vaciar el carrito. Los códigos de error se traducen en
  `cartErrors.ts`; SweetAlert se usa solo para conflictos y confirmaciones.
- 2026-12-09: el `setup.ts` de los tests define un `matchMedia` mínimo porque
  SweetAlert2 lo consulta y jsdom no lo implementa. Es una dependencia de test,
  no un cambio de comportamiento de la app.
- 2026-12-09: los pedidos guardan un snapshot de nombre, imagen, precio y
  cantidad. El historial y el detalle no dependen del producto actual: un cambio
  de precio posterior no altera una compra ya hecha. Estados `pending`, `paid` y
  `cancelled`; el índice `{ userId, createdAt: -1, _id: -1 }` ordena el historial.
- 2026-12-09: `POST /api/orders` revalida stock y precios desde Mongo, no desde el
  carrito del cliente. Crea el pedido pendiente y la sesión de Stripe Checkout
  antes de responder; si Stripe falla, el pedido se borra para no dejar pendientes
  huérfanos.
- 2026-12-09: la confirmación llega al volver de Stripe (`?session_id`) y la API
  recupera la sesión del servidor de Stripe, comprueba que pertenece al pedido y
  que `payment_status === 'paid'`, descuenta stock y vacía el carrito. Es
  idempotente y no se usa webhook: una sola instancia free y una confirmación
  server-side con sesión firmada bastan; el webhook queda para el bloque 18 si
  hace falta.
- 2026-12-09: el stock solo se descuenta al confirmar el pago. La resta se hace
  con `stock: { $gte: quantity }` y, si otro pedido se adelantó, se fija en 0 para
  no dejar valores negativos. Cancelar un pedido pendiente no toca el stock.
- 2026-12-09: `PaymentGateway` abstrae el SDK de Stripe y permite inyectar una
  pasarela falsa en los tests. `STRIPE_SECRET_KEY` es opcional, pero si existe
  debe empezar por `sk_test_`; una clave real hace fallar el arranque. Sin clave,
  el checkout responde `503 payments_not_configured` y el resto sigue operativo.
- 2026-12-09: el checkout se lanza desde el carrito con `window.location.assign`
  a la URL alojada de Stripe. La UI avisa de que es un pago de prueba y no pide
  datos bancarios. `/pedidos` y `/pedido/:id` exigen sesión y enlazan desde la
  cuenta.
- 2026-12-10: `docs/openapi.yaml` (OpenAPI 3.0.3) es el contrato de referencia de
  la API: 30 operaciones, esquemas de request/response, cookie de sesión y tablas
  de errores. Se valida con Redocly (`docs/redocly.yaml`) mediante
  `npm run lint:openapi`, que también corre en CI. No se genera código a partir
  del YAML: los tipos reales siguen en `shared/` para no añadir un paso de build.
- 2026-12-11: la verificación de email es opcional en la configuración pero no en
  el modelo: `emailVerified` viaja en el DTO y las cuentas OAuth nacen
  verificadas. Sin `RESEND_API_KEY` el registro sigue funcionando (no se puede
  exigir verificación al desplegar gratis) y el reenvío responde
  `503 email_not_configured`.
- 2026-12-11: el enlace apunta al SPA (`/verificar-email?token=...`) y este envía
  el token por `POST`; así la API no devuelve HTML y el token se borra de la
  barra de direcciones. El token es de un solo uso: un enlace reutilizado da
  `400 invalid_token`, igual que uno caducado.
- 2026-12-11: la entrega usa la API HTTP de Resend (plan gratuito) mediante
  `fetch`, sin SDK. `Mailer` se inyecta en `createApp`, igual que `PaymentGateway`,
  para que los tests usen un buzón en memoria y nunca salgan a la red.
- 2026-12-12: el catálogo público oculta el título «MIS PRODUCTOS» y todo dato
  de stock, incluso para `admin`. «En stock» solo vive en `/admin` y muestra la
  suma de unidades del filtro (`pagination.stockTotal`), no el número de
  productos; se recalcula al crear un producto y al pulsar `+`/`-` en una
  tarjeta. El formulario de alta pide la cantidad inicial y la envía en
  `stock`; la edición normal sigue sin tocar stock.
- 2026-12-12: tras el login, `admin` y `superadmin` aterrizan en `/admin` salvo
  que ya vinieran de una subruta de administración. El login con contraseña y el
  callback OAuth aplican el mismo criterio; un cliente que intenta `/admin`
  termina en la portada. `GuestOnly` usa el mismo destino si alguien con sesión
  abre `/login` o `/register`.
- 2026-12-12: el fondo de `body` usa `background-attachment: fixed` en ambos
  temas. Con `cover` y sin fijar, cambiar de idioma modificaba la altura del
  documento y reescalaba la imagen; ahora queda anclada al viewport.
- 2026-12-13: `/preferencias` incluye el selector de idioma como grupo de radios
  (Español/English). Hasta ese día también había un conmutador ES/EN en el header;
  se retiró y el título de la marca pasó a la izquierda. El estado de i18n y la
  clave `alurageek_lang` no cambian.
- 2026-12-13: la síntesis de voz y Piper se retiraron. En su lugar, la cabecera
  reproduce K-DST (GTA San Andreas) desde el stream público de Zeno.FM. Se eligió
  un `HTMLAudioElement` (no Web Audio) porque un MP3 en directo no se decodifica
  de antemano; un singleton fuera de React mantiene la música al navegar. Sin
  autoplay: el primer clic es el gesto que exigen los navegadores; solo se
  persiste el volumen (`alurageek_radio_volume`). El stream se pide directamente
  (sin el widget de Zeno, que inserta anuncios) y se enlaza la ficha para
  atribución. Riesgos asumidos: la emisora es de terceros y puede cambiar de URL
  o caerse; hay error visible y reintento. 128 kbps ≈ 58 MB/hora.

- 2026-12-14: la portada se reorganiza en secciones (hero, anclas, catálogo y
  lateral) siguiendo la plantilla visual aportada, pero sin inventar datos: no
  hay categorías, valoraciones ni «más vendidos» porque el catálogo solo guarda
  nombre, precio, imagen y stock. El hero usa el producto más reciente y la
  «sorpresa» rota de forma determinista con la página (sin Math.random), así
  los tests y la hidratación son estables. El stock sigue oculto en la portada.
- 2026-12-14: `/admin` pasa de tarjetas a una tabla con una fila por producto.
  Es más legible para comparar precios y stock, y permite editar, borrar y
  ajustar unidades sin cambiar de vista. La portada mantiene las tarjetas;
  `ProductsSection` decide el layout con `layout: 'cards' | 'table'`.
