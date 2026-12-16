// Collections' rows: the three live collections' kind (automated, with a rule), fictional dates.
import { ago } from '../../../../kit/seed'

export interface CollectionRow {
  id: number
  title: string
  handle: string
  type: 'Automated' | 'Manual'
  updated: number
  status: 'Active' | 'Inactive'
}

export const collectionRows: CollectionRow[] = [
  { id: 301, title: 'Electric Scooters', handle: 'electric-scooters-23', type: 'Automated', updated: ago(41, 0).getTime(), status: 'Active' },
  { id: 302, title: 'Accessories', handle: 'accessories-5', type: 'Automated', updated: ago(124, 0).getTime(), status: 'Active' },
  { id: 303, title: 'All Products', handle: 'all', type: 'Automated', updated: ago(117, 0).getTime(), status: 'Active' },
]
