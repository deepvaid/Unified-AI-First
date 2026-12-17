// Products' rows: the demo business's 40 products (src/business/catalogue.ts). A product's id is
// 7001 + its index in CATALOGUE; the product page uses the same rule.
import { CATALOGUE } from '../../../../business/catalogue'

export interface ProductRow {
  id: number
  name: string
  variants: number
  sku: string
  stock: 'In Stock' | 'Out of Stock'
  price: string
  category: string
  status: 'Published' | 'Draft'
}

const dollars = (n: number) => `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

export const productRows: ProductRow[] = CATALOGUE.map((item, index) => ({
  id: 7001 + index,
  name: item.name,
  variants: index % 9 === 4 ? 3 : index % 11 === 7 ? 2 : 0,
  sku: item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 24),
  stock: index === 1 || index === 2 ? 'Out of Stock' : 'In Stock',
  price: dollars(item.price),
  category: item.category,
  status: index === 0 ? 'Draft' : 'Published',
}))

/** The saved views "Add filter +" offers, besides All. */
export const VIEWS = [
  { key: 'all', label: 'All' },
  { key: 'draft', label: 'Draft only' },
  { key: 'kit', label: 'Kit Only' },
] as const

export const STATUS_ITEMS = ['Published', 'Draft']
export const TYPE_ITEMS = ['Product', 'Kit']
export const YES_NO = ['Yes', 'No']
