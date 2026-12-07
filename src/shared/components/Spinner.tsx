import LordIcon from './LordIcon'

// Indicador de carga: se muestra mientras llegan los datos de la API.
export default function Spinner() {
  return (
    <div className="loading-spinner" role="status" aria-label="Cargando productos">
      <LordIcon
        src="https://cdn.lordicon.com/jxhgzthg.json"
        trigger="loop"
        stroke="bold"
        state="loop-cycle"
        colors="primary:#a866ee,secondary:#86c716"
        size={90}
      />
    </div>
  )
}
