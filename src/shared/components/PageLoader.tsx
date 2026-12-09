import Spinner from './Spinner'

interface PageLoaderProps {
  label?: string
}

/** Pantalla de espera mientras se confirma la sesión o llegan datos. */
export default function PageLoader({ label = 'Cargando…' }: PageLoaderProps) {
  return (
    <div className="page-loader">
      <Spinner label={label} />
      <p>{label}</p>
    </div>
  )
}
