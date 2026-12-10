const formatters = new Map<string, Intl.NumberFormat>()

function formatterFor(locale: string): Intl.NumberFormat {
  let formatter = formatters.get(locale)
  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: 'USD',
    })
    formatters.set(locale, formatter)
  }
  return formatter
}

/** Formatea centavos para mostrarlos como precio en el idioma activo. */
export function formatPrice(priceCents: number, locale = 'en-US'): string {
  return formatterFor(locale).format(priceCents / 100)
}
