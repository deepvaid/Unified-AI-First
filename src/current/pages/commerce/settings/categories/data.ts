// Product Categories' sample rows: two of Scooter Village's own categories, both under Root, with
// their product counts taken from the demo catalogue (src/business/catalogue.ts).
import { CATALOGUE, CATEGORIES } from '@/business/catalogue'
import { ago } from '../../../../kit/seed'

export interface CategoryRow {
  id: number
  name: string
  parent: string
  products: number
  status: string
  visibility: string
  updatedAt: Date
}

const count = (name: string) => CATALOGUE.filter((item) => item.category === name).length

export const categoryRows: CategoryRow[] = [
  { id: 1, name: 'Electric Scooters', parent: 'Root', products: count('Electric Scooters'), status: 'Active', visibility: 'Public', updatedAt: ago(41, 1150) },
  { id: 2, name: 'Accessories', parent: 'Root', products: count('Accessories'), status: 'Active', visibility: 'Public', updatedAt: ago(124, 820) },
]

export const STATUS_OPTIONS: string[] = ['Active', 'Inactive']
export const VISIBILITY_OPTIONS: string[] = ['Public', 'Private']
export const PARENT_OPTIONS: string[] = ['Root', ...CATEGORIES]
