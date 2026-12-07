/**
 * Envoltorio de la etiqueta <lord-icon> (iconos animados de Lordicon).
 * El script de Lordicon se carga en index.html y es quien "da vida" a esta etiqueta.
 * Así evitamos repetir el mismo bloque largo en cada icono.
 */
export default function LordIcon({ src, trigger = 'hover', colors, stroke, state, size = 30 }) {
  return (
    <lord-icon
      src={src}
      trigger={trigger}
      colors={colors}
      stroke={stroke}
      state={state}
      style={{ width: `${size}px`, height: `${size}px` }}
    />
  )
}
