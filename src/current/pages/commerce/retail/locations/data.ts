// Sample locations for Retail › Locations: fictional names and addresses, deterministic.
export interface LocationRow {
  id: number
  name: string
  address: string
  roles: string
  online: number
  total: number
  associates: number
  today: string
  status: 'Open' | 'Inactive'
}

export const locationRows: LocationRow[] = [
  { id: 301, name: 'Harbour Street Store', address: '12 Quay Lane, Brisbane, QLD, 4000, AU', roles: 'POS selling', online: 0, total: 3, associates: 34, today: '$0.00', status: 'Inactive' },
  { id: 302, name: 'Marlow Square Store', address: '48 Marlow Square, Sydney, NSW, 2000, AU', roles: 'POS selling', online: 0, total: 2, associates: 34, today: '$0.00', status: 'Inactive' },
  { id: 303, name: 'Elm Court Outlet', address: '7 Elm Court, Melbourne, VIC, 3000, AU', roles: 'POS selling', online: 1, total: 4, associates: 34, today: '$0.00', status: 'Open' },
  { id: 304, name: 'Northgate Pop-up', address: '3 Northgate Road, Perth, WA, 6000, AU', roles: 'POS selling', online: 0, total: 1, associates: 34, today: '$0.00', status: 'Inactive' },
]
