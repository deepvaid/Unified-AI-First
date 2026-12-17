// Product tax categories: 651 sample rows in the shape live lists them (id, type, description, name).
export const TYPES: string[] = ['Physical', 'Services', 'Digital', 'Events']

export interface TaxRow {
  id: string
  type: string
  description: string
  name: string
}

const GOODS = ['Apparel', 'Footwear', 'Furniture', 'Toys', 'Books', 'Tools', 'Garden supplies', 'Kitchenware', 'Sporting goods', 'Lighting', 'Bicycles', 'Helmets', 'Batteries', 'Pet supplies']
const SERVICES = ['Repair', 'Installation', 'Consulting', 'Cleaning', 'Delivery', 'Training', 'Maintenance', 'Design']
const DIGITAL = ['E-books', 'Music downloads', 'Software licences', 'Streaming video', 'Online courses', 'Mobile apps']
const EVENTS = ['Concert tickets', 'Workshops', 'Conference passes', 'Sports admissions', 'Museum entry']
const POOLS: Record<string, string[]> = { Physical: GOODS, Services: SERVICES, Digital: DIGITAL, Events: EVENTS }
const KINDS = ['general', 'retail', 'wholesale', 'bundled', 'seasonal', 'reduced-rate', 'exempt', 'premium']

export const taxRows: TaxRow[] = Array.from({ length: 651 }, (_, i) => {
  const type = TYPES[i % 4]!
  const pool = POOLS[type]!
  const subject = pool[Math.floor(i / 4) % pool.length]!
  const kind = KINDS[Math.floor(i / 28) % KINDS.length]!
  return {
    id: `txcd_${String(10000000 + i * 137).slice(0, 8)}`,
    type,
    name: `${subject} (${kind})`,
    description: `${subject} sold as ${kind} items. Covers the goods or charges in this group when they are sold to a customer, and any related fees that are listed on the same invoice as the ${subject.toLowerCase()} itself.`,
  }
})
