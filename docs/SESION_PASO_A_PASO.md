# Sesión de desarrollo — paso a paso

> Última actualización: 2026-12-16.
> Este documento resume, en orden cronológico, todo lo realizado durante la
> sesión de trabajo sobre AluraGeek React: desde la base inicial hasta el
> despliegue, las mejoras visuales y el cierre operativo. Se reconstruyó a
> partir del historial de git (`git log`), [`PROGRESS.md`](PROGRESS.md) y
> [`DECISIONS.md`](DECISIONS.md).

## Resumen de la sesión

- **Objetivo:** convertir el reto AluraGeek en una aplicación MERN completa,
  gratuita, segura y con buen acabado visual, avanzando por bloques (0–18).
- **Resultado:** aplicación desplegada en Vercel + Render + MongoDB Atlas, con
  autenticación, roles, OAuth, carrito, pedidos con Stripe test, i18n, temas,
  verificación de email, E2E y documentación.
- **Estado final:** todos los bloques completados, CI en verde, producción
  verificada y riesgo residual de Yahoo documentado.

---

## 1. Punto de partida y organización

1. Se partió del repositorio existente en un commit base (`1252eec`) con el
   frontend inicial de AluraGeek y sin backend propio.
2. Se definió el plan de bloques 0–18 y las reglas de trabajo: un bloque por
   sesión, cierre con `npm run check`, build, commit y actualización de
   `docs/PROGRESS.md` y `docs/DECISIONS.md`.
3. Se documentó el stack objetivo: MERN con TypeScript, MongoDB Atlas M0,
   Render free, Vercel free, Stripe solo en modo test, Resend free, Vitest,
   Supertest, Playwright y GitHub Actions.
4. Se creó el historial de commits descriptivo que sirve como registro de cada
   entrega.

## 2. Consolidación inicial del frontend

1. Se configuró **Vitest + Testing Library + jsdom** y se añadieron pruebas de
   lógica, hooks y componentes clave.
2. Se migró el proyecto a **TypeScript estricto** (`a2c046d`), con
   `noUnusedLocals`, `noUnusedParameters`, `verbatimModuleSyntax` y sin `any`
   implícito.
3. Se reorganizó `src/` por features (`3fb6c92`): `products`, `auth`, `admin`,
   `cart`, `orders`, `pages` y `shared`, con alias `@` y `@shared`.
4. Se dejó de versionar `.env` (`82c74fb`) y se añadieron `.env.example` en raíz
   y en `server/`.
5. Primero se adaptó la app a mockAPI/GitHub Pages (`4f4da2d`) y se pulieron
   tarjetas responsivas, lightbox y botón «Limpiar»; más adelante todo eso se
   sustituyó por la API Express propia y el despliegue en Vercel.

## 3. Backend: bloques 1–3

### Bloque 1 — Esqueleto de la API

1. Se creó `server/` como paquete independiente con Express 5, TypeScript,
   `tsx` para desarrollo y `tsup` para build.
2. Se añadió validación de entorno con Zod (`server/src/config/env.ts`):
   `PORT`, `MONGODB_URI`, `CORS_ORIGIN`, variables OAuth, Stripe y correo.
3. Se implementó la conexión a MongoDB con Mongoose, cierre ordenado y
   comprobación de índices críticos al arrancar.
4. Se añadieron `/health` y `/api/health` con estado de conexión.
5. Se configuraron Vitest + Supertest + `mongodb-memory-server`, con el binario
   de MongoDB cacheado en `server/.cache/mongodb-binaries`.

### Bloque 2 — Modelo de productos, seed y lectura

1. Se creó el modelo `Product` con `name`, `description`, `priceCents`,
   `imageUrl`, `stock` y timestamps; precios siempre enteros en centavos.
2. Se implementó el seed desde `server/db.json` (`npm run seed:api`) con
   validación de datos y protección en producción (`--force`).
3. `GET /api/products` con paginación (`page`, `limit` 1–48), búsqueda literal
   escapada y orden estable `createdAt`/`_id` descendente.
4. Se definieron DTOs y esquemas Zod en `shared/products.ts`, con `id` string y
   fechas ISO.

### Bloque 3 — CRUD y errores homogéneos

1. Se implementaron `POST`, `PUT`, `PATCH` y `DELETE` de productos con `PUT`
   como reemplazo completo y `PATCH` como actualización parcial (exige al menos
   un campo).
2. Se añadió validación Zod que descarta campos desconocidos y un manejador
   central de errores con formato JSON único: `invalid_body`, `invalid_query`,
   `invalid_id`, `invalid_json`, `not_found`, `internal_error`.
3. En ese momento las escrituras seguían abiertas; la protección por rol llegó
   en los bloques 8 y 12.

## 4. Frontend conectado a la API: bloques 4–5

### Bloque 4 — Lectura con TanStack Query

1. Se creó el cliente HTTP tipado (`ApiError`, lectura JSON) y
   `expressBackend.ts`.
2. `useProducts` usa `useQuery` con clave `['products', { page, search }]`,
   `keepPreviousData` y `reload()` para invalidar.
3. Se añadieron tipos `import type` desde `@shared` para no meter Zod en el
   bundle del navegador.
4. Los precios se formatean con `Intl.NumberFormat`.

### Bloque 5 — Escritura y retirada de backends temporales

1. `productService` pasó a hablar únicamente con la API Express:
   `POST` para crear, `PATCH` para editar y `DELETE` para borrar.
2. Se retiraron `json-server`, mockAPI, los backends temporales y el workflow
   de GitHub Pages.
3. `vite.config.ts` añadió el proxy `/api` → `http://localhost:4000`.
4. Se verificó el CRUD manual contra Atlas y se actualizaron los tests
   (68 tests frontend en ese momento).

## 5. Despliegue gratuito: bloque 6

1. Se creó el clúster M0 de Atlas con base `alurageek` y usuario `readWrite`
   limitado a esa base.
2. Se añadió `render.yaml` para la API free con `rootDir: server`, build
   `npm ci --include=dev && npm run build`, start `npm start` y healthcheck
   `/health`.
3. Se añadió `vercel.json` con build de Vite, proxy `/api/:path*` hacia Render y
   rewrite del resto de rutas a `/index.html` para el router.
4. Se endureció la configuración de entorno de producción: exige
   `MONGODB_URI` y `CORS_ORIGIN`, rechaza Mongo localhost y valida orígenes.
5. Se escribió `scripts/check-production.mjs` (`npm run smoke:prod`), que
   comprueba frontend, proxy, health, productos, OAuth y rutas SPA.
6. Se verificó producción: `db: connected`, proxy `/api` y lectura de productos
   correctos.

## 6. Autenticación y sesiones: bloques 7–9

### Bloque 7 — Usuarios, registro, login y sesión

1. Modelo `User` con email único en minúsculas, `passwordHash` con
   `select: false`, rol `user`/`admin` y timestamps.
2. Modelo `Session` con `tokenHash` único (SHA-256), `userId`, `expiresAt` y
   índice TTL.
3. Endpoints:
   - `POST /api/auth/register`
   - `POST /api/auth/login`
   - `POST /api/auth/logout`
   - `GET /api/auth/me`
4. Contraseñas con argon2id (`@node-rs/argon2`, `m=19456`, `t=2`, `p=1`).
5. Token de sesión aleatorio de 32 bytes en cookie `alurageek_session`
   (`httpOnly`, `SameSite=Lax`, `Secure` en producción, 7 días). En Mongo solo
   se guarda el SHA-256.
6. Login con `invalid_credentials` único y verificación de hash dummy para
   igualar tiempos entre email existente e inexistente.
7. `connectToDatabase()` espera `Product.init()`, `User.init()` y
   `Session.init()` para asegurar índices.
8. Tests y verificación en producción con usuario de prueba eliminado después.

### Bloque 8 — CSRF, rate limit, bloqueo y revocación

1. Middleware `createOriginCheck`: rechaza `POST`/`PUT`/`PATCH`/`DELETE` con
   `Origin`/`Referer` fuera de `CORS_ORIGIN` con `403 invalid_origin`.
2. Rate limits en memoria con `express-rate-limit`:
   - general `/api`: 1000 / 15 min;
   - registro: 30 / hora;
   - login: 20 fallos / 15 min;
   - respuesta `429 rate_limited` con cabeceras `RateLimit-*`.
3. Bloqueo progresivo por cuenta en `LoginAttempt`: 5 fallos → 1 min, 10 → 5
   min, 15 → 30 min, TTL 24 h. Se corrigió en producción para usar solo email
   (no IP), porque el proxy de Vercel cambia la IP de salida (`774dc35`).
4. Registro sin enumeración: responde siempre `202 { status: "accepted" }`,
   hashea la contraseña incluso si el email ya existe y solo crea sesión para
   cuentas nuevas.
5. `POST /api/auth/logout-all` revoca todas las sesiones; login y registro
   revocan la sesión previa de la cookie (anti-fijación).
6. Tests de seguridad y verificación en producción (cookie, bloqueo, CSRF).

### Bloque 9 — Router, sesión y rutas protegidas del frontend

1. `BrowserRouter` en `main.tsx` y rutas `/`, `/login`, `/register`, `/cuenta`
   y 404.
2. Estado de sesión con TanStack Query (`['auth', 'me']`): `401` se traduce a
   `null`, login/registro actualizan caché y logout la limpia aunque la API
   falle.
3. Componentes `GuestOnly`, `RequireAuth`, `MainLayout`, `Header` y `Footer`.
4. El registro confirma la sesión con `GET /api/auth/me` porque la API responde
   `202` siempre.
5. Cliente HTTP compartido en `shared/lib/http.ts` con
   `credentials: 'same-origin'`.
6. Errores de auth traducidos en `features/auth/lib/errors.ts` y validación
   previa con `shared/auth.ts`.
7. `vercel.json` asegura que `/login` y `/cuenta` sirvan `index.html`.
8. Se verificó en producción: registro, sesión, logout-all, login y cookie.

## 7. OAuth y proveedores: bloques 10–11

### Bloque 10 — Backend OAuth

1. Endpoints:
   - `GET /api/auth/oauth/providers`
   - `GET /api/auth/oauth/:provider`
   - `GET /api/auth/oauth/:provider/callback`
2. `state` de un solo uso: 32 bytes aleatorios, cookie `httpOnly`
   `alurageek_oauth` con `Path=/api/auth/oauth`, y solo SHA-256 en `OAuthState`
   con TTL de 10 minutos; se consume con `findOneAndDelete`.
3. PKCE `S256` en Google y Yahoo; Yahoo exige además `nonce`.
4. Lectura de perfil OIDC (`sub`, `email`, `email_verified`) compartida; se exige
   `email_verified === true` y email presente.
5. Vinculación segura en `services/oauthAccounts.ts`: mismo id de proveedor
   inicia sesión; email verificado de otra cuenta OAuth vincula; cuenta local
   con contraseña sin verificar responde `account_exists` para evitar secuestro
   previo.
6. `returnTo` limitado a rutas internas; anti-fijación de sesión; rate limit
   propio de OAuth (60 / 15 min).
7. Errores OAuth redirigidos a `/login?oauth=error&reason=...`.
8. Variables opcionales `GOOGLE_CLIENT_ID`/`SECRET` y
   `YAHOO_CLIENT_ID`/`SECRET`, validadas en pares; sin credenciales el proveedor
   responde `503 oauth_not_configured`.

### Bloque 11 — OAuth en el frontend

1. `OAuthButtons` consulta `GET /api/auth/oauth/providers` con TanStack Query
   (`staleTime` 5 min) y solo muestra los proveedores configurados.
2. `lib/oauth.ts` construye `/api/auth/oauth/{provider}?redirect=...` y navega
   con `window.location.assign` (no `fetch`, porque hace falta salir de la SPA).
3. Botones en `/login` y `/register`; en login se conserva la ruta de origen y
   en registro se vuelve a `/cuenta`.
4. Errores del callback traducidos en `lib/errors.ts`, con mensaje genérico
   para motivos desconocidos.
5. Se verificó el bundle en producción; al no haber credenciales todavía,
   `/providers` devolvía `[]` y los botones no se mostraban.

### Cambios de proveedor y desarrollo local

1. Se mantuvo Google y se probaron alternativas para el segundo proveedor:
   - GitHub fue retirado.
   - Facebook se probó pero la cuenta quedó bloqueada; se descartó.
   - Se adoptó **Yahoo** por ser OIDC estándar, gratuito y con PKCE.
2. Se limpiaron restos de proveedores anteriores (`FACEBOOK_*`,
   `facebookId`), quedando índices heredados en Atlas que se limpiarían más
   adelante.
3. `npm start` pasó a levantar un MongoDB local persistente con
   `mongodb-memory-server` en `server/.data/mongo`; la API reintenta la conexión
   3 veces en desarrollo y una sola en producción.

## 8. Roles y panel de administración: bloque 12

1. Roles finales acumulativos `user` < `admin` < `superadmin`; registro y OAuth
   siempre asignan `user`.
2. Middleware `requireRole(minimum)` lee la cookie, busca sesión y usuario en
   cada petición y responde `401 unauthorized` o `403 forbidden`.
3. Se movieron las escrituras del catálogo a `/api/admin/products` y se añadió
   `/api/admin/users` (`admin`+) y `PATCH /api/admin/users/:id/role`
   (`superadmin`).
4. Protección del último superadmin (`409 last_superadmin`) y script
   `npm run role:set` para crear el primer superadmin sin endpoint de bootstrap.
5. Frontend: `RequireRole`, pantalla 403 «Acceso restringido», páginas
   `/admin` y `/admin/usuarios`, menú de cuenta en el header y portada pública
   de solo lectura.
6. Ajuste posterior: `admin` y `superadmin` aterrizan en `/admin` tras el login
   (y `GuestOnly` aplica el mismo destino).

## 9. Internacionalización: bloque 13

1. i18n propia y tipada en `src/shared/i18n/`, sin `react-i18next`.
2. `es.ts` define las claves; `en.ts` se tipa como
   `Record<TranslationKey, string>` para que falte una traducción falle en
   TypeScript.
3. `I18nProvider` detecta idioma en orden: `localStorage` (`alurageek_lang`),
   idioma del navegador (inglés → `en`) y español como fallback.
4. `translate` interpola variables; `Intl` formatea precios y fechas con el
   locale activo.
5. Todos los textos visibles, errores, placeholders y `aria-label` usan claves.
6. El selector de idioma se movió después a `/preferencias` como radios,
   eliminando el conmutador ES/EN del header.

## 10. Tema y preferencias: bloque 14

1. Contexto propio de preferencias en `src/shared/preferences/`, sin
   dependencias, persistido en `localStorage` (`alurageek_prefs`).
2. Opciones:
   - Tema `system`, `light`, `dark` con `data-theme` y `color-scheme` en
     `<html>`; `system` escucha `prefers-color-scheme`.
   - Productos por página: 6, 12 o 24; al cambiar vuelve a la página 1.
3. `index.html` aplicaba el tema antes del primer pintado; en el bloque 18 se
   movió a `public/theme-init.js` para eliminar scripts inline y permitir CSP
   estricta.
4. Tema claro con fondo propio (`public/img/light-theme_background.svg`) y
   estilos en `src/styles/preferences.css`; el fondo de `body` usa
   `background-attachment: fixed` para no reescalarse al cambiar idioma.

## 11. Carrito: bloques 15–16

### Bloque 15 — Backend del carrito

1. Modelo `Cart` con un documento por usuario (`userId` único) y líneas
   `{ productId, quantity }` sin `_id`.
2. Endpoints bajo `/api/cart` con `requireRole('user')`: `GET`, `POST /items`,
   `PATCH /items/:productId`, `DELETE /items/:productId`, `DELETE /`.
3. Hidratación en `services/cart.ts`: nombre, imagen, precio, stock, totales
   por línea y totales generales calculados desde el producto actual.
4. Fusión de líneas al añadir, máximo 99 unidades, validación de stock y
   limpieza de productos borrados; si baja el stock la línea queda con
   `inStock: false`.
5. Tests de carrito con aislamiento entre cuentas, stock, totales y limpieza.

### Bloque 16 — Carrito en el frontend

1. Store Zustand (`cartStore.ts`) como copia de UI, sin calcular precios.
2. `CartSessionSync` en `MainLayout`: carga al iniciar sesión y limpia al salir.
3. Contador de unidades en el header y página `/carrito`.
4. Botón de añadir en tarjetas del catálogo; un invitado va a `/login` y vuelve
   al catálogo tras iniciar sesión.
5. Errores traducidos (`cartErrors.ts`), avisos de stock, confirmación de
   vaciado con SweetAlert2 y botones `+`/`-` con límites.
6. Tests de errores, página del carrito, header y tarjetas.

## 12. Pedidos y Stripe en modo test: bloque 17

1. Modelo `Order` con snapshot de nombre, imagen, precio y cantidad, totales,
   `currency`, `stripeSessionId`, `paidAt`, estados
   `pending`/`paid`/`cancelled` e índice por usuario y fecha.
2. Endpoints `/api/orders`:
   - `POST /` revalida carrito, stock y precios, crea pedido pendiente y sesión
     de Stripe Checkout; si Stripe falla borra el pedido.
   - `GET /` historial (últimos 50).
   - `GET /:id` detalle de pedido propio.
   - `POST /:id/confirm` verifica la sesión de Stripe, marca pagado, descuenta
     stock y vacía el carrito de forma idempotente.
   - `POST /:id/cancel` cancela solo pedidos pendientes.
3. `PaymentGateway` abstrae Stripe y permite inyectar una pasarela falsa en
   tests; se exige que `STRIPE_SECRET_KEY` empiece por `sk_test_`.
4. Sin clave, checkout responde `503 payments_not_configured` y el resto sigue
   operativo.
5. Frontend: `features/orders/` con API, errores traducidos, páginas `/pedidos`
   y `/pedido/:id`, enlaces desde cuenta y botón «Finalizar compra» en el
   carrito que redirige a Stripe.
6. Tests de pedidos con pasarela falsa, incluida confirmación simultánea.

## 13. Endurecimiento y documentación: bloque 18

### 18a — CSP y cabeceras de seguridad

1. La API usa Helmet con CSP cerrada (`default-src 'none'`, `base-uri 'none'`,
   `frame-ancestors 'none'`, `form-action 'none'`) y
   `Referrer-Policy: no-referrer`.
2. El frontend aplica CSP desde `vercel.json` con allowlist explícita para
   Google Fonts, Font Awesome, Lordicon y el stream de la radio; sin
   `'unsafe-eval'` ni scripts inline.
3. `theme-init.js` salió de `index.html` para no necesitar `'unsafe-inline'` en
   `script-src`.
4. Tests de cabeceras en `server/tests/headers.test.ts`, incluidos los 404.

### 18b — OpenAPI y CI

1. Se documentó el contrato completo en `docs/openapi.yaml` (OpenAPI 3.0.3, 30
   operaciones, esquemas, cookies y errores).
2. Se añadió `docs/redocly.yaml` y el script `npm run lint:openapi`.
3. CI añadió validación OpenAPI y la instalación de dependencias raíz en el job
   de API porque `shared/*.ts` resuelve `zod` desde la raíz.

### 18c — Verificación de email

1. Campos nuevos en `User`: `emailVerifiedAt` y token hash/caducidad/envío con
   `select: false`.
2. Registro crea la cuenta sin verificar y envía enlace si hay proveedor; un
   fallo de correo no rompe el alta.
3. `POST /api/auth/verify-email` consume el token una vez y devuelve el usuario
   actualizado; inválido y caducado comparten `400 invalid_token`.
4. `POST /api/auth/resend-verification` exige sesión, espera 60 s, invalida el
   token anterior y responde `503 email_not_configured` sin proveedor.
5. `services/mailer.ts` usa Resend por HTTP y es inyectable en tests. Sin clave,
   en desarrollo el enlace se escribe en consola.
6. Frontend: `/verificar-email` envía el token por POST, lo borra de la URL y
   muestra el resultado; «Mi cuenta» muestra el estado y permite reenviar.
7. OAuth marca las cuentas como verificadas y la vinculación con cuentas
   locales exige email verificado.

### 18d — E2E con Playwright

1. Se configuró Playwright con Chromium y `workers: 1`.
2. `playwright.config.ts` levanta dos servidores: `e2e/mock-api.mjs` en `:4000`
   y Vite en `:5173` con su proxy `/api`. No requiere Mongo, Stripe ni red.
3. La API falsa implementa sesión, catálogo, carrito, pedidos y confirmación;
   el checkout devuelve `/pedido/:id?session_id=...` y simula retardo para
   reproducir la carrera del carrito tras pagar.
4. `e2e/helpers.ts` añade `resetApi`, `useSpanish` y login con usuarios de
   prueba; cada escenario resetea el estado con `POST /api/__test/reset`.
5. Ocho escenarios en `e2e/smoke.spec.ts`, `e2e/auth.spec.ts` y
   `e2e/cart.spec.ts`.
6. Casos nuevos de jsdom para SweetAlert (espera de 20 ms tras cerrar el diálogo)
   y configuración de Vitest para excluir `e2e/**` y `server/**`.
7. CI añadió el job E2E con caché de Chromium y subida de artefactos en fallo.

## 14. Mejoras visuales y de experiencia posteriores

### Radio y cabecera

- Se retiraron la síntesis de voz, Piper, `SpeakerToggle` y
  `@diffusionstudio/vits-web`; los efectos `.mp3` se mantuvieron.
- Se añadió `RadioPlayer` en la cabecera con K-DST (GTA San Andreas), stream
  público de Zeno.FM, sin autoplay, con volumen persistido y reproducción
  continua entre rutas mediante un singleton fuera de React.
- Se alineó la marca a la izquierda, se eliminó el conmutador ES/EN del header y
  el selector de idioma pasó a `/preferencias`.
- Se añadió la animación de escritura/borrado del logo «ALURA_GEEK» con cursor
  cian, `aria-label` para accesibilidad y adaptación a 320 px.

### Portada y administración

- La portada se reorganizó en secciones: hero con producto reciente, anclas,
  catálogo con buscador y paginación, aside con producto sorpresa y ventajas.
- Se mantuvo la paginación en una fila en móvil.
- `/admin` pasó a mostrar los productos en una tabla de una sola vista con
  miniatura, nombre, precio, stock editable con `+`/`-` y acciones.
- La portada oculta «MIS PRODUCTOS» y el stock; «En stock» solo existe en
  `/admin` y muestra la suma real de unidades.
- El alta de producto pide stock inicial y la API valida duplicados de nombre e
  imagen con `409 product_name_exists` / `409 product_image_exists`.
- Se pulieron los botones de stock y acciones para el tema claro.

### Tema, superficies y neón

- Se unificaron superficies claro/oscuro en `src/styles/polish.css` con tokens
  de color, borde, sombra, radio y foco.
- Se rediseñó el carrito con cabecera, miniaturas, contador de unidades y
  resumen; después se llevó a un estilo consola con líneas numeradas, barra de
  cantidad, resumen tipo recibo e insignia «Modo prueba».
- Se aplicó un acabado neón coherente en portada, carrito, administración,
  pedidos, 404 y modales: degradados violeta→rosa→cian, halos y contrastes
  revisados en claro/oscuro y escritorio/móvil.
- Se revisó que no hubiera desbordes horizontales ni texto por debajo de 4.5:1
  en las rutas auditadas.

### Modales, diálogos, lightbox y logo

- `UpdateProductModal` se rediseñó como panel consola con borde degradado,
  rejilla, vista previa, campos y pie; bloquea scroll, enfoca el primer campo,
  cierra con Escape o fondo y restaura foco.
- Se sustituyó `window.confirm` por confirmaciones SweetAlert2 (`confirmDiscard`,
  `confirmDelete`); los diálogos y toasts heredan el tema neón.
- El lightbox ganó marco neón, antetítulo, nombre del producto y pista de cierre.
- Se añadieron claves i18n nuevas y pruebas para modal, lightbox y alertas.

### Sincronización del carrito tras pagar

1. Se detectó una carrera al volver de Stripe: la carga inicial del carrito
   podía terminar después de la confirmación del pago y dejar artículos ya
   vaciados en la API visibles en Zustand.
2. `cartStore` añadió `refresh()`, que consulta siempre `GET /api/cart`,
   descarta respuestas antiguas con un contador de secuencia y hace que las
   mutaciones invaliden cargas en vuelo.
3. `OrderPage` llama a `refresh()` cuando el pedido queda `paid`; nunca vacía en
   local para no borrar artículos nuevos al abrir un pedido antiguo.
4. Se añadieron pruebas del store y de `OrderPage`, y un escenario E2E que
   comprueba que el contador desaparece y `/carrito` queda vacío sin recargar.

## 15. Cierre operativo y documentación

1. Se creó `server/src/services/legacyIndexes.ts` y el script
   `npm run db:drop-legacy-indexes` para detectar y borrar los índices
   obsoletos `githubId_1` y `facebookId_1` de `users`, de forma idempotente y
   con `--dry-run`.
2. Se añadieron pruebas en `server/tests/legacyIndexes.test.ts` y se actualizó
   la documentación; API pasó a 164 tests en 15 archivos.
3. Se ejecutó la limpieza contra Atlas: ambos índices eliminados; una segunda
   pasada en simulación confirmó que no quedaban obsoletos.
4. Se rotó la contraseña del usuario de MongoDB Atlas y se actualizó
   `MONGODB_URI` en Render; `npm run smoke:prod` confirmó `db: connected`, 24
   productos, OAuth Google/Yahoo, proxy `/api` y SPA.
5. Se probó el consentimiento real en producción con Google y Yahoo usando
   cuentas ya creadas: inicio de sesión correcto con ambos proveedores.
6. **Yahoo:** se intentó rotar `YAHOO_CLIENT_SECRET`, pero YDN no ofrece opción
   de regeneración y la eliminación de la app no completa. Se documentó como
   riesgo residual aceptado, con mitigaciones existentes (callback fijado a
   Render, `state` ligado a cookie y PKCE S256) y alternativas si se retoma:
   crear app nueva y actualizar Render (y `yahooId` en Atlas si cambia el `sub`)
   o retirar `YAHOO_*` para ocultar Yahoo.
7. Se actualizaron `docs/PROGRESS.md`, `docs/DECISIONS.md` y `README.md` con el
   estado final, scripts nuevos, conteos y pendientes operativos.
8. Se añadieron los documentos [`PROYECTO.md`](PROYECTO.md) y este
   `SESION_PASO_A_PASO.md`.

## 16. Verificación final

| Comprobación | Resultado |
|---|---|
| `npm run check` (frontend) | Lint, tipos y **219 tests en 35 archivos** OK |
| `npm run check:api` | Tipos y **164 tests en 15 archivos** OK |
| `npm run build` / `npm run build:api` | Builds OK |
| `npm run test:e2e` | **8/8** escenarios Playwright OK |
| `npm run lint:openapi` | Contrato OpenAPI válido |
| `npm run smoke:prod -- https://alurageek-react.vercel.app` | `db: connected`, 24 productos, `oauth: google, yahoo`, proxy `/api` y SPA OK |
| GitHub Actions | Jobs de frontend, API y E2E en verde |
| Árbol de trabajo | Limpio, `main` sincronizado con `origin/main` |

## 17. Hitos de commits

| Commit | Hito |
|---|---|
| `1252eec` | Base inicial antes de tests, TypeScript y reestructuración |
| `a2c046d` | Migración a TypeScript |
| `3fb6c92` | Reorganización por features y alias `@` |
| `5a05874` | Esqueleto Express + healthcheck + Mongo |
| `76f5690` | Modelo de producto, seed y lectura paginada |
| `33efb30` | Frontend leyendo productos con TanStack Query |
| `b12adb1` | Registro, login y sesión con argon2id |
| `4f47252` | CSRF por origen, rate limit, bloqueo y logout global |
| `a01eb20` | Router, sesión y formularios de auth |
| `3c25c88` | OAuth Google/GitHub con state, PKCE y vinculación |
| `ae1b0f3` | Botones OAuth en login y registro |
| `1ddbc0a` | Reemplazo de Facebook por Yahoo |
| `4196b86` | Jerarquía de roles y panel admin |
| `2a69e29` | i18n español/inglés |
| `ddffc2e` | Tema y preferencias |
| `7e8fca2` | API del carrito |
| `a7b1171` | Página de carrito y contador en header |
| `2015a1b` | Checkout, confirmación de pago e historial de pedidos |
| `4699366` | CSP, cabeceras de seguridad y OpenAPI |
| `d71cde8` | Verificación de email con tokens de un solo uso |
| `3b40d33` | Radio K-DST en la cabecera |
| `da79efc` | Tabla de productos en administración |
| `77ec297` | Rediseño neón de portada y carrito |
| `162bc63` | Rediseño de modales, diálogos y visor |
| `e8249af` | Marca animada en la cabecera |
| `bac445b` | Carrito sincronizado tras pagar |
| `c54cafd` | Cobertura E2E con Playwright |
| `fc4169a` | Limpieza idempotente de índices OAuth heredados |
| `7613ece` | Documentación del estado operativo final |
