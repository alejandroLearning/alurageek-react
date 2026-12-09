import LordIcon from './LordIcon'

interface SpinnerProps {
  label?: string
}

// Indicador de carga: se muestra mientras llegan los datos de la API.
export default function Spinner({ label = 'Cargando productos' }: SpinnerProps) {
  return (
    <div className="loading-spinner" role="status" aria-label={label}>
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
