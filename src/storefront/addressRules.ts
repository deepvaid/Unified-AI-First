// What an address needs before an order, a saved address or a business account
// application can use it, by country. One rule for every form that takes an address.
// Pure: `npm run test:storefront` runs it.

export interface PostalAddress {
  line1: string
  city: string
  /** State or province. */
  region: string
  postalCode: string
  country: string
}

const US = 'United States'
/** 94105, or 94105-1234. */
const ZIP = /^\d{5}(-?\d{4})?$/
/** How people write it where the country is typed, or was: "USA", "us", "U.S.". */
const US_TYPED = /^(u\.?s\.?(a\.?)?|united states( of america)?)$/i

/** A typed country, by the name the checkouts use. */
export function countryName(typed: string): string {
  const country = typed.trim()
  return US_TYPED.test(country) ? US : country
}

/** Whether an address in the country needs its state: the forms mark the field optional where it doesn't. */
export function regionRequired(country: string): boolean {
  return countryName(country) === US
}

/** What is wrong with an address, by field; empty when it can be used. The country itself is each form's own question. */
export function addressProblems(address: PostalAddress): Partial<Record<'line1' | 'city' | 'region' | 'postalCode', string>> {
  const e: ReturnType<typeof addressProblems> = {}
  if (!address.line1.trim()) e.line1 = 'Enter a street address.'
  if (!address.city.trim()) e.city = 'Enter a city.'
  if (regionRequired(address.country) && !address.region.trim()) e.region = 'Enter a state.'
  const code = address.postalCode.trim()
  if (regionRequired(address.country)) {
    if (!ZIP.test(code)) e.postalCode = 'Enter a ZIP code like 94105.'
  } else if (!code) e.postalCode = 'Enter a postcode or ZIP code.'
  return e
}
