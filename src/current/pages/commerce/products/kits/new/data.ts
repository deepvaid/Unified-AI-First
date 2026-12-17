// Kit components: one row per product, or per variant of a product that has them (live lists variants
// as their own rows). Built from the demo catalogue; 38 rows, as live.
import { CATALOGUE } from '../../../../../../business/catalogue'
import { productRows } from '../../data'

export interface ComponentRow {
  id: number
  name: string
  sku: string
  stock: number
  price: number
}

const VARIANTS = [['Black', 'S'], ['Black', 'M'], ['Silver', 'M'], ['Silver', 'L']]

export const componentRows: ComponentRow[] = productRows
  .flatMap((row, index) => {
    const item = CATALOGUE[index]!
    if (!row.variants) return [{ name: row.name, sku: row.sku, stock: row.stock === 'In Stock' ? 40 + ((index * 37) % 900) : 0, price: item.price }]
    return VARIANTS.slice(0, row.variants).map(([a, b], v) => ({
      name: `${row.name} - ${row.sku} - ${a} / ${b}`,
      sku: `${row.sku}-${v + 1}`,
      stock: row.stock === 'In Stock' ? 10 + ((index + v) * 13) % 60 : 0,
      price: item.price + v * 20,
    }))
  })
  .slice(0, 38)
  .map((row, id) => ({ id: id + 1, ...row }))
