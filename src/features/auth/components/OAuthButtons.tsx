import type { OAuthProvider } from '@shared/auth'
import { useOAuthProviders } from '../hooks/useAuth'
import { startOAuth } from '../lib/oauth'

const PROVIDERS: Record<
  OAuthProvider,
  { label: string; icon: string; className: string }
> = {
  google: {
    label: 'Google',
    icon: 'fa-brands fa-google',
    className: 'auth-oauth-button--google',
  },
  facebook: {
    label: 'Facebook',
    icon: 'fa-brands fa-facebook',
    className: 'auth-oauth-button--facebook',
  },
}

interface OAuthButtonsProps {
  /** Ruta interna a la que volver tras completar el consentimiento. */
  redirect: string
}

/**
 * Botones de acceso externo. Solo aparecen los proveedores que la API tiene
 * configurados; si la consulta falla o la lista está vacía, no se dibuja nada.
 */
export default function OAuthButtons({ redirect }: OAuthButtonsProps) {
  const { data: providers } = useOAuthProviders()

  if (!providers || providers.length === 0) return null

  return (
    <>
      <div className="auth-oauth">
        {providers.map((provider) => {
          const { label, icon, className } = PROVIDERS[provider]

          return (
            <button
              key={provider}
              type="button"
              className={`auth-oauth-button ${className}`}
              onClick={() => startOAuth(provider, redirect)}
            >
              <i className={icon} aria-hidden="true"></i>
              Continuar con {label}
            </button>
          )
        })}
      </div>
      <p className="auth-divider">o usa tu email</p>
    </>
  )
}
