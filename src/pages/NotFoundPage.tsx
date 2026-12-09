import { Link } from 'react-router-dom'

export default function NotFoundPage() {
  return (
    <section className="auth-page">
      <div className="auth-card">
        <h2 className="auth-title">Página no encontrada</h2>
        <p className="auth-text">
          La ruta que buscas no existe o cambió de sitio.
        </p>
        <Link className="auth-back" to="/">
          Volver al inicio
        </Link>
      </div>
    </section>
  )
}
