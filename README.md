# AluraGeek React

Migración de mi reto AluraGeek (HTML + CSS + JavaScript vanilla) a **React + Vite**.

- **Local:** [json-server](https://github.com/typicode/json-server) con `server/db.json`.
- **Producción (GitHub Pages):** [mockAPI](https://mockapi.io/), porque Pages solo sirve archivos estáticos.

## Cómo ejecutarlo

```bash
npm install
npm start        # levanta la web (http://localhost:5173) y la API (http://localhost:3001) a la vez
```

También puedes levantarlos por separado en dos terminales: `npm run dev` y `npm run server`.

## API según el entorno

El backend se elige con `VITE_API_PROVIDER` (`json-server` por defecto):

```bash
# .env para desarrollo local
VITE_API_PROVIDER=json-server
VITE_API_URL=http://localhost:3001

# producción (lo configura el workflow de GitHub Pages)
VITE_API_PROVIDER=mockapi
VITE_API_URL=https://67099631af1a3998baa1e796.mockapi.io/products_geek
```

mockAPI devuelve `productPrice` como texto y no ofrece búsqueda por campo ni `X-Total-Count`,
así que su adaptador (`src/features/products/api/backends.ts`) convierte el precio a número y
pagina/filtra en el cliente. Los componentes no cambian: `productService.ts` elige el backend.

## Funciones

Listar, buscar, paginar, crear, editar y eliminar productos · validación de formularios · modales y spinner · sonidos y síntesis de voz con interruptor.

## Scripts

```bash
npm start          # web + API a la vez
npm run dev        # solo la web (Vite)
npm run server     # solo la API (json-server)
npm run build      # build de producción
npm run lint       # oxlint
npm run typecheck  # tsc --noEmit
npm test           # tests con Vitest
npm run check      # lint + typecheck + tests
```

## Estructura

Arquitectura **feature-based**: cada carpeta de `features/` agrupa todo lo de un dominio, y `shared/` contiene lo reutilizable que no sabe de productos. El alias `@` apunta a `src/`.

- `server/db.json`: base de datos de json-server (solo local)
- `.github/workflows/deploy.yml`: build y despliegue automático a GitHub Pages
- `public/`: imágenes y sonidos
- `src/features/products/`: dominio de productos
  - `api/`: `backends.ts` (json-server y mockAPI) + `productService.ts` (fachada)
  - `components/`: interfaz (formulario, lista, tarjetas, modal...)
  - `hooks/`: estado y acciones (leer, crear, editar, borrar)
  - `lib/`: validaciones y alertas
  - `types.ts` y `constants.ts`
  - `index.ts`: API pública de la feature
- `src/shared/`:
  - `components/`: UI reutilizable (`FormField`, `Pagination`, `Spinner`, `LordIcon`, `SpeakerToggle`) y `layout/` (Header, Footer)
  - `hooks/`: `useDebounce`, `useSound`
  - `config.ts`: URL de la API y tiempos compartidos
- `src/styles/`: hojas de estilo
- `src/test/setup.ts`: configuración global de los tests

## Despliegue en GitHub Pages

El workflow `.github/workflows/deploy.yml` compila con `VITE_API_PROVIDER=mockapi` y publica `dist/`.
En el repositorio, entra a **Settings → Pages → Build and deployment** y elige **Source: GitHub Actions**.
Cada push a `main` redepliega el sitio en `https://alejandrolearning.github.io/alurageek-react/`.
