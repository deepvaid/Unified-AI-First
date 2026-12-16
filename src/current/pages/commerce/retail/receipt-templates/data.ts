// Sample data for Retail › Receipt Templates: the template cards and the sample sale every receipt
// preview prints. Fictional store, staff and values; deterministic.
import { person } from '../../../../kit/seed'

/** A block of a receipt, in the order the paper prints it. */
export type SectionKey = 'logo' | 'store' | 'info' | 'customer' | 'items' | 'totals' | 'payment' | 'footer'

export interface ReceiptTemplate {
  id: number
  name: string
  width: PaperWidth
  /** "Ready-made", "Built from blank", "Based on Standard". */
  origin: string
  description: string
  published: boolean
  readyMade: boolean
  /** What its preview prints, top to bottom. */
  sections: SectionKey[]
  storePhone?: boolean
  compact?: boolean
}

export const PAPER_WIDTHS = ['80 mm', '58 mm'] as const
export type PaperWidth = (typeof PAPER_WIDTHS)[number]

const EVERYDAY: SectionKey[] = ['store', 'info', 'items', 'totals', 'payment', 'footer']

export const templates: ReceiptTemplate[] = [
  { id: 1, name: 'Standard', width: '80 mm', origin: 'Ready-made', description: 'A clear receipt for everyday sales.', published: false, readyMade: true, sections: EVERYDAY },
  { id: 2, name: 'Compact', width: '58 mm', origin: 'Ready-made', description: 'Tighter spacing to save paper.', published: false, readyMade: true, sections: EVERYDAY, compact: true },
  { id: 3, name: 'Detailed', width: '80 mm', origin: 'Ready-made', description: 'More product and sale information.', published: false, readyMade: true, sections: ['store', 'info', 'customer', 'items', 'totals', 'payment', 'footer'] },
  { id: 4, name: 'Branded', width: '80 mm', origin: 'Ready-made', description: 'Your logo above the store details.', published: false, readyMade: true, sections: ['logo', ...EVERYDAY] },
  { id: 11, name: 'Loyalty receipt', width: '80 mm', origin: 'Built from blank', description: 'Started from scratch.', published: true, readyMade: false, sections: ['info', 'customer', 'store', 'items', 'totals'] },
  { id: 12, name: 'Minimal receipt', width: '80 mm', origin: 'Built from blank', description: 'Started from scratch.', published: true, readyMade: false, sections: ['store', 'info', 'items', 'totals'] },
  { id: 13, name: 'Untitled receipt', width: '80 mm', origin: 'Based on Standard', description: 'A clear receipt for everyday sales.', published: true, readyMade: false, sections: EVERYDAY, storePhone: true },
]

/** A blank template: what Create template opens. */
export const BLANK = {
  name: 'Untitled receipt',
  description: 'Started from scratch.',
  sections: ['store', 'items', 'totals'] as SectionKey[],
}

/** The editor's "On the receipt" rows. */
export const SECTION_META: Record<SectionKey, { title: string; icon: string }> = {
  logo: { title: 'Logo', icon: 'image' },
  store: { title: 'Store', icon: 'store' },
  info: { title: 'Receipt info', icon: 'receipt-text' },
  customer: { title: 'Customer', icon: 'user' },
  items: { title: 'Items', icon: 'shopping-basket' },
  totals: { title: 'Totals & tax', icon: 'percent' },
  payment: { title: 'Payment', icon: 'credit-card' },
  footer: { title: 'Footer', icon: 'align-center' },
}

/** The editor's "Add a section" cards, in live order. */
export const ADDABLE: { title: string; subtitle: string }[] = [
  { title: 'Logo', subtitle: 'Your logo at the top' },
  { title: 'Header', subtitle: 'A line under the store details' },
  { title: 'Receipt info', subtitle: 'Order number, date, register, staff' },
  { title: 'Customer', subtitle: 'Name and points balance' },
  { title: 'Payment', subtitle: 'Tender, rounding and change' },
  { title: 'Promotion', subtitle: 'A coupon to bring them back' },
  { title: 'QR link', subtitle: 'Survey, reviews or loyalty sign-up' },
  { title: 'Barcode', subtitle: 'Scan for returns and lookups' },
  { title: 'Returns policy', subtitle: 'Your returns wording' },
  { title: 'Footer', subtitle: 'A closing line' },
  { title: 'Custom text', subtitle: 'Your own receipt message' },
  { title: 'Divider', subtitle: 'Separate sections' },
  { title: 'Space', subtitle: 'Add breathing room' },
]

/** The sample sale every preview prints: a placeholder store and made-up values. */
export const SAMPLE_SALE = {
  store: { name: 'SAMPLE STORE', street: '1 Sample Street', city: 'Springfield NSW 2000', phone: '00 0000 0000', taxNumber: 'ABN 00 000 000 000' },
  order: 'Order #1001',
  date: '15/12/2026 09:30',
  register: 'Register: Counter 1',
  staff: `Associate: ${person(4).name}`,
  customer: person(2).name,
  points: '120',
  item: { name: 'Cotton Tee - Navy, M', price: '20.00', was: '24.00', discount: '-4.00' },
  subtotal: '24.00',
  discount: '-4.00',
  tax: '1.82',
  total: '20.00',
  tender: 'Card',
  change: '0.00',
  thanks: 'Thank you for shopping with us',
}
