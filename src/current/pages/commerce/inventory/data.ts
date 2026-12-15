// Inventory's rows: 38 records built from the demo business's catalogue (src/business/catalogue.ts).
import { CATALOGUE } from '../../../../business/catalogue'

export interface InventoryRow {
  id: number
  title: string
  sku: string
  /** Location names the stock sits in; empty = blank cell, null = "N/A". */
  locations: string[] | null
  reserved: number
  available: number
  inStock: number
  faulty: number
}

export const LOCATIONS = ['Main warehouse', 'Downtown store', 'North depot', 'Returns centre']
export const ALL_LOCATIONS = 'All Locations'
export const INVENTORY_TOTAL = 38

const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

export const inventoryRows: InventoryRow[] = CATALOGUE.slice(0, INVENTORY_TOTAL).map((p, i) => {
  const stocked = i % 4 !== 3
  const inStock = stocked ? 40 + ((i * 137) % 2400) : 0
  const reserved = stocked ? (i * 5) % 7 : 0
  return {
    id: 1000 + i,
    title: p.name,
    sku: slug(p.name),
    locations: !stocked ? null : i % 3 === 0 ? [] : LOCATIONS.slice(0, 1 + (i % 4)),
    reserved,
    available: Math.max(inStock - reserved, 0),
    inStock,
    faulty: i % 11 === 5 ? 2 : 0,
  }
})

/** "A, B, C & D", "N/A" or blank, as the live cell. */
export function locationText(locations: string[] | null): string {
  if (locations === null) return 'N/A'
  if (locations.length < 2) return locations[0] ?? ''
  return `${locations.slice(0, -1).join(', ')} & ${locations[locations.length - 1]}`
}
