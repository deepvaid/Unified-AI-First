// The Neto stores you can log in to: fictional, the demo company's own.
export interface NetoStore {
  id: string
  name: string
  domain: string
}

export const NETO_STORES: NetoStore[] = [
  { id: 'scooter-village', name: 'Scooter Village', domain: 'scooter-village.mymaropost.net' },
  { id: 'scooter-village-trade', name: 'Scooter Village Trade', domain: 'scooter-trade.mymaropost.net' },
  { id: 'scooter-village-nz', name: 'Scooter Village NZ', domain: 'scooter-nz.mymaropost.net' },
]
