const priceFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
})

/** Formatea centavos para mostrarlos como precio. */
export function formatPrice(priceCents: number): string {
  return priceFormatter.format(priceCents / 100)
}
