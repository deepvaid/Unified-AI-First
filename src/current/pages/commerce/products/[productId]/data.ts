// The product editor's product: one of the demo business's 40 (src/business/catalogue.ts). The id in
// the address is 7001 + the product's index in CATALOGUE, as on the Products list (its SKU and status
// follow the list's rule too); an unknown id shows the first product. Everything else on the page
// (stock, pictures, the choices in the dialogs) is fictional and the same on every load.
import { BRANDS, CATALOGUE, CATEGORIES } from '../../../../../business/catalogue'
import { BUSINESS } from '../../../../../business/profile'
import { ago } from '../../../../kit/seed'

export const STORE_NAME = BUSINESS.name

export interface StockRow {
  id: number
  location: string
  quantity: number
}

export interface ImageRow {
  id: number
  title: string
  alt: string
  format: string
  size: string
  mediaType: string
  published: string
}

export interface EditorProduct {
  id: number
  title: string
  sku: string
  status: 'Published' | 'Draft'
  /** "1049.00", or '' when the catalogue has no cost price. */
  costPrice: string
  price: string
  handle: string
  brand: string
  category: string
  stock: StockRow[]
  images: ImageRow[]
}

const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const amount = (n: number) => n.toFixed(2)
const MONTH = new Intl.DateTimeFormat('en-US', { month: 'short' })
const shortDate = (d: Date) => `${MONTH.format(d)} ${String(d.getDate()).padStart(2, '0')}, ${d.getFullYear()}`

/** The stock locations, as on the Inventory page. */
export const LOCATIONS = ['Main warehouse', 'Downtown store', 'North depot', 'Returns centre']

export function productFor(productId: string): EditorProduct {
  const asked = Number(productId) - 7001
  const index = Number.isInteger(asked) && asked >= 0 && asked < CATALOGUE.length ? asked : 0
  const item = CATALOGUE[index]!
  const handle = slug(item.name)
  const soldOut = index === 1 || index === 2
  const sides = [[1200, 1200], [1600, 1200]] as const
  return {
    id: 7001 + index,
    title: item.name,
    sku: handle.slice(0, 24),
    status: index === 0 ? 'Draft' : 'Published',
    costPrice: item.cost === undefined ? '' : amount(item.cost),
    price: amount(item.price),
    handle,
    brand: item.vendor,
    category: item.category,
    stock: LOCATIONS.map((location, k) => ({ id: k + 1, location, quantity: soldOut ? 0 : 6 + ((index * 37 + k * 53) % 240) })),
    images: sides.map(([w, h], k) => ({
      id: k + 1,
      title: `${handle}${k ? `-${k + 1}` : ''}.webp`,
      alt: '',
      format: 'WEBP',
      size: `${w} X ${h}, ${(96 + ((index * 29 + k * 61) % 180) + 0.37).toFixed(2)} KB`,
      mediaType: 'Image',
      published: shortDate(ago(20 + index + k * 3)),
    })),
  }
}

/** The sales channels the product can be sold on, and the themes and templates each offers. */
export const SALES_CHANNELS = [{ id: 1, name: 'POS', code: 'pos' }]
export const THEMES = ['Aurora', 'Lumos']
export const TEMPLATES = ['Default']

export const TAX_CATEGORIES = ['Standard Rate', 'Reduced Rate', 'Tax Exempt']
export const BRAND_ITEMS = [...BRANDS]
export const COLLECTIONS = ['Best Sellers', 'New Arrivals', 'Commuter Picks', 'Gift Ideas']
export const CATEGORY_ITEMS: string[] = [...CATEGORIES]
export const COUNTRIES = ['Australia', 'Canada', 'China', 'Germany', 'New Zealand', 'Taiwan', 'United Kingdom', 'United States']

export interface AttributeValues {
  width: string
  length: string
  height: string
  weight: string
  midCode: string
  hsCode: string
  country: string | null
}

export const NO_ATTRIBUTES: AttributeValues = { width: '', length: '', height: '', weight: '', midCode: '', hsCode: '', country: null }

export interface OrganisationValues {
  taxCategory: string | null
  material: string
  brand: string | null
  tags: string
  collection: string | null
  category: string | null
}
