// Promotions' sample rows: three, as live shows. Fictional.
export interface PromotionRow {
  id: number
  name: string
  /** A code, or null for an automatic discount. */
  code: string | null
  method: 'Product based discount' | 'Order based discount'
  type: string
  channels: string[]
  start: Date
  end: Date
  status: 'Active' | 'Inactive'
}

export const promotionRows: PromotionRow[] = [
  { id: 301, name: 'Winter Product Code Sale', code: 'WINTER15', method: 'Product based discount', type: '% off', channels: ['POS'], start: new Date(2026, 11, 9, 20, 45), end: new Date(2026, 11, 31, 8, 45), status: 'Inactive' },
  { id: 302, name: '20% Off Sale', code: null, method: 'Product based discount', type: '% off', channels: ['POS'], start: new Date(2026, 7, 16, 10, 0), end: new Date(2026, 11, 31, 8, 45), status: 'Active' },
  { id: 303, name: '10% Off', code: '10OFF', method: 'Order based discount', type: '% off', channels: ['POS'], start: new Date(2026, 7, 16, 10, 0), end: new Date(2026, 11, 31, 8, 45), status: 'Active' },
]
