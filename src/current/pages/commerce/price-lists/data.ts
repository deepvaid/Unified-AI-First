// Price Lists: this account has none (live shows "0 records"). The lists below only feed the selects.
export interface PriceListRow {
  id: number
  title: string
  channels: string
  contactLists: string
  startDate: string
  endDate: string
  products: number
  status: string
}

export const priceListRows: PriceListRow[] = []

export const STATUS_ITEMS = ['Active', 'Scheduled', 'Expired']
export const SALES_CHANNEL_ITEMS = ['Online store', 'Wholesale', 'Point of sale']
export const CONTACT_LIST_ITEMS = ['Newsletter', 'VIP customers', 'Spring sale 2026', 'Store sign-ups']
