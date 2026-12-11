/** Fecha y hora localizadas para el historial y el detalle del pedido. */
export function formatDateTime(isoDate: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'long',
    timeStyle: 'short',
  }).format(new Date(isoDate))
}
