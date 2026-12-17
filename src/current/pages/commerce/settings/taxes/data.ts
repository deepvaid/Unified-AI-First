// Taxes' sample data: the store's one tax rate and the lists its selects offer. The store sells
// from Australia, as the other Store Setup pages say.

export interface TaxRateRow {
  id: number
  country: string
  state: string
  code: string
  rate: number
  attribute: string
  overrides: string
}

export const taxRateRows: TaxRateRow[] = [
  { id: 1, country: 'Australia', state: 'All States', code: 'GST', rate: 10, attribute: '-', overrides: '' },
]

export interface StripeAccountRow {
  id: number
  name: string
  channel: string
  accountId: string
  mode: string
  status: string
}

/** No Stripe account is connected on this store. */
export const stripeAccountRows: StripeAccountRow[] = []

export const COUNTRIES: string[] = ['Australia', 'Canada', 'New Zealand', 'United Kingdom', 'United States']
export const STATES: string[] = ['Australian Capital Territory', 'New South Wales', 'Northern Territory', 'Queensland', 'South Australia', 'Tasmania', 'Victoria', 'Western Australia']
export const TAX_CONFIGURATIONS: string[] = ['Tax Inclusive', 'Tax Exclusive', 'No Tax']
export const ATTRIBUTES: string[] = ['Collection Level Overrides', 'Product Level Overrides', 'Tags Level Overrides']
export const SALES_CHANNELS: string[] = ['POS', 'Online Store', 'Wholesale']
export const TAX_CATEGORIES: string[] = ['General - Tangible Goods', 'General - Services', 'Shipping', 'Gift Cards']
export const MODES: string[] = ['Sandbox', 'Live']
