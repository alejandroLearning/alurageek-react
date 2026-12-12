import type { Env } from '../config/env'

export interface VerificationEmail {
  to: string
  url: string
}

export interface Mailer {
  /** false cuando no hay proveedor configurado; el registro no falla por eso. */
  configured: boolean
  sendVerificationEmail(email: VerificationEmail): Promise<void>
}

export const RESEND_ENDPOINT = 'https://api.resend.com/emails'

/** `https://app/verificar-email?token=...`; el token va en la query del SPA. */
export function verificationUrl(webOrigin: string, token: string): string {
  const base = webOrigin.replace(/\/+$/, '')
  return `${base}/verificar-email?token=${encodeURIComponent(token)}`
}

function verificationEmailBody(url: string) {
  const text = [
    'Confirma tu email para completar la cuenta de AluraGeek.',
    '',
    `Abre este enlace (caduca en 24 horas): ${url}`,
    '',
    'Si no creaste esta cuenta, puedes ignorar este mensaje.',
  ].join('\n')

  const html = `
    <p>Confirma tu email para completar la cuenta de <strong>AluraGeek</strong>.</p>
    <p><a href="${url}">Verificar mi email</a></p>
    <p>El enlace caduca en 24 horas. Si no creaste esta cuenta, ignora este mensaje.</p>
  `.trim()

  return { text, html }
}

/**
 * Envío por Resend (plan gratuito) usando su API HTTP; no hace falta SDK.
 *
 * Sin `RESEND_API_KEY` la verificación queda desactivada: en desarrollo el
 * enlace se escribe en la consola para poder probarlo, y en producción no se
 * registra (contiene un token de un solo uso). El registro sigue funcionando.
 */
export function createMailer(
  env: Pick<Env, 'NODE_ENV' | 'RESEND_API_KEY' | 'EMAIL_FROM'>,
): Mailer {
  const apiKey = env.RESEND_API_KEY

  if (!apiKey) {
    return {
      configured: false,
      async sendVerificationEmail({ to, url }) {
        if (env.NODE_ENV === 'production') {
          console.warn(
            '[mail] RESEND_API_KEY no configurada: no se envió la verificación',
          )
          return
        }

        if (env.NODE_ENV !== 'test') {
          console.info(`[mail] verificación para ${to}: ${url}`)
        }
      },
    }
  }

  const from = env.EMAIL_FROM ?? 'AluraGeek <onboarding@resend.dev>'

  return {
    configured: true,
    async sendVerificationEmail({ to, url }) {
      const { text, html } = verificationEmailBody(url)

      const response = await fetch(RESEND_ENDPOINT, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from,
          to: [to],
          subject: 'Verifica tu email en AluraGeek',
          text,
          html,
        }),
        signal: AbortSignal.timeout(10_000),
      })

      if (!response.ok) {
        // Sin el cuerpo del proveedor para no volcar datos del destinatario.
        throw new Error(`Resend respondió ${response.status}`)
      }
    },
  }
}
