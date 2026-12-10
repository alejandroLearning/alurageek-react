import type { OAuthProvider } from '@shared/auth'
import { useI18n } from '@/shared/i18n'
import { useOAuthProviders } from '../hooks/useAuth'
import { startOAuth } from '../lib/oauth'

const PROVIDERS: Record<
  OAuthProvider,
  { name: string; icon: string; className: string }
> = {
  google: {
    name: 'Google',
    icon: 'fa-brands fa-google',
    className: 'auth-oauth-button--google',
  },
  yahoo: {
    name: 'Yahoo',
    icon: 'fa-brands fa-yahoo',
    className: 'auth-oauth-button--yahoo',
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
  const { t } = useI18n()

  if (!providers || providers.length === 0) return null

  return (
    <>
      <div className="auth-oauth">
        {providers.map((provider) => {
          const { name, icon, className } = PROVIDERS[provider]

          return (
            <button
              key={provider}
              type="button"
              className={`auth-oauth-button ${className}`}
              onClick={() => startOAuth(provider, redirect)}
            >
              <i className={icon} aria-hidden="true"></i>
              {t('auth.oauthContinue', { provider: name })}
            </button>
          )
        })}
      </div>
      <p className="auth-divider">{t('auth.oauthDivider')}</p>
    </>
  )
}
