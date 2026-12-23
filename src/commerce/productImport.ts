// What a product file would add to the catalogue. Pure, so node:test runs it (tests/commerce/productImport.test.ts).

export const IMPORT_FIELDS = ['Name', 'SKU', 'Price', 'Inventory', 'Brand', 'Category'] as const
export type ImportField = (typeof IMPORT_FIELDS)[number]
export const SKIP_COLUMN = 'Do not import'
export type ColumnMapping = ImportField | typeof SKIP_COLUMN

/** What the columns of each field are usually called, compared without case, spaces or signs. */
const KNOWN_AS: Record<ImportField, string[]> = {
  Name: ['name', 'productname', 'title', 'product'],
  SKU: ['sku', 'skucode', 'variantsku', 'itemcode'],
  Price: ['price', 'unitprice', 'variantprice', 'sellprice'],
  Inventory: ['inventory', 'stock', 'stockqty', 'quantity', 'qty', 'onhand'],
  Brand: ['brand', 'vendor', 'supplier', 'manufacturer'],
  Category: ['category', 'producttype', 'type'],
}

/** The field for each column by its heading. A field is given once: a second column for it is left out. */
export function guessMapping(headings: string[]): ColumnMapping[] {
  const taken = new Set<ImportField>()
  return headings.map((heading) => {
    const plain = heading.toLowerCase().replace(/[^a-z]/g, '')
    const field = IMPORT_FIELDS.find((one) => !taken.has(one) && KNOWN_AS[one].includes(plain))
    if (!field) return SKIP_COLUMN
    taken.add(field)
    return field
  })
}

/** Why the columns cannot be imported as mapped, or null. */
export function mappingProblem(mapping: ColumnMapping[]): string | null {
  for (const field of ['Name', 'Price'] as const) if (!mapping.includes(field)) return `Choose the column that holds the ${field.toLowerCase()}`
  const twice = IMPORT_FIELDS.find((field) => mapping.filter((one) => one === field).length > 1)
  return twice ? `${twice} is chosen for two columns` : null
}

export interface ImportedProduct {
  name: string
  sku: string
  /** "64.99" */
  price: string
  inventory: number
  vendor: string
  category: string
}

export interface ImportPlan {
  products: ImportedProduct[]
  /** The rows left out, by their line in the file (the heading is 1). */
  skipped: { row: number; problem: string }[]
}

/** "$1,299.00" → 1299; NaN when it is no amount. */
const amount = (text: string): number => (/\d/.test(text) ? Number(text.replace(/[^\d.-]/g, '')) : Number.NaN)

/** The products in the rows under the heading. One whose SKU the catalogue has already is left alone. */
export function planImport(rows: string[][], mapping: ColumnMapping[], existingSkus: Iterable<string>): ImportPlan {
  const known = new Set([...existingSkus].map((sku) => sku.toLowerCase()))
  const inFile = new Set<string>()
  const plan: ImportPlan = { products: [], skipped: [] }
  rows.forEach((cells, index) => {
    const at = (field: ImportField): string => cells[mapping.indexOf(field)] ?? ''
    const name = at('Name')
    const sku = at('SKU')
    const price = amount(at('Price'))
    const stock = amount(at('Inventory') || '0')
    const problem = !name ? 'No name'
      : !(price >= 0) ? 'No price'
      : !(stock >= 0) ? 'Stock is not a number'
      : sku && known.has(sku.toLowerCase()) ? 'SKU is already in your catalog'
      : sku && inFile.has(sku.toLowerCase()) ? 'SKU is in the file twice'
      : null
    if (problem) return void plan.skipped.push({ row: index + 2, problem })
    if (sku) inFile.add(sku.toLowerCase())
    plan.products.push({ name, sku, price: price.toFixed(2), inventory: Math.floor(stock), vendor: at('Brand'), category: at('Category') || 'Uncategorized' })
  })
  return plan
}
