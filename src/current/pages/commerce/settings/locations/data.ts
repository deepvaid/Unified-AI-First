import { ago } from '../../../../kit/seed'

export interface LocationRow {
  id: number
  name: string
  address: string
  channels: string[]
  updatedAt: Date
}

export const SALES_CHANNELS: string[] = ['POS', 'Online Store', 'Wholesale']
export const COUNTRIES: string[] = ['Australia', 'Canada', 'New Zealand', 'United Kingdom', 'United States']
export const PHONE_CODES: string[] = ['+1', '+44', '+61', '+64']

export const locationRows: LocationRow[] = [
  { id: 1, name: 'Harbor Point', address: '12 Example Street, Harbor Point, SA, Australia', channels: ['POS'], updatedAt: ago(40, 5) },
  { id: 2, name: 'Riverside', address: '34 Sample Avenue, Riverside, VIC, Australia', channels: ['POS'], updatedAt: ago(52, 20) },
  { id: 3, name: 'Hillcrest', address: '56 Demo Road, Hillcrest, NSW, Australia', channels: ['POS'], updatedAt: ago(61, 45) },
  { id: 4, name: 'Lakeview', address: '78 Test Lane, Lakeview, QLD, Australia', channels: ['POS'], updatedAt: ago(75, 90) },
]
