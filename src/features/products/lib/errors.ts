import type { TranslationKey } from '@/shared/i18n'
import { ApiError } from '@/shared/lib/http'

type ProductErrorKey = Extract<
  TranslationKey,
  'alerts.nameExists' | 'alerts.imageExists'
>

/** Traduce los conflictos de duplicado que devuelve la API (409). */
export function productErrorKey(error: unknown): ProductErrorKey | null {
  if (!(error instanceof ApiError)) return null

  const code =
    error.payload && typeof error.payload === 'object' && 'error' in error.payload
      ? (error.payload as { error?: unknown }).error
      : undefined

  if (code === 'product_name_exists') return 'alerts.nameExists'
  if (code === 'product_image_exists') return 'alerts.imageExists'

  return null
}
