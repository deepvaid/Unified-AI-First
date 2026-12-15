// Reservations' rows: 119 records built from the demo business's catalogue (src/business/catalogue.ts).
import { CATALOGUE } from '../../../../../business/catalogue'
import { LOCATIONS } from '../data'

export interface ReservationRow {
  id: number
  title: string
  sku: string
  /** The order it holds stock for; null = "N/A" (a POS cart). */
  orderNumber: number | null
  orderId: number | null
  location: string
  description: string
  qty: number
}

export const RESERVATION_TOTAL = 119
export const ALL_LOCATIONS = 'All Locations'
export { LOCATIONS }

const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export const reservationRows: ReservationRow[] = Array.from({ length: RESERVATION_TOTAL }, (_, i) => {
  const product = CATALOGUE[(i * 7) % CATALOGUE.length]!
  const pos = i % 3 !== 1
  const number = 921 - Math.floor(i / 2)
  return {
    id: 3000 + i,
    title: product.name,
    sku: slug(product.name).slice(0, 24),
    orderNumber: pos ? null : number,
    orderId: pos ? null : 58_200 + number * 3,
    location: LOCATIONS[i % LOCATIONS.length]!,
    description: pos ? 'POS cart reservation' : `Items reserved for order #${number}`,
    qty: 1 + (i % 5 === 0 ? 1 : 0),
  }
})
