export interface MoneyParts {
  integer: string
  cents: string
  symbol: string
  formatted: string
}

// Making a formatter costs far more than using it, and the sample sales alone are written with thousands of amounts as the app starts.
const formatters = new Map<string, Intl.NumberFormat>()
function formatterFor(currency: string, locale: string): Intl.NumberFormat {
  const key = `${locale} ${currency}`
  let formatter = formatters.get(key)
  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, { style: 'currency', currency, minimumFractionDigits: 2, maximumFractionDigits: 2 })
    formatters.set(key, formatter)
  }
  return formatter
}

/** Splits a currency value into symbol/integer/cents parts (for `.mp-money` + `.mp-money__cents` markup). */
export const formatMoneyParts = (value: number, currency = 'USD', locale = 'en-US'): MoneyParts => {
  const formatter = formatterFor(currency, locale)
  const parts = formatter.formatToParts(value)

  let symbol = ''
  let integer = ''
  let cents = ''

  for (const part of parts) {
    // The minus stands before the currency: "-$42.90", not "$-42.90".
    if (part.type === 'currency' || part.type === 'minusSign') symbol += part.value
    else if (part.type === 'fraction') cents += part.value
    else if (part.type !== 'literal' && part.type !== 'decimal') integer += part.value
  }

  // A currency written as its code ("SEK") keeps the space before the amount: "SEK 585.90", not "SEK585.90".
  if (/[A-Za-z]$/.test(symbol)) symbol += '\u00a0'

  return { integer, cents, symbol, formatted: formatter.format(value) }
}
