// Product Recommendations' sample catalogue rows: the demo business's products, listed as a feed brings them.
import { CATALOGUE } from '../../../../business/catalogue'
import { ago } from '../../../kit/seed'

export interface CatalogRow {
  id: string
  name: string
  price: string
  createdAt: Date
  updatedAt: Date
}

const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 14)

export const catalogRows: CatalogRow[] = CATALOGUE.slice(2, 19).map((p, i) => ({
  id: `${slug(p.name)}-${i + 1}`,
  name: p.name,
  price: '$0.00',
  createdAt: ago(27 - i, i * 53),
  updatedAt: ago(15 - (i % 6), i * 71),
}))
