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

## Estructura

- `server/db.json`: base de datos de json-server
- `public/`: imágenes y sonidos
- `src/services/`: comunicación con la API
- `src/hooks/`: lógica y estado (productos, acciones, sonido, debounce)
- `src/components/`: interfaz (layout, products, ui)
- `src/styles/`: hojas de estilo
