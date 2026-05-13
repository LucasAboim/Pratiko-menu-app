export function useMoney() {
  function formatPrice(value: number | string | null | undefined, locale = 'pt-PT') {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: 'EUR',
      maximumFractionDigits: 2
    }).format(Number(value ?? 0))
  }

  return { formatPrice }
}

