// Shipping Configuration's sample data. The store has no ShipStation account, no custom shipping
// rows and no shipping zones yet; it has one shipping method. Lists the selects offer are fictional.

export interface CustomShippingRow {
  id: number
  location: string
  zone: string
  rateName: string
  method: string
  channel: string
  weightMin: string
  weightMax: string
  priceMin: string
  priceMax: string
  charge: string
  time: string
}

export interface ShippingZoneRow {
  id: number
  name: string
  country: string
  state: string
  zipCodes: string
  status: string
}

export interface ShippingMethodRow {
  id: number
  name: string
  strategy: string
  mappedRates: number
  status: string
}

export const customShippingRows: CustomShippingRow[] = []
export const shippingZoneRows: ShippingZoneRow[] = []
export const shippingMethodRows: ShippingMethodRow[] = [
  { id: 1, name: 'Standard Delivery', strategy: 'Cheapest Rate', mappedRates: 0, status: 'Active' },
]

export const SALES_CHANNELS: string[] = ['POS', 'Online Store', 'Wholesale']
export const LOCATIONS: string[] = ['Harbor Point', 'Riverside', 'Hillcrest', 'Lakeview']
export const SHIPPING_ZONES: string[] = shippingZoneRows.map((row) => row.name)
export const SHIPPING_METHODS: string[] = shippingMethodRows.map((row) => row.name)
export const VALIDATION_STATUSES: string[] = ['Valid', 'Invalid']
export const STATUSES: string[] = ['Active', 'Inactive']
export const RATE_STRATEGIES: string[] = ['Cheapest Rate', 'Fastest Delivery']
export const COUNTRIES: string[] = ['Australia', 'Canada', 'New Zealand', 'United Kingdom', 'United States']
export const STATES: string[] = ['Australian Capital Territory', 'New South Wales', 'Northern Territory', 'Queensland', 'South Australia', 'Tasmania', 'Victoria', 'Western Australia']

/** A select in a Filters drawer: the field's key, its label and its options. */
export interface FilterField {
  key: string
  label: string
  items: string[]
}
export type AppliedFilters = Record<string, string | null>
