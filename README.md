# AluraGeek React

Migración de mi reto AluraGeek (HTML + CSS + JavaScript vanilla) a **React + Vite**, usando **json-server** como API local.

## Cómo ejecutarlo

```bash
npm install
npm start        # levanta la web (http://localhost:5173) y la API (http://localhost:3001) a la vez
```

También puedes levantarlos por separado en dos terminales: `npm run dev` y `npm run server`.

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

- `server/db.json`: base de datos de json-server
- `public/`: imágenes y sonidos
- `src/features/products/`: dominio de productos
  - `api/`: comunicación con la API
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
