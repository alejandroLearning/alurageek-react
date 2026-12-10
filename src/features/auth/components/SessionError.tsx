interface SessionErrorProps {
  onRetry: () => void
}

/** Error al comprobar la sesión (API dormida, red caída...). */
export default function SessionError({ onRetry }: SessionErrorProps) {
  return (
    <section className="auth-page">
      <div className="auth-card">
        <h2 className="auth-title">No se pudo comprobar la sesión</h2>
        <p className="auth-text">
          Puede que la API esté despertando. Inténtalo de nuevo en unos
          segundos.
        </p>
        <button type="button" className="auth-submit" onClick={onRetry}>
          Reintentar
        </button>
      </div>
    </section>
  )
}
