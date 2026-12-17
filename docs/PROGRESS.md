# Progreso

Estado del desarrollo por bloques. Leer junto a `docs/DECISIONS.md`.

## Estado actual

- Bloques 0 a 18 completados, incluido el 18d (E2E con Playwright).
- Frontend desplegado en https://alurageek-react.vercel.app y API en
  https://alurageek-api-alejandro.onrender.com.
- Auth backend listo: registro, login, logout, `logout-all`, `me`, argon2id,
  sesión opaca, CSRF por origen, rate limit y bloqueo progresivo.
- Roles `user` (cliente), `admin` y `superadmin` con jerarquía acumulativa;
  escrituras del catálogo y panel de administración protegidos por rol.
- OAuth listo de punta a punta: backend con `state` de un solo uso, PKCE en
  Google, email verificado y vinculación segura; botones en login/registro que
  solo aparecen si el proveedor está configurado.
- Frontend con React Router: `/`, `/login`, `/register`, `/cuenta`,
  `/carrito`, `/admin`, `/admin/usuarios` y 404; sesión con `GET /api/auth/me`,
  rutas privadas y navegación de cuenta.
- La portada es un catálogo con botón de añadir al carrito; el CRUD vive en
  `/admin`.
- La portada oculta el título «MIS PRODUCTOS» y todo dato de stock. «En stock»
  solo existe en `/admin`: muestra la suma de unidades del catálogo y se
  actualiza al crear un producto y al usar los botones `+`/`-` de cada tarjeta.
- El header agrupa la cuenta en un menú desplegable (Mi cuenta, Ajustes,
  Administración/Usuarios según rol y Salir). Tras el login, admin y superadmin
  aterrizan en `/admin` y el cliente en la portada.
- `/admin` esconde el alta tras «Agregar producto» y muestra el catálogo en una
  tabla (miniatura, nombre, precio, stock y acciones) para que sea más fácil
  comparar productos. La edición, el borrado y el ajuste de stock con `+`/`-`
  viven en cada fila. El alta pide la cantidad inicial de unidades. Con 3
  unidades o menos el stock se resalta en rojo.
- La API rechaza con `409 product_name_exists` / `product_image_exists` los
  nombres (sin distinguir mayúsculas) o las imágenes repetidas.
- La app lee y escribe productos únicamente contra la API Express.
- `json-server`, mockAPI y el despliegue a GitHub Pages se retiraron del proyecto.
- Los campos de producto son `name`, `priceCents`, `imageUrl` y `stock`; el
  formulario de alta pide la cantidad inicial y la edición normal no la toca.
- La portada se divide en secciones al estilo de una tienda: hero con el
  producto destacado, barra de anclas, catálogo con buscador y columna lateral
  (producto sorpresa y ventajas). Sin categorías ni valoraciones inventadas.
- La cabecera incluye un reproductor de radio (K-DST, GTA San Andreas) que sigue
  sonando al navegar; la voz sintetizada y Piper se retiraron.
- Lightbox y botón "Limpiar" ya están implementados y commiteados.
- Interfaz bilingüe español/inglés con diccionarios tipados; el selector de
  idioma vive en `/preferencias` y la preferencia se persiste en `localStorage`.
- Preferencias de idioma, tema (sistema, claro u oscuro) y productos por página
  (6, 12 o 24) en `/preferencias`, persistidas en `localStorage`.
- Carrito backend por usuario en Mongo: fusión de líneas, stock validado y
  totales calculados en la API desde el precio actual del producto.
- Carrito frontend con Zustand: contador en el header, página `/carrito`,
  cantidades, avisos de stock y errores traducidos.
- Acabado visual unificado en `src/styles/polish.css` (tokens de superficie,
  sombra y foco para claro/oscuro) y carrito rediseñado con resumen y ventajas.
- La API vive en `server/` (Express 5 + TS) con healthcheck, conexión a Mongo y CRUD de productos.

## Bloques

- [x] 0. Base: commits, CI y documentación
- [x] 1. API: esqueleto Express + TS, healthcheck, entorno y conexión a Mongo
- [x] 2. Productos: modelo, seed, lectura con paginación y búsqueda
- [x] 3. Productos: creación, edición, borrado y errores
- [x] 4. Frontend: cliente API y lectura con TanStack Query
- [x] 5. Frontend: escritura contra la API y retirada de json-server/mock
- [x] 6. Despliegue: Atlas + Render + proxy en Vercel
- [x] 7. Auth: usuarios, registro, login y sesión
- [x] 8. Auth: CSRF, rate limit, bloqueo y revocación
- [x] 9. Frontend: router, sesión, login y rutas protegidas
- [x] 10. OAuth: Google y Yahoo
- [x] 11. OAuth frontend
- [x] 12. Roles y panel admin
- [x] 13. i18n es/en
- [x] 14. Tema y preferencias (tema, productos por página)
- [x] 15. Carrito backend (stock, totales, fusión)
- [x] 16. Carrito frontend
- [x] 17. Órdenes y Stripe test
- [x] 18. Endurecer y documentar
  - [x] 18a. CSP y cabeceras de seguridad
  - [x] 18b. OpenAPI y validación en CI
  - [x] 18c. Verificación de email
  - [x] 18d. E2E con Playwright

## Siguiente paso

El plan de bloques está completo y no hay tareas de desarrollo pendientes. La
rotación de la URI de Atlas ya se hizo y el consentimiento real de Google y
Yahoo está probado en producción. La rotación del secreto de Yahoo queda
aplazada porque YDN no ofrece regenerarlo y falla al borrar la app; ver
«Estado operativo final». Yahoo en local no se prueba porque su app solo admite
el callback de producción.

## Estado operativo final (2026-12-16)

- Contraseña de MongoDB Atlas rotada y `MONGODB_URI` actualizada en Render.
  `npm run smoke:prod` confirma `db: connected`, 24 productos, proxy `/api` y
  SPA funcionando.
- Consentimiento real probado en producción: se inició sesión correctamente con
  Google y con Yahoo usando cuentas ya creadas.
- Secreto de Yahoo: YDN no muestra opción de regenerarlo y la eliminación de la
  app no se completa; se deja como riesgo residual aceptado. Mitigaciones ya
  presentes: callback fijado a Render, `state` ligado a cookie y PKCE S256.
  Si se retoma, la vía es crear una app nueva y actualizar `YAHOO_CLIENT_ID` y
  `YAHOO_CLIENT_SECRET` en Render (podría requerir ajustar `yahooId` de la
  cuenta existente en Atlas), o retirar `YAHOO_*` para ocultar Yahoo.
- Yahoo en local sigue sin probarse porque la app actual solo admite el callback
  de producción.

## Limpieza de índices OAuth heredados (2026-12-16)

- `server/src/services/legacyIndexes.ts` detecta y borra `githubId_1` y
  `facebookId_1` de `users` sin tocar el resto de índices; si la colección no
  existe devuelve listas vacías y es idempotente.
- Script `npm run db:drop-legacy-indexes` (con `--dry-run` para simular).
- Ejecutado contra Atlas: `githubId_1` y `facebookId_1` eliminados; una segunda
  pasada en simulación confirma que no quedan índices obsoletos.
- Tests: API 164 en 15 archivos (`server/tests/legacyIndexes.test.ts`).

## Radio de la cabecera (2026-12-13)

- El header monta `RadioPlayer`: play/pausa, nombre de la emisora y un panel con
  estado, volumen y enlace a Zeno.FM. No arranca solo.
- `useRadio` es un singleton con `HTMLAudioElement`; la música sigue al cambiar
  de ruta porque el elemento vive fuera de React.
- Solo hay una emisora (K-DST, GTA San Andreas): `stream.zeno.fm/tk2wnlyanpstv`.
  Si Zeno la mueve, se cambia en `src/shared/radio/stations.ts`.
- El volumen se guarda en `alurageek_radio_volume`; el estado de reproducción no,
  para respetar el bloqueo de autoplay.
- Se eliminaron la síntesis de voz, Piper, `SpeakerToggle` y la dependencia
  `@diffusionstudio/vits-web`; los efectos `.mp3` de las acciones se mantienen.

## Vista de tabla en administración (2026-12-14)

- `/admin` muestra los productos en una tabla de una sola vista (miniatura,
  nombre, precio, stock con `+`/`-` y acciones de editar/borrar). La portada
  pública sigue usando tarjetas; `ProductsSection` elige el layout con la prop
  `layout`.
- La tabla ocupa el ancho del panel en escritorio y hace scroll horizontal
  dentro de su contenedor en móvil, sin desbordar la página.
- En tema claro se ajustaron los botones de stock y de acciones, que heredaban
  colores pensados para el fondo oscuro y quedaban casi invisibles.

## Carrito sincronizado tras pagar (2026-12-15)

- Al volver de Stripe se recarga la app y la carga inicial del carrito podía
  terminar antes que la confirmación del pago, dejando en Zustand los artículos
  que la API ya había vaciado. El header y `/carrito` seguían mostrándolos
  hasta recargar a mano.
- `cartStore` gana `refresh()`, que consulta siempre el carrito canónico y
  descarta respuestas antiguas mediante un contador de peticiones. Las
  mutaciones también invalidan cargas en vuelo.
- `OrderPage` llama a `refresh()` cuando el pedido queda pagado, tanto al
  confirmar la sesión como al consultar un pedido ya pagado. Cancelar o no
  completar el pago no toca el carrito. Se refresca con `GET` (nunca vaciando
  en local) para no borrar artículos nuevos al abrir un pedido antiguo.
- Pruebas nuevas del store y de `OrderPage`: el carrito queda vacío tras un
  pago y no se consulta en pedidos pendientes o cancelados.

## Marca animada en la cabecera (2026-12-15)

- «ALURA_GEEK» se escribe y se borra en bucle, carácter a carácter, con una
  pausa al completarse y un cursor cian parpadeante. El texto vive en un
  pseudo-elemento y el `<h1>` conserva `aria-label`, así que el lector de
  pantalla sigue anunciando la marca completa.
- El cursor mantiene el ancho de la línea sin saltos y, con
  `prefers-reduced-motion`, la animación se detiene con la marca completa.
- En pantallas de 320 px el tamaño baja a `0.8rem` para no provocar scroll
  horizontal junto a los corazones.

## Modales, diálogos y visor (2026-12-15)

- El modal de edición pasa a un panel centrado tipo consola: borde degradado
  violeta→rosa→cian, rejilla tenue, antetítulo con pulso, descripción, vista
  previa con nombre y precio, campos y pie con «Cancelar»/«Actualizar».
- El modal bloquea el scroll del fondo, enfoca el primer campo, cierra con
  Escape o clic en el fondo y restaura el foco al salir. Descartar cambios pide
  confirmación con SweetAlert en lugar de `window.confirm`.
- SweetAlert2 hereda el lenguaje neón: fondo con degradado y filo luminoso,
  iconos cian/rosa/ámbar, botones tipo píldora y aviso toast con barra de
  progreso. El tema claro usa superficies blancas con los mismos acentos.
- El visor de imagen gana marco neón, antetítulo, nombre del producto y pista
  de cierre; en móvil la vista previa del modal se compacta en una fila.
- Nuevas claves `modal.eyebrow`, `modal.text`, `modal.preview`, `modal.saving`,
  `modal.discardTitle`, `modal.discardConfirm`, `lightbox.eyebrow` y
  `lightbox.hint`. Cuatro pruebas nuevas cubren el modal (217 en total).

## Rediseño neón y carrito consola (2026-12-15)

- La capa `polish.css` sube el contraste neón: halos fijos sobre el fondo,
  cabecera con línea luminosa, hero con doble halo cian/magenta, navegación y
  tarjetas con bordes de neón, y botones con degradado violeta→rosa y
  resplandor. El tema claro usa los mismos acentos con tintes más suaves.
- El carrito se replantea como consola: marco con degradado, rejilla tenue,
  líneas numeradas (`01`, `02`…), barra de cantidad cian y resumen tipo recibo
  con insignia «Modo prueba», total en degradado y código de barras decorativo.
- El panel de administración recibe título con degradado y tabla coronada por
  una línea rosa; el estado vacío del carrito y la 404 usan el mismo lenguaje.
- Nuevas claves i18n `cart.selection`, `cart.live` y `cart.testBadge`; «LIVE»
  también se traduce. El aviso de stock se compacta para caber en una línea.
- Verificado en claro/oscuro y escritorio/móvil: sin desbordes horizontales y
  sin texto por debajo de 4.5:1 en las rutas auditadas.

## Acabado visual y carrito (2026-12-14)

- `src/styles/polish.css` se importa al final y centraliza tokens de superficie,
  borde, sombra, radio y foco para claro/oscuro. Ajusta cabecera, pie, tarjetas,
  formularios, pedidos, administración y 404 sin tocar la lógica.
- El carrito pasa a una composición más cuidada: cabecera con icono, línea con
  miniatura y contador de unidades, «Quitar» bajo el precio, total de línea
  etiquetado y resumen con ventajas y aviso de pago de prueba.
- Contadores con singular real: `itemCountKey` elige `1 unidad` / `N unidades`
  (y su equivalente en inglés).
- Contraste revisado en claro: precio de la tarjeta, correo del header, menú de
  cuenta (ahora superficie clara), aviso de stock y botones con degradado.
- 404 con código degradado, icono y CTA; las cabeceras de pedido se apilan.

## Notas del bloque 18 (18a–18d)

- El frontend aplica CSP desde `vercel.json`: `default-src 'self'`, sin
  `'unsafe-eval'` ni `'wasm-unsafe-eval'`; permite Google Fonts, Font Awesome y
  Lordicon. `media-src` autoriza el stream de la radio (`stream.zeno.fm` y
  `*.surfernetwork.com`). Al retirar Piper desaparecieron los CDN de HuggingFace,
  `worker-src` y `blob:` en scripts.
- El script que aplica el tema antes del primer pintado salió del `index.html`
  a `public/theme-init.js`; así no hace falta `'unsafe-inline'` en scripts.
  Los estilos sí permiten `'unsafe-inline'` porque React los usa a diario.
- La API usa Helmet con CSP `default-src 'none'`, `frame-ancestors 'none'`,
  `form-action 'none'` y `Referrer-Policy: no-referrer`. Los tests de
  `server/tests/headers.test.ts` fijan estas cabeceras, incluidos los 404.
- `docs/openapi.yaml` documenta las 30 operaciones con esquemas, cookies y
  códigos de error. `docs/redocly.yaml` desactiva solo las reglas que no
  aplican (servidores locales, OAuth 302, health sin 4XX).
- `npm run lint:openapi` valida el contrato con Redocly y CI lo ejecuta.
- CI instala además las dependencias de la raíz porque `shared/*.ts` resuelve
  `zod` allí. El test del carrito espera 20 ms tras cerrar SweetAlert para que
  su temporizador de apertura no toque `window` cuando jsdom ya se destruyó.

### Verificación de email (18c)

- `User` guarda `emailVerifiedAt`, el hash del token, su caducidad (24 h) y la
  fecha del último envío; los tres campos del token usan `select: false`.
- El registro crea la cuenta sin verificar y envía el enlace si hay proveedor;
  un fallo de correo no rompe el alta. La respuesta sigue siendo la misma para
  email nuevo y existente.
- `POST /api/auth/verify-email` consume el token una sola vez y devuelve el
  usuario actualizado; token inválido y caducado comparten `400 invalid_token`.
- `POST /api/auth/resend-verification` exige sesión, espera 60 s, invalida el
  token anterior y responde `503 email_not_configured` sin proveedor.
- El envío usa Resend por HTTP (`services/mailer.ts`), inyectable en tests. Sin
  `RESEND_API_KEY`, en desarrollo el enlace se escribe en la consola y en
  producción no se registra.
- OAuth marca la cuenta como verificada porque el proveedor ya confirmó el
  email. Una cuenta local solo se vincula si su email está verificado.
- Frontend: `/verificar-email` envía el token por POST, lo borra de la URL y
  muestra el resultado; "Mi cuenta" muestra el estado y permite reenviar.

### E2E con Playwright (18d)

- `playwright.config.ts` levanta dos servidores: la API falsa de
  `e2e/mock-api.mjs` en `:4000` y Vite en `:5173`, reutilizando el proxy `/api`
  habitual. No hacen falta Mongo, Stripe ni red.
- La API falsa implementa sesión, catálogo, carrito, pedidos y confirmación. El
  checkout devuelve la URL real `/pedido/:id?session_id=...`, así el navegador
  recorre el mismo camino que al volver de Stripe, incluida la carrera entre la
  carga inicial del carrito y la confirmación del pago.
- Ocho escenarios en `e2e/`: portada sin datos de administración, buscador,
  preferencias persistentes, guardas de rol, administrador en `/admin`, cliente
  sin acceso al panel, compra que vacía el carrito sin recargar y cancelación
  que lo conserva.
- `workers: 1` y un `POST /api/__test/reset` al inicio de cada prueba mantienen
  el estado aislado. CI instala Chromium con `--with-deps`, cachea los
  navegadores y sube el informe si algo falla.
- Vitest excluye `e2e/**`; los specs de Playwright se ejecutan solo con
  `npm run test:e2e`.

## Notas del bloque 17

- Modelo `Order` en `server/src/models/order.ts`: `userId`, `status`
  (`pending`/`paid`/`cancelled`), líneas con snapshot, totales, `currency`,
  `stripeSessionId` y `paidAt`. Índice `{ userId: 1, createdAt: -1, _id: -1 }`.
- Los endpoints viven en `/api/orders` con `requireRole('user')`:
  - `POST /` → revalida el carrito y crea la sesión de Stripe Checkout.
  - `GET /` → últimos 50 pedidos del usuario, del más nuevo al más antiguo.
  - `GET /:id` → detalle; 404 si el pedido es de otra cuenta.
  - `POST /:id/confirm` → verifica la sesión de Stripe, descuenta stock y vacía
    el carrito. Idempotente: repetirlo no descuenta dos veces.
  - `POST /:id/cancel` → cancela un pedido pendiente; un pedido pagado da 409.
- El pedido congela nombre, imagen y precio en el momento de la compra; si el
  producto cambia después, el pedido conserva lo comprado.
- `services/payments.ts` define `PaymentGateway` para desacoplar Stripe y poder
  inyectar una pasarela falsa en los tests. En producción usa el SDK oficial y
  exige una clave `sk_test_`. Sin `STRIPE_SECRET_KEY` el checkout responde 503
  `payments_not_configured` y el resto de la app sigue funcionando.
- El frontend añade `src/features/orders/`:
  - `api/ordersApi.ts` y `lib/orderErrors.ts` (traducción de errores).
  - `pages/OrdersPage.tsx` (historial) y `pages/OrderPage.tsx` (detalle y
    confirmación al volver de Stripe con `?session_id` o `?cancelled=1`).
  - Rutas `/pedidos` y `/pedido/:id` bajo `RequireAuth`; enlace desde la cuenta.
- El botón “Finalizar compra” del carrito llama a `POST /api/orders` y navega a
  la URL de Stripe. La nota de la UI avisa de que el pago es de prueba.
- Errores: `cart_empty`, `insufficient_stock` (con `productId` y `available`),
  `payments_not_configured`, `payment_failed`, `payment_not_completed`,
  `payment_mismatch`, `payment_not_started`, `order_cancelled`, `order_paid` y
  `order_not_found`.
- Tests nuevos: `server/tests/orders.test.ts` (18 casos con pasarela falsa,
  incluida la confirmación simultánea) y
  `src/features/orders/{lib,pages}/*.test.*` (7 casos) más un caso de checkout en
  `CartPage.test.tsx`. API: 141 tests en 12 archivos. Frontend: 185 tests en 31
  archivos. Lint, typecheck y builds OK.

## Notas del bloque 16

- El estado vive en `src/features/cart/`:
  - `api/cartApi.ts` → llamadas a `/api/cart`.
  - `store/cartStore.ts` → Zustand: `cart`, `isLoading`, `isMutating`, `ready`
    y acciones que devuelven el error para que la UI decida qué mostrar.
  - `lib/cartErrors.ts` → traduce los códigos de la API a mensajes i18n.
  - `lib/alerts.ts` → toasts, errores y confirmación de vaciado con SweetAlert.
  - `components/CartSessionSync.tsx` → carga el carrito al entrar y lo limpia al
    salir; se monta en `MainLayout`.
  - `pages/CartPage.tsx` → lista, cantidades, avisos y resumen.
- La API sigue siendo la fuente de verdad. Cada mutación devuelve el carrito
  completo y el store lo reemplaza; no se calculan totales en el cliente.
- `POST /api/cart/items` se dispara desde la tarjeta del catálogo. Si no hay
  sesión, se navega a `/login` con la ruta actual en `state.from`.
- Contador del header: `totalItems` del store, visible solo con sesión iniciada
  y con `aria-label` “Carrito, N unidades”.
- El botón `+` se desactiva al llegar al stock o a 99 unidades. Si el stock baja
  después de añadir, la línea muestra un aviso y el `+` queda bloqueado.
- `PATCH` con `quantity: 0` se usa al bajar de 1; el botón de papelera elimina
  la línea directamente. Vaciar el carrito pide confirmación.
- Tests: `cartErrors.test.ts` (mapeo de errores), `CartPage.test.tsx` (vacío,
  líneas, PATCH, DELETE, stock, reintento, vaciado y sesión caducada) y casos
  nuevos en `Header.test.tsx` y `ProductCard.test.tsx`. Frontend: 171 tests en
  28 archivos; lint, typecheck y build OK. `setup.ts` incluye un `matchMedia`
  mínimo para SweetAlert.

## Notas del bloque 15

- Modelo `Cart` en `server/src/models/cart.ts`: un documento por usuario
  (`userId` único) con líneas `{ productId, quantity }` sin `_id` propio.
  Cantidad entre 1 y 99.
- Endpoints bajo `/api/cart` (`requireRole('user')`):
  - `GET /` → carrito completo o vacío.
  - `POST /items` → añade o fusiona; `quantity` opcional (1 por defecto).
  - `PATCH /items/:productId` → fija la cantidad; `0` elimina la línea.
  - `DELETE /items/:productId` → elimina una línea.
  - `DELETE /` → vacía el carrito.
- La API nunca acepta precios ni totales del cliente. `services/cart.ts`
  hidrata las líneas con el producto actual y calcula `lineTotalCents`,
  `totalItems` y `totalPriceCents`.
- Errores: `404 product_not_found` / `not_in_cart`, `400 invalid_body` /
  `invalid_id`, `409 insufficient_stock` (con `available`) y
  `409 quantity_limit` (con `max: 99`).
- Las líneas de productos borrados se eliminan al leer; si el stock baja, la
  línea se conserva con `inStock: false` y el checkout deberá revalidarla.
- El carrito se crea en la primera escritura mediante un upsert atómico, así
  dos peticiones simultáneas no generan duplicados.
- Tests: `server/tests/cart.test.ts` con 23 casos (auth, fusión, stock, totales,
  precios actuales, aislamiento entre cuentas y limpieza). API: 122 en 11
  archivos; typecheck y tests OK.

## Notas del bloque 14

- Preferencias propias en `src/shared/preferences/`, sin dependencias:
  `preferences.ts` (tipos, valores por defecto, saneado y persistencia),
  `PreferencesContext`, `PreferencesProvider` y `usePreferences`.
- Se guardan juntas en `localStorage` (`alurageek_prefs`) como JSON. Un valor
  corrupto o desconocido se descarta y cae en los valores por defecto.
- Tema `system` (sigue `prefers-color-scheme`), `light` o `dark`. El provider
  escribe `data-theme` y `color-scheme` en `<html>` y escucha cambios del
  sistema cuando el tema es `system`.
- `index.html` incluye un script mínimo que aplica el tema antes del primer
  pintado para evitar el destello oscuro; debe mantenerse sincronizado con
  `PREFERENCES_STORAGE_KEY`.
- Página `/preferencias` con radios accesibles y guardado automático. Enlace
  “Ajustes” en el header, visible sin sesión.
- Catálogo: `useProducts` usa `itemsPerPage` en la query y vuelve a la página 1
  al cambiarlo (ajuste durante el render, sin efecto). Opciones: 6, 12 y 24;
  6 sigue siendo el valor por defecto.
- Tema claro: estilos en `src/styles/preferences.css`, importado al final para
  sobrescribir el tema oscuro original. Se mantienen las imágenes y el lightbox
  oscuro.
- Tests: `preferences.test.ts`, `PreferencesPage.test.tsx` y un caso nuevo en
  `useProducts.test.tsx`. Frontend 153 en 26 archivos; lint, tipos y build OK.

## Notas del bloque 13

- i18n propia, sin `react-i18next`: `src/shared/i18n/` con `es.ts` como fuente de
  claves y `en.ts` tipado como `Record<TranslationKey, string>`, así TypeScript
  avisa si falta una traducción.
- `translate(language, key, vars)` interpola `{name}`; `localeOf()` devuelve `es`
  o `en-US` para precios y fechas con `Intl`.
- `I18nProvider` detecta el idioma en este orden: `localStorage`
  (`alurageek_lang`), navegador (inglés → `en`), español como fallback. Cambia
  `<html lang>` y `document.title`.
- `useI18n()` expone `language`, `locale`, `setLanguage` y `t`. El provider se
  monta en `main.tsx`, `renderWithProviders` y los tests fijan español.
- El selector de idioma (radios Español/English) vive en `/preferencias`. Todos
  los textos visibles, `aria-label`, placeholders y alertas usan claves.
- Validación y errores: `fieldErrorsOf` ya no muestra `issue.message`; elige la
  clave por campo/código. La API sigue devolviendo códigos y el frontend traduce
  `authErrorMessage`/`oauthErrorMessage`.
- Voz: entonces el modelo natural solo existía en español y en inglés se
  ocultaba el altavoz. Desde 2026-12-13 la voz se sustituyó por la radio de la
  cabecera; los avisos de éxito/error siguen traduciéndose.
- Tests: API 99 en 10 archivos; frontend 142 en 24. Lint, tipos y builds OK.

## Notas del bloque 12

- Roles finales: `user` (etiqueta “Cliente”), `admin` y `superadmin`, con
  jerarquía acumulativa (`superadmin` puede todo lo de `admin`, y `admin` todo
  lo de `user`). Las cuentas existentes conservan su rol.
- El registro y OAuth crean siempre `user`; ningún body puede imponer un rol.
- Rutas:
  - `GET /api/products` y `GET /api/products/:id`: públicas, solo lectura.
  - `POST/PUT/PATCH/DELETE /api/admin/products`: `admin` o superior.
  - `GET /api/admin/users`: `admin` o superior.
  - `PATCH /api/admin/users/:id/role`: solo `superadmin`.
- `requireRole(minimum)` lee la cookie, busca la sesión y el usuario, y responde
  `401 unauthorized` sin sesión o `403 forbidden` con rango insuficiente. El rol
  se consulta en cada petición, así que los cambios se aplican al momento.
- No hay endpoint oculto de administración ni bootstrap público. El primer
  superadmin se crea con `npm run role:set -- --email ... --role superadmin`.
- La API impide degradar al último superadmin (`409 last_superadmin`). También
  se permite que un superadmin se degrade a sí mismo si queda otro.
- Frontend:
  - `RequireRole` reutiliza `useSession`; sin sesión redirige a `/login` con
    `state.from` y con rol insuficiente muestra una pantalla 403.
  - `/admin` reutiliza el formulario, la lista y el modal existentes; `/admin/usuarios`
    lista cuentas y permite cambiar roles (la fila propia queda deshabilitada).
  - `LoginPage` vuelve a la ruta de origen solo si el rol puede verla; un cliente
    que intentó `/admin` termina en `/`.
  - La portada dejó de mostrar el formulario y los botones de edición/borrado.
- Tests: API 99 en 10 archivos; frontend 126 en 22. Lint, tipos y builds OK.
- Producción: para promover la cuenta propia hay que ejecutar `role:set` con la
  `MONGODB_URI` de Atlas (whitelist de IP) o editar `role` en Atlas.

## Revisión: MongoDB local de desarrollo (2026-12-09)

- `npm start` arranca un MongoDB local con `mongodb-memory-server` (sin instalar
  nada) y datos persistentes en `server/.data/mongo`.
- El binario se reutiliza desde `server/.cache/mongodb-binaries`, la misma caché
  de los tests.
- La API reintenta la conexión 3 veces en desarrollo para tolerar el arranque
  lento de Mongo; en producción sigue con un solo intento.
- `server/.env` local apunta a `mongodb://127.0.0.1:27017/alurageek`; la URI de
  Atlas queda comentada para poder volver a ella.
- `npm run seed:api` cargó los 21 productos en la base local.

## Revisión: proveedores OAuth (GitHub → Facebook → Yahoo)

- Google se mantuvo siempre. GitHub se retiró y Facebook se probó brevemente,
  pero la cuenta de Facebook del usuario quedó bloqueada. Yahoo es la
  alternativa elegida: OIDC estándar, gratuito y con PKCE.
- Backend final: `YAHOO_CLIENT_ID/SECRET`, `yahooId` en `User`, authorize en
  `api.login.yahoo.com/oauth2/request_auth`, token POST en `/oauth2/get_token` y
  perfil OIDC en `/openid/v1/userinfo`.
- Yahoo exige `nonce` además de `state`, soporta PKCE S256 y devuelve
  `email_verified`; comparte la lectura de perfil con Google.
- En YDN se configura un *callback domain*. Si solo admite uno por app, harán
  falta dos apps (local y producción). Si rechaza `localhost`, Yahoo se deja
  solo en producción (sin `YAHOO_*` en local).
- Sin credenciales ni cuentas de GitHub/Facebook que migrar. Los índices
  obsoletos `githubId_1` y `facebookId_1` se borraron de Atlas el 2026-12-16
  con `npm run db:drop-legacy-indexes`. `yahooId_1` lo crea `User.init()` al
  arrancar.
- Frontend: botón de Yahoo y tests actualizados.
- Tests: API 96 en 9 archivos; frontend 112 en 19. Lint, tipos y builds OK.

## Notas del bloque 11

- `OAuthButtons` consulta `GET /api/auth/oauth/providers` con TanStack Query
  (`['auth', 'oauth-providers']`, `staleTime` 5 min) y solo pinta los
  proveedores configurados. Si falla la consulta o la lista está vacía, no
  muestra nada y el login con contraseña sigue funcionando.
- `lib/oauth.ts` construye `/api/auth/oauth/{provider}?redirect=...` y navega con
  `window.location.assign`; OAuth necesita salir de la SPA, no un `fetch`.
  `redirect` se codifica y el backend lo valida otra vez.
- Botones en `/login` y `/register`; en login se conserva la ruta de origen
  (`destination`), en registro se vuelve a `/cuenta`.
- Los errores del callback (`/login?oauth=error&reason=...`) se traducen en
  `lib/errors.ts` a mensajes claros; un motivo desconocido usa un texto genérico.
- Estilos en `src/styles/auth.css` (`.auth-oauth`, `.auth-divider`), con foco
  visible y sin depender de iconos que no carguen.
- El esquema de `/providers` se valida con Zod en el frontend
  (`oauthProvidersResponseSchema` en `shared/auth.ts`).
- Tests del frontend: 112 en 19 archivos (16 nuevos: botones, URL de inicio,
  mensajes de error y páginas). Lint, tipos y build correctos.
- Verificado en producción el 2026-12-09: el bundle desplegado incluye los
  botones y la consulta a `/providers`; smoke OK. Como la API sigue sin
  credenciales, `providers: []` y los botones no se muestran (comportamiento
  esperado).

## Notas del bloque 10

- Endpoints:
  - `GET /api/auth/oauth/providers`: lista solo los proveedores configurados.
  - `GET /api/auth/oauth/:provider`: crea el `state` y redirige al proveedor.
  - `GET /api/auth/oauth/:provider/callback`: valida, canjea y crea sesión.
- `state`:
  - 32 bytes aleatorios en una cookie `httpOnly` `alurageek_oauth`
    (`SameSite=Lax`, `Path=/api/auth/oauth`, 10 minutos).
  - En Mongo (`OAuthState`) solo el SHA-256; se consume con `findOneAndDelete`
    y se filtra por `expiresAt`, así que no se puede reutilizar.
  - El registro guarda `webOrigin` y `returnTo`; el callback reconstruye la
    `redirect_uri` con ese origen.
- PKCE:
  - Google y Yahoo usan `S256` (verifier aleatorio guardado junto al state).
  - Yahoo exige además un `nonce` aleatorio en la petición de autorización.
- Emails:
  - Google y Yahoo exponen userinfo OIDC; se exige `email_verified === true`.
  - Sin email en la respuesta se devuelve `email_missing`.
- Vinculación (`services/oauthAccounts.ts`):
  - Mismo id de proveedor → inicia sesión en esa cuenta.
  - Cuenta creada con OAuth + mismo email verificado → añade el otro proveedor.
  - Cuenta local con contraseña → `account_exists`: no se vincula sola para
    evitar el secuestro previo mientras el registro local no verifique emails.
- Errores: redirección 302 a `/login?oauth=error&reason=...` con
  `invalid_state`, `access_denied`, `missing_code`, `exchange_failed`,
  `profile_failed`, `email_unverified`, `email_missing`, `account_exists`,
  `account_conflict`.
- `returnTo` solo acepta rutas internas (`new URL` contra una base ficticia);
  se descartan `https://...` y `//otro-dominio`.
- Anti-fijación: el callback revoca la sesión previa de la cookie antes de crear
  la nueva.
- Variables nuevas y opcionales: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`,
  `YAHOO_CLIENT_ID`, `YAHOO_CLIENT_SECRET`; se validan por pares.
- Rate limit propio de `/api/auth/oauth`: 60 peticiones/15 min y cliente.
- Sin credenciales, `/providers` devuelve `[]` y las rutas responden
  `503 oauth_not_configured`.
- Tests de la API: 96 en 9 archivos (23 nuevos de OAuth y configuración).
- Verificado en local: `npm run check` y `npm run build`; flujo completo con
  `fetch` simulado (Google y Yahoo, PKCE, nonce, errores, conflicto y
  reutilización).
- Verificado en producción el 2026-12-09:
  - smoke OK con `oauth: sin configurar` y 22 productos.
  - `/api/auth/oauth/providers` devuelve `{"providers":[]}`.
  - Google y Yahoo responden `503 oauth_not_configured` hasta configurar;
    Facebook y GitHub responden `404` al ya no ser proveedores.
  - El resto de auth sigue igual (`me` sin sesión `401`).
- Probado en producción el 2026-12-16: consentimiento real de Google y Yahoo,
  con inicio de sesión correcto usando cuentas ya creadas.

## Notas del bloque 9

- `react-router-dom` con `BrowserRouter` en `main.tsx`; estilos nuevos en
  `src/styles/auth.css`.
- Rutas:
  - `/`: página principal (formulario y listado de productos).
  - `/login` y `/register`: solo invitados; con sesión redirigen a `/cuenta`
    (o a `/admin` si el rol es `admin`/`superadmin`).
  - `/cuenta`: protegida; sin sesión redirige a `/login` guardando el origen.
  - `*`: página 404.
- Estado de sesión con TanStack Query (`['auth', 'me']`) y `GET /api/auth/me`:
  - `401` se traduce a `null` (no es un error); otros fallos muestran reintento.
  - Login y registro actualizan la caché; logout la limpia aunque la API falle.
  - Registro: como la API responde `202`, después se consulta `me` para saber si
    hubo sesión. Si no la hubo, se muestra un aviso neutro (sin enumeración).
- Cliente HTTP compartido en `src/shared/lib/http.ts` (antes vivía en
  `features/products/api`) y envía `credentials: 'same-origin'`.
- Header con marca, email del usuario, `Salir` y enlaces de acceso; el layout
  común es `MainLayout` (header + main + footer).
- Validación de formularios con `shared/auth.ts` antes de llamar a la API;
  errores de la API traducidos en `features/auth/lib/errors.ts`.
- `vercel.json` reescribe cualquier ruta a `/index.html` (después de `/api/*`)
  para que `/login` y `/cuenta` funcionen al recargar.
- `npm run smoke:prod` comprueba además que `/login` devuelve el HTML de la SPA.
- Tests del frontend: 96 en 17 archivos (28 nuevos de auth, Header y rutas).
- Verificado en local el 2026-12-09 con `npm run preview` + API real:
  `/login` sirve la SPA, registro `202`, `me` `200`, `Origin` ajeno `403`.
  Usuario de prueba eliminado después.
- Verificado en producción el 2026-12-09 tras desplegar:
  - `/login` y `/cuenta` sirven el `index.html` de la SPA (antes `/login` daba 404).
  - registro `202`, `me` `200`, `logout-all` `204`, `me` posterior `401`,
    login `200` y contraseña incorrecta `401 invalid_credentials`.
  - Smoke OK: Mongo conectado y 22 productos.
  - Usuario de prueba y su intento de login eliminados de Atlas.

## Notas del bloque 8

- CSRF sin token: `createOriginCheck` rechaza `POST`/`PUT`/`PATCH`/`DELETE`
  cuyo `Origin` (o `Referer`) no esté en `CORS_ORIGIN`.
  - Sin `Origin` se deja pasar: curl, scripts y healthchecks no llevan cookies.
  - Respuesta: `403 { error: 'invalid_origin' }`.
- Rate limit con `express-rate-limit` y store en memoria:
  - general `/api`: 1000 peticiones / 15 min.
  - registro: 30 / hora.
  - login: 20 fallos / 15 min (`skipSuccessfulRequests`).
  - Respuesta: `429 { error: 'rate_limited' }` con cabeceras `RateLimit-*`.
  - En tests los límites se multiplican por 1000; el middleware se prueba aparte.
- Bloqueo progresivo por cuenta (email) en `LoginAttempt`:
  - 5 fallos → 1 min; 10 → 5 min; 15 → 30 min.
  - Los intentos caducan a las 24 h; un login correcto borra el registro.
  - La clave es solo el email: el proxy de Vercel cambia la IP de salida y una
    clave con IP dejaría el bloqueo inútil. Cambiar de IP no lo elude; a cambio,
    alguien podría bloquear una cuenta conocida durante un periodo corto.
  - Respuesta: `429 { error: 'too_many_attempts', retryAfterSeconds }` y
    `Retry-After`.
  - Se comprueba antes de verificar la contraseña, así que un bloqueo no gasta
    argon2.
- Registro sin enumeración:
  - Responde siempre `202 { status: 'accepted' }` (email nuevo o existente).
  - Hashea la contraseña también cuando el email ya existe para igualar tiempos.
  - Solo el email nuevo recibe cookie de sesión; el frontend debe confirmar con
    `GET /api/auth/me`.
- Revocación de sesiones:
  - `POST /api/auth/logout-all` borra todas las sesiones de la cuenta.
  - Login y registro revocan la sesión previa de la cookie (anti-fijación).
- Modelo nuevo `LoginAttempt` con índice TTL; `connectToDatabase` ejecuta
  `LoginAttempt.init()`.
- Tests de la API: 66 en 8 archivos (auth, seguridad, productos, health y
  entorno).
- Verificado en producción el 2026-12-09:
  - registro `202 { status: 'accepted' }` y cookie `HttpOnly`, `Secure`,
    `SameSite=Lax`, 7 días.
  - registro duplicado `202` con la misma respuesta y sin `Set-Cookie`.
  - `me` `200`, `logout-all` `204`, `me` posterior `401`, login `200`.
  - 5 fallos → `429 too_many_attempts` (`retryAfterSeconds: 60`); el login
    correcto durante el bloqueo sigue `429` y vuelve a `200` al expirar.
  - `POST` con `Origin` ajeno → `403 invalid_origin`.
  - Smoke de producción OK: 22 productos.
  - Usuarios y registros de intentos de prueba eliminados de Atlas.
- La primera prueba en producción reveló que el proxy de Vercel cambia la IP
  de salida, así que la clave del bloqueo pasó de (email, IP) a solo email
  (commit `774dc35`).

## Notas del bloque 7

- Endpoints nuevos:
  - `POST /api/auth/register`: crea usuario e inicia sesión (201).
  - `POST /api/auth/login`: valida credenciales y crea sesión (200).
  - `POST /api/auth/logout`: borra la sesión y limpia la cookie (204).
  - `GET /api/auth/me`: devuelve el usuario de la sesión o 401.
- Modelos:
  - `User`: email único en minúsculas, `passwordHash` con `select: false`,
    `role` (`user`/`admin`) y timestamps.
  - `Session`: `tokenHash` único, `userId`, `expiresAt`, índice TTL.
- Contraseñas con argon2id (`m=19456`, `t=2`, `p=1`).
- Sesión:
  - Token aleatorio de 32 bytes en cookie `alurageek_session`.
  - En Mongo solo se guarda el SHA-256; el token real nunca se persiste.
  - Cookie `httpOnly`, `SameSite=Lax`, `Secure` en producción, 7 días.
  - Logout es idempotente y borra la sesión.
- Login:
  - Error único `invalid_credentials`.
  - Verifica siempre un hash (real o dummy) para no filtrar emails por tiempo.
- Registro:
  - Email duplicado devuelve `409 email_taken` (se revisará en el bloque 8).
  - El rol enviado por el cliente se descarta; siempre nace como `user`.
- `shared/auth.ts` contiene los esquemas Zod y el DTO `AuthUserDto`.
- Tests de la API: 54 (41 anteriores + 13 de auth).
- Verificado en producción a través de Vercel: registro `201`, `me` `200`,
  logout `204`, `me` posterior `401`, login `200`. La cookie llegó con
  `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/` y `Max-Age=604800`. El usuario
  de prueba se eliminó de Atlas.
- `connectToDatabase` espera a `Product.init()`, `User.init()` y `Session.init()`
  para garantizar índices únicos y el TTL de sesiones.
- Pendiente para el bloque 8: CSRF, rate limit, bloqueo progresivo, revocación
  de sesiones y mensajes de registro sin enumeración.

## Notas del bloque 6

- Producción verificada el 2026-12-09:
  - `https://alurageek-api-alejandro.onrender.com/health` → `db: connected`.
  - `https://alurageek-react.vercel.app/api/health` → `200` a través del proxy.
  - `npm run smoke:prod -- https://alurageek-react.vercel.app` → OK, 22 productos.
  - CORS directo desde el dominio de Vercel devuelve el `Allow-Origin` correcto.
- La app usa `API_URL = '/api'` por defecto. En local, `vite.config.ts` reenvía
  `/api` a `http://localhost:4000`; en producción lo hace Vercel.
- `vercel.json` reescribe `/api/:path*` hacia
  `https://alurageek-api-alejandro.onrender.com/api/:path*`. Si el nombre del
  servicio cambia en Render, hay que actualizar ambos archivos.
- `render.yaml`: servicio web free, `rootDir: server`, build
  `npm ci --include=dev && npm run build`, start `npm start` y healthcheck `/health`.
  `--include=dev` evita que npm omita `tsup`/TypeScript con
  `NODE_ENV=production`.
- `server/src/config/env.ts` ahora:
  - exige `MONGODB_URI` y `CORS_ORIGIN` cuando `NODE_ENV=production`;
  - rechaza una URI de Mongo que apunte a localhost en producción;
  - valida el esquema `mongodb://`/`mongodb+srv://` y los orígenes CORS.
- `scripts/check-production.mjs` (`npm run smoke:prod -- URL`) comprueba el
  frontend, el proxy, `/api/health` y la lectura de productos.
- Atlas: usuario con `readWrite` solo sobre `alurageek`; `0.0.0.0/0` en Network
  Access porque Render free no tiene IPs de salida fijas.
- El servicio de Render se duerme por inactividad; el smoke test espera hasta
  90 s para tolerar el arranque en frío.
- Las rutas de escritura siguen abiertas: no exponer el panel hasta los bloques
  de auth.

## Notas del bloque 5

- `productService` habla solo con `expressBackend`; ya no hay selector de
  proveedores ni respaldos temporales.
- Escritura contra la API:
  - Crear: `POST /api/products` con `description: ''` y `stock: 10` por defecto
    (el formulario aún no edita esos campos).
  - Editar: `PATCH /api/products/:id` para no pisar stock ni descripción.
  - Borrar: `DELETE /api/products/:id` y lectura de la respuesta `204`.
- Los componentes usan ya `name`, `priceCents` e `imageUrl`. El precio se
  formatea con `Intl.NumberFormat` (`formatPrice`) y los centavos nunca se
  convierten en floats persistidos.
- Se retiraron `json-server`, `backends.ts`, sus tests y el workflow de GitHub
  Pages. `npm start` levanta Vite y la API Express.
- `.env` y `.env.example` solo necesitan `VITE_API_URL=http://localhost:4000/api`.
- Verificación manual contra Atlas: crear, editar, buscar y borrar un producto
  real por el cliente HTTP (test temporal, ya eliminado).
- Tests del frontend: 68 en 12 archivos. Lint, tipos y build correctos.

## Notas del bloque 4

- Variables locales:
  ```env
  VITE_API_PROVIDER=express
  VITE_API_URL=http://localhost:4000/api
  ```
  Con `VITE_API_PROVIDER=json-server` y `http://localhost:3001` se volvía al respaldo
  (retirado en el bloque 5).
- `src/features/products/api/http.ts`: `fetch` tipado, `ApiError` y lectura de errores JSON.
- `expressBackend.ts`: lista, búsqueda y total contra `/api/products`.
- Búsqueda: todas las coincidencias hasta 48, sin paginar (misma UX que antes).
- `useProducts` usa `useQuery` con clave `['products', { page, search }]` y
  `keepPreviousData`; `reload()` invalida esa caché.
- Alias `@shared` en Vite y TypeScript. Solo se importan tipos, así que Zod no
  entra en el bundle del navegador.
- La escritura del backend Express lanza un error explícito hasta el bloque 5.
- Tests del frontend: 80 en 13 archivos. Vitest fija `json-server` en `test.env`
  para que el `.env` local no altere las pruebas existentes.
- Verificado contra Atlas: 21 productos, DTO correcto y Vite sirviendo en `:5173`.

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
