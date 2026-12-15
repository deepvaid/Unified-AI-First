// The product page of the sections drawing (Northfold's and Torqline's themes):
// which photos the gallery shows for the chosen colour, how the price reads, the
// choice kept in the URL so a shared link opens the same colour and size, the
// collapsible rows the product template asks for (a part's specifications, the
// vehicles it fits and its warranty among them, and a supplement's facts, ingredients,
// directions, warnings and FAQ), a part's number, and the row of
// other products when the store has no recommendation engine. Pure rules: no Vue,
// no Pinia, no `@/` imports, so `npm run test:storefront` runs them in Node.

import { retailPriceFor } from '../b2b/pricing.ts'
import { audienceOf, sharesAudience } from './audience.ts'
import { hasPriceRange, lowestPrice } from './catalog.ts'
import type { QueryValue } from './facets.ts'
import { fitsVehicle, rowFits } from './fitment.ts'
import type { Fitment, FitmentProduct, FitmentRow, Vehicle } from './fitment.ts'
import { claimBadgesFor } from './productContent.ts'
import type { ClaimBadge, FaqEntry, SupplementFacts } from './productContent.ts'
import { optionKey, optionKind, optionValuesOf, variantAvailable } from './variants.ts'
import type { SellableVariant, VariantOption, VariantProduct, VariantSelection } from './variants.ts'

// ── Gallery ──────────────────────────────────────────────────────────────────

/** The fields the gallery rules read. A commerce `Product` satisfies it. */
export interface GalleryProduct {
  name: string
  imageUrls?: string[]
  detail?: {
    options: VariantOption[]
    /** Photos per value of the Color option, for a product photographed in every colour. */
    imagesByColor?: Record<string, string[]>
  }
}

export interface ProductGallery {
  /** The photos to show, in order. */
  images: string[]
  /**
   * The colour each photo shows, by index, for its alt text: '' when the data does not
   * say (a photo listed under several colours, or under none), so an alt never names a
   * colour a photo is not of.
   */
  colors: string[]
  /** The colour the gallery is of ("Sand"), for its label. Empty for a product in one look. */
  color: string
  /** "Shown in White" when the chosen colour has no photos of its own; empty otherwise. */
  shownIn: string
}

/** The product's colour option (shown as swatches or named Color), if it has one. */
export function colorOptionOf(options: readonly VariantOption[]): VariantOption | undefined {
  return options.find((option) => optionKind(option) === 'color')
}

/**
 * The colour a photo shows. A product photographed by colour says it: the one colour
 * whose photos list it, else none ('' for a photo listed under several, or under
 * none). A product without photos by colour pictures its first colour.
 */
function photoColor(url: string, product: GalleryProduct, first: string): string {
  const byColor = product.detail?.imagesByColor
  if (!byColor) return first
  const owners = Object.keys(byColor).filter((color) => byColor[color]!.includes(url))
  return owners.length === 1 ? owners[0]! : ''
}

/**
 * What the gallery shows for a selection. A colour photographed on its own shows
 * its photos. Any other colour shows the product's photos, which picture its first
 * colour, and says so: "Shown in White". The first colour needs no note.
 */
export function galleryFor(product: GalleryProduct, selection: VariantSelection): ProductGallery {
  const all = product.imageUrls ?? []
  const option = colorOptionOf(product.detail?.options ?? [])
  if (!option?.values.length) return { images: all, colors: all.map(() => ''), color: '', shownIn: '' }
  const first = option.values[0]!
  const chosen = selection[option.name]
  const colorsOf = (images: string[]) => images.map((url) => photoColor(url, product, first))
  const own = chosen === undefined ? undefined : product.detail?.imagesByColor?.[chosen]
  if (own?.length) return { images: [...own], colors: colorsOf(own), color: chosen!, shownIn: '' }
  // The first colour's own photos when it has them; otherwise the product's, which lead with it.
  const lead = product.detail?.imagesByColor?.[first]
  const images = lead?.length ? [...lead] : all
  const shownIn = chosen !== undefined && chosen !== first && option.values.length > 1 && images.length ? `Shown in ${first}` : ''
  return { images, colors: colorsOf(images), color: first, shownIn }
}

/** "Linen Overshirt in Sand", then ", picture 2 of 4" after the first of several. `color` is that photo's own (`ProductGallery.colors`). */
export function galleryAlt(name: string, color: string, index: number, total: number): string {
  const base = color ? `${name} in ${color}` : name
  return total > 1 && index > 0 ? `${base}, picture ${index + 1} of ${total}` : base
}

// ── Price ────────────────────────────────────────────────────────────────────

/** The fields the price rules read. A commerce `Product` and `ProductVariant` satisfy them. */
export interface PricedProduct {
  price: string
  compareAtPrice: string
  publishStatus: string
  detail?: { variantsList: { price: string }[] }
}

export interface PricedVariant {
  price: string
  compareAtPrice?: string
}

export interface ProductPrice {
  /** What it costs, as a decimal string. */
  price: string
  /** The crossed-out "was" price, or '' when it is not on sale. */
  compareAt: string
  /** Whole percent off the "was" price ("−25%"); 0 when not on sale. */
  percentOff: number
  /** No variant chosen and the variants differ in price: the price reads "From". */
  from: boolean
}

/**
 * How the price reads: the chosen variant's, else the product's (its lowest when
 * the variants differ). A "was" price only counts when it is higher.
 */
export function priceFor(product: PricedProduct, variant?: PricedVariant): ProductPrice {
  const from = !variant && hasPriceRange(product)
  const price = variant?.price ?? (from ? lowestPrice(product) : product.price)
  const was = variant ? variant.compareAtPrice ?? '' : product.compareAtPrice
  const now = Number.parseFloat(price)
  const before = Number.parseFloat(was)
  const onSale = !from && Number.isFinite(now) && Number.isFinite(before) && before > now
  return {
    price,
    compareAt: onSale ? was : '',
    percentOff: onSale ? Math.round(((before - now) / before) * 100) : 0,
    from,
  }
}

/**
 * How the classic drawing's product page labels its price: an approved trade buyer's
 * trade price with the usual one struck through (it wins over a sale); else, for a
 * product with options only, the chosen variant's sale price against its "was" price;
 * else just the price, "From" when it ranges. A product without options never shows a
 * "was" price: the shared catalogue seeds every product with one.
 */
export type PagePrice =
  | { kind: 'trade'; price: string; from: boolean; usual: string }
  | { kind: 'sale'; price: string; from: boolean; was: string }
  | { kind: 'plain'; price: string; from: boolean }

export function pagePrice(product: PricedProduct, variant: PricedVariant | undefined, { hasOptions }: { hasOptions: boolean }): PagePrice {
  const shown = priceFor(product, variant)
  const usual = retailPriceFor(product, shown.price)
  if (usual) return { kind: 'trade', price: shown.price, from: shown.from, usual }
  if (hasOptions && shown.compareAt) return { kind: 'sale', price: shown.price, from: shown.from, was: shown.compareAt }
  return { kind: 'plain', price: shown.price, from: shown.from }
}

/**
 * What the classic drawing's product page has chosen when it opens: the values of
 * its lowest-priced variant that can be bought (else of its lowest-priced), so the
 * page opens on the price it always showed. Empty for a product without options.
 */
export function cheapestSelection(product: VariantProduct<SellableVariant & { price: string }>): Record<string, string> {
  const options = product.detail?.options ?? []
  const variants = product.detail?.variantsList ?? []
  if (!options.length || !variants.length) return {}
  const cheapest = (list: typeof variants) => list.reduce((min, v) => (Number.parseFloat(v.price) < Number.parseFloat(min.price) ? v : min))
  const buyable = variants.filter(variantAvailable)
  const values = optionValuesOf(cheapest(buyable.length ? buyable : variants), options)
  return Object.fromEntries(options.map((option, i) => [option.name, values[i]!]))
}

// ── The choice in the URL ────────────────────────────────────────────────────

/** The chosen values as the URL writes them: `{ color: 'sand', size: 'm' }`. Unchosen options are left out. */
export function selectionQuery(options: readonly VariantOption[], selection: VariantSelection): Record<string, string> {
  const query: Record<string, string> = {}
  for (const option of options) {
    const value = selection[option.name]
    // An option with one value has nothing to choose, so a link needs no word for it.
    if (value !== undefined && option.values.length > 1) query[optionKey(option.name)] = optionKey(value)
  }
  return query
}

/**
 * The page's query with the selection in it: every option's key is rewritten, so an
 * option the shopper let go leaves the URL, and other keys (`sizeGuide`, a
 * campaign's tags) stay as they were.
 */
export function withSelectionQuery(
  current: Readonly<Record<string, QueryValue | undefined>>,
  options: readonly VariantOption[],
  selection: VariantSelection,
): Record<string, QueryValue> {
  const keys = new Set(options.map((option) => optionKey(option.name)))
  const kept: Record<string, QueryValue> = {}
  for (const [key, value] of Object.entries(current)) if (!keys.has(key) && value !== undefined) kept[key] = value
  return { ...kept, ...selectionQuery(options, selection) }
}

/** The query values `initialSelection` reads: the first of a repeated key, strings only. */
export function selectionFromQuery(query: Readonly<Record<string, unknown>>): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [key, value] of Object.entries(query)) {
    const first = Array.isArray(value) ? value[0] : value
    if (typeof first === 'string' && first) out[key] = first
  }
  return out
}

// ── Collapsible rows ─────────────────────────────────────────────────────────

/**
 * Where a row's body comes from. `specs`, `fitment` and `warranty` are a part's (an
 * auto-parts store); `facts`, `ingredients`, `directions`, `warnings` and `faq` a
 * supplement's (src/storefront/productContent.ts).
 */
export type RowSource =
  | 'description' | 'fit' | 'fabric-care' | 'specs' | 'fitment' | 'warranty'
  | 'facts' | 'ingredients' | 'directions' | 'warnings' | 'faq' | 'quality'
  | 'delivery-returns' | 'custom'

/** A `collapsible-row` block of the product template's product-detail section. */
export interface RowBlock {
  id: string
  kind: string
  settings: Record<string, string | number | boolean>
}

/** The fields the rows read. A commerce `Product` satisfies it. */
export interface RowProduct {
  detail?: {
    description?: string
    fitNote?: string
    material?: string
    care?: string
    countryOfOrigin?: string
    /** A part's specifications: "Friction material: Ceramic". */
    specs?: { label: string; value: string }[]
    /** The vehicles a part fits. */
    fitment?: Fitment
    /** A part's warranty: "Limited lifetime warranty". */
    warranty?: string
    /** A supplement's facts panel. */
    supplementFacts?: SupplementFacts
    /** A supplement's other ingredients. */
    ingredients?: string
    /** How to take or use it. */
    directions?: string
    /** What its label warns. */
    warnings?: string
    /** Questions shoppers ask about it, answered. */
    faq?: FaqEntry[]
    /** The store's claim badges that apply to it, by id. */
    claimBadges?: string[]
  }
}

/** One line of the vehicle compatibility table. */
export interface FitmentTableRow {
  make: string
  model: string
  /** "2015–2020" (an en dash, as the admin writes it), or "2019" for one year. */
  years: string
  /** Position and note, as one cell: "Front", "Front · Driver 22 in, passenger 20 in". Empty when neither is given. */
  detail: string
  /** The row covers the shopper's vehicle. */
  yours: boolean
}

export interface ProductRow {
  id: string
  title: string
  source: RowSource
  /** Starts open. */
  open: boolean
  paragraphs: string[]
  /** Label and value lines: "Fabric", "Care", "Made in". */
  facts: { label: string; value: string }[]
  /** Ends with "Open the size guide". */
  sizeGuide: boolean
  /** A two-column table of label and value: a part's specifications. */
  specs: { label: string; value: string }[]
  /** The vehicle compatibility table (a part with fitment rows). A universal part says so in `paragraphs` instead. */
  fitment: FitmentTableRow[]
  /** A supplement's facts panel, its rows trimmed; null in every other row. */
  supplementFacts: SupplementFacts | null
  /** Questions and answers, trimmed: a supplement's FAQ. */
  faq: FaqEntry[]
  /** The store's claim badges the product carries, each with what it means: the Quality and testing row. */
  badges: ClaimBadge[]
  /** A row shown only on a product sold on a plan ("How subscriptions work"): the rich style draws the plans in it. */
  plans: boolean
}

const ROW_TITLES: Record<RowSource, string> = {
  description: 'Description',
  fit: 'Fit and sizing',
  'fabric-care': 'Fabric and care',
  specs: 'Specifications',
  fitment: 'Vehicle fit',
  warranty: 'Warranty',
  facts: 'Supplement facts',
  ingredients: 'Other ingredients',
  directions: 'How to use',
  warnings: 'Warnings',
  faq: 'FAQ',
  quality: 'Quality and testing',
  'delivery-returns': 'Delivery and returns',
  custom: '',
}

/**
 * The rows a product-detail section without rows of its own shows: the description,
 * then a supplement's facts, ingredients, directions, warnings and FAQ. A product
 * without a supplement's fields gets the description alone, as before.
 */
const DEFAULT_ROWS: RowBlock[] = [
  { id: 'description', kind: 'collapsible-row', settings: { source: 'description', open: true } },
  ...(['facts', 'ingredients', 'directions', 'warnings', 'faq'] as const).map((source): RowBlock => ({ id: source, kind: 'collapsible-row', settings: { source } })),
]

/** The words a row's source may be written in (the theme's ids or the builder's labels), by handle. */
const SOURCE_WORDS: Record<string, RowSource> = {
  description: 'description',
  fit: 'fit',
  'fit-and-sizing': 'fit',
  sizing: 'fit',
  'fabric-care': 'fabric-care',
  'fabric-and-care': 'fabric-care',
  care: 'fabric-care',
  facts: 'facts',
  'product-facts': 'facts',
  'supplement-facts': 'facts',
  specs: 'specs',
  specifications: 'specs',
  fitment: 'fitment',
  'vehicle-fit': 'fitment',
  compatibility: 'fitment',
  'vehicle-compatibility': 'fitment',
  warranty: 'warranty',
  ingredients: 'ingredients',
  'other-ingredients': 'ingredients',
  directions: 'directions',
  'how-to-use': 'directions',
  warnings: 'warnings',
  faq: 'faq',
  quality: 'quality',
  'quality-and-testing': 'quality',
  badges: 'quality',
  'delivery-returns': 'delivery-returns',
  'delivery-and-returns': 'delivery-returns',
  'shipping-and-returns': 'delivery-returns',
}

/** A row's source from its setting (`source`, or `content` as the builder may name it); anything else is custom text. */
export function rowSource(value: unknown): RowSource {
  return typeof value === 'string' ? SOURCE_WORDS[optionKey(value)] ?? 'custom' : 'custom'
}

/** Text split into paragraphs at blank lines. */
function paragraphsOf(text: unknown): string[] {
  return typeof text === 'string' ? text.split(/\n\s*\n/).map((p) => p.replace(/\s+/g, ' ').trim()).filter(Boolean) : []
}

/** What a universal part's "Vehicle fit" row says. */
export const UNIVERSAL_FIT_TEXT = 'Universal fit: this part works with any vehicle.'

/** A part's fitment as the compatibility table lists it, in the part's own order, the shopper's vehicle marked. */
export function fitmentTable(fitment: Fitment | undefined, vehicle: Vehicle | null | undefined): FitmentTableRow[] {
  if (!fitment || fitment.universal) return []
  return fitment.rows.map((row) => ({
    make: row.make,
    model: row.model,
    years: row.yearFrom === row.yearTo ? String(row.yearFrom) : `${row.yearFrom}–${row.yearTo}`,
    detail: [row.position, row.note].map((part) => part?.trim() ?? '').filter(Boolean).join(' · '),
    yours: !!vehicle && rowFits(row, vehicle),
  }))
}

/** A facts panel with its blank rows left out, every value trimmed; null when no row is left. */
export function supplementFactsOf(facts: SupplementFacts | undefined): SupplementFacts | null {
  if (!facts) return null
  const rows = facts.rows
    .map((row) => ({ ingredient: row.ingredient.trim(), amount: row.amount.trim(), ...(row.dailyValue?.trim() ? { dailyValue: row.dailyValue.trim() } : {}) }))
    .filter((row) => row.ingredient && row.amount)
  if (!rows.length) return null
  return { servingSize: facts.servingSize.trim(), servingsPerContainer: facts.servingsPerContainer.trim(), rows, footnote: facts.footnote.trim() }
}

/**
 * The specification labels a specifications row names for itself, in its order: its
 * `labels` setting, comma-separated ("Allergens, May contain, Ingredients"). None when it
 * names none. Compared without case.
 */
function specLabelsOf(block: RowBlock): string[] {
  const value = block.settings.labels
  return typeof value === 'string' ? value.split(',').map((label) => label.trim().toLowerCase()).filter(Boolean) : []
}

/** Questions with their answers, trimmed; one without either is left out. */
function faqOf(faq: readonly FaqEntry[] | undefined): FaqEntry[] {
  return (faq ?? [])
    .map((entry) => ({ question: entry.question.trim(), answer: entry.answer.trim() }))
    .filter((entry) => entry.question && entry.answer)
}

/**
 * The rows under the buy box, in the template's order. A row with nothing to say
 * for this product is left out (a fit row without a fit note or a size guide, a
 * specifications row for a product without specs, a facts row for a product without
 * facts, say), and so is a row set to show only on products sold on a plan (`plansOnly`:
 * "How subscriptions work") unless `hasPlans` says a plan offers this one. A facts row shows
 * a supplement's facts panel; a product without one shows its facts as a table of label and
 * value (its `specs`). A product-detail section without rows gets the description, then a
 * supplement's facts, ingredients, directions, warnings and FAQ, each only when the product
 * has it. `vehicle` marks the shopper's rows in a part's compatibility table.
 *
 * A specifications row shows every spec, unless the template splits them: a row whose
 * `labels` setting names some ("Allergens, May contain") shows those, in that order, and
 * a specifications row without `labels` shows the rest (Hallonvik puts the allergens in
 * a row of their own this way).
 */
/** A collapsible row's heading as the product page shows it: its written title, else its content's name. */
export function rowTitleOf(settings: RowBlock['settings']): string {
  const written = typeof settings.title === 'string' ? settings.title.trim() : ''
  return written || ROW_TITLES[rowSource(settings.source ?? settings.content)]
}

export function productRows(
  blocks: readonly RowBlock[] | undefined,
  product: RowProduct,
  opts: { sizeGuide: boolean; vehicle?: Vehicle | null; hasPlans?: boolean; badges?: readonly ClaimBadge[] },
): ProductRow[] {
  const rows = (blocks ?? []).filter((block) => block.kind === 'collapsible-row')
  const wanted: RowBlock[] = rows.length ? rows : DEFAULT_ROWS
  const detail = product.detail ?? {}
  const claimed = new Set(wanted.filter((block) => rowSource(block.settings.source ?? block.settings.content) === 'specs').flatMap(specLabelsOf))
  return wanted.flatMap((block): ProductRow[] => {
    if (block.settings.plansOnly === true && !opts.hasPlans) return []
    const source = rowSource(block.settings.source ?? block.settings.content)
    const written = typeof block.settings.title === 'string' ? block.settings.title.trim() : ''
    const row: ProductRow = {
      id: block.id,
      title: written || ROW_TITLES[source],
      source,
      open: block.settings.open === true,
      paragraphs: [],
      facts: [],
      sizeGuide: false,
      specs: [],
      fitment: [],
      supplementFacts: null,
      faq: [],
      badges: [],
      plans: block.settings.plansOnly === true,
    }
    switch (source) {
      case 'description':
        row.paragraphs = paragraphsOf(detail.description)
        break
      case 'fit':
        row.paragraphs = paragraphsOf(detail.fitNote)
        row.sizeGuide = opts.sizeGuide
        break
      case 'fabric-care':
        row.facts = [
          { label: 'Fabric', value: detail.material?.trim() ?? '' },
          { label: 'Care', value: detail.care?.trim() ?? '' },
          { label: 'Made in', value: detail.countryOfOrigin?.trim() ?? '' },
        ].filter((fact) => fact.value)
        break
      case 'specs': {
        const specs = (detail.specs ?? [])
          .map((spec) => ({ label: spec.label.trim(), value: spec.value.trim() }))
          .filter((spec) => spec.label && spec.value)
        const own = specLabelsOf(block)
        row.specs = own.length
          ? own.flatMap((label) => specs.filter((spec) => spec.label.toLowerCase() === label))
          : specs.filter((spec) => !claimed.has(spec.label.toLowerCase()))
        break
      }
      case 'fitment':
        if (detail.fitment?.universal) row.paragraphs = [UNIVERSAL_FIT_TEXT]
        else row.fitment = fitmentTable(detail.fitment, opts.vehicle)
        break
      case 'warranty':
        row.paragraphs = paragraphsOf(detail.warranty)
        break
      case 'facts':
        row.supplementFacts = supplementFactsOf(detail.supplementFacts)
        // Without a facts panel, a template's facts row shows the product's facts as a table of
        // label and value (Daybloom's), "Product facts". The default rows show a panel only.
        if (!row.supplementFacts && rows.length) {
          row.specs = (detail.specs ?? [])
            .map((spec) => ({ label: spec.label.trim(), value: spec.value.trim() }))
            .filter((spec) => spec.label && spec.value)
          if (!written) row.title = 'Product facts'
        }
        break
      case 'ingredients':
        row.paragraphs = paragraphsOf(detail.ingredients)
        break
      case 'directions':
        row.paragraphs = paragraphsOf(detail.directions)
        break
      case 'warnings':
        row.paragraphs = paragraphsOf(detail.warnings)
        break
      case 'faq':
        row.faq = faqOf(detail.faq)
        break
      case 'quality':
        row.badges = claimBadgesFor(opts.badges, detail.claimBadges)
        break
      default:
        row.paragraphs = paragraphsOf(block.settings.text)
    }
    if (!row.title) return []
    return row.paragraphs.length || row.facts.length || row.sizeGuide || row.specs.length || row.fitment.length || row.supplementFacts || row.faq.length || row.badges.length ? [row] : []
  })
}

// ── Rows drawn rich (the product-detail section's `rowStyle: 'Rich'`) ──────────
// Each row gets an icon and a line saying what it holds while it is closed, and its
// body takes a richer form: a supplement's other ingredients as chips, how to use it as
// numbered steps beside a photo, delivery and returns as lines with icons. The words are
// the product's and the store's own; nothing here writes new claims.

/** The icon (a Lucide name) a row of each source shows. */
export const ROW_ICONS: Readonly<Record<RowSource, string>> = {
  description: 'file-text',
  fit: 'ruler',
  'fabric-care': 'shirt',
  specs: 'list',
  fitment: 'car-front',
  warranty: 'shield-check',
  facts: 'clipboard-list',
  ingredients: 'leaf',
  directions: 'clock',
  warnings: 'triangle-alert',
  faq: 'circle-help',
  quality: 'badge-check',
  'delivery-returns': 'truck',
  custom: 'info',
}

/** A plan offered on a product, as the rich subscription row's cards show it. */
export interface RowPlan {
  id: string
  name: string
  /** Percent off each delivery. */
  save: number
  /** One delivery's price, written the store's way: "$83.97". */
  price: string
  /** "Every 3 months". */
  every: string
  freeShipping: boolean
}

/** How often a plan delivers, as its card says it: "Every month", "Every 3 months", "Every 2 weeks". */
export function everyText(count: number, unit: string): string {
  const one = unit.replace(/s$/, '')
  return count === 1 ? `Every ${one}` : `Every ${count} ${one}s`
}

/** A row's icon: its source's, and a plan's repeat for "How subscriptions work". */
export function rowIcon(row: Pick<ProductRow, 'source' | 'plans'>): string {
  return row.plans ? 'repeat' : ROW_ICONS[row.source]
}

/** Text in sentences: "Stir one scoop in. One a day." is two. A sentence ends at a full stop followed by a space and a capital, so "1.5 g" does not end one. */
export function sentencesOf(text: string): string[] {
  return text.replace(/\s+/g, ' ').trim().split(/(?<=[.!?])\s+(?=[A-Z“"(])/).map((sentence) => sentence.trim()).filter(Boolean)
}

/** A label's "Other ingredients" line as its items: "Vegetable capsule (hypromellose), rice flour." is two. A comma inside brackets stays. */
export function ingredientItems(paragraphs: readonly string[]): string[] {
  const text = paragraphs.join(' ').trim().replace(/\.$/, '')
  const items: string[] = []
  let depth = 0
  let current = ''
  for (const char of text) {
    if (char === '(') depth += 1
    if (char === ')') depth = Math.max(0, depth - 1)
    if (char === ',' && depth === 0) {
      items.push(current)
      current = ''
    } else current += char
  }
  items.push(current)
  return items.map((item) => item.trim()).filter(Boolean).map((item) => item.charAt(0).toUpperCase() + item.slice(1))
}

/** Delivery and returns as lines with icons: a line about returns or refunds gets the return arrow, the others the truck. */
export function deliveryLines(paragraphs: readonly string[]): { icon: string; text: string }[] {
  return paragraphs.map((text) => ({ icon: /\b(return|refund)/i.test(text) ? 'rotate-ccw' : 'truck', text }))
}

/** What a closed row says under its title: the first of what it holds, in a few words. Empty when there is nothing short to say. */
export function rowSummary(row: ProductRow): string {
  const first = (texts: readonly string[]) => sentencesOf(texts[0] ?? '')[0] ?? ''
  switch (row.source) {
    case 'facts':
      if (row.supplementFacts) return `${row.supplementFacts.servingSize} · ${row.supplementFacts.servingsPerContainer} servings`
      return row.specs.slice(0, 2).map((spec) => spec.value).join(' · ')
    case 'specs':
      return row.specs.slice(0, 2).map((spec) => spec.value).join(' · ')
    case 'fabric-care':
      return row.facts.map((fact) => fact.value).join(' · ')
    case 'fitment':
      return row.fitment.length ? `${row.fitment.length} ${row.fitment.length === 1 ? 'vehicle' : 'vehicles'}` : first(row.paragraphs)
    case 'ingredients':
      return ingredientItems(row.paragraphs).join(', ')
    case 'warnings':
      return 'Read before use'
    case 'faq':
      return `${row.faq.length} ${row.faq.length === 1 ? 'question' : 'questions'}`
    case 'quality':
      return row.badges.map((badge) => badge.label).join(' · ')
    default:
      return first(row.paragraphs)
  }
}

// ── A part's number ──────────────────────────────────────────────────────────

/** The fields the part number reads. A commerce `Product` and `ProductVariant` satisfy them. */
export interface NumberedProduct {
  sku: string
  detail?: { options: readonly unknown[]; variantsList: readonly { sku: string }[] }
}

/**
 * A part's number as its page shows it ("TQ-BRK-4471"), the SKU its cart line will
 * carry: the chosen variant's; for a product with nothing to choose, its own (else
 * its one variant's); empty while a choice that changes it (Front or Rear) is still
 * to be made.
 */
export function partNumberOf(product: NumberedProduct, variant?: { sku: string }): string {
  if (variant?.sku.trim()) return variant.sku.trim()
  const variants = product.detail?.variantsList ?? []
  if (product.detail?.options.length && variants.length > 1) return ''
  return (product.sku.trim() || variants[0]?.sku.trim()) ?? ''
}

// ── The row of other products ────────────────────────────────────────────────

/** The fields the related rule reads. A commerce `Product` satisfies it. */
export interface RelatedProduct {
  id: number
  collections: string[]
}

/** The fields the audience rule reads. A commerce `Product` satisfies it. */
export interface AudienceProduct {
  collections: string[]
  detail?: { subtitle?: string }
}

/**
 * The products the row under a piece may show: for a men's or a women's piece, the
 * pieces for the same audience and those for everyone (src/storefront/audience.ts),
 * so a men's overshirt is never paired with a women's jacket. A piece for everyone,
 * or in a store that does not sell by audience, may show them all.
 */
export function forSameAudience<T extends AudienceProduct>(products: readonly T[], product: AudienceProduct): T[] {
  const own = audienceOf(product.collections, product.detail?.subtitle)
  return products.filter((p) => sharesAudience(own, audienceOf(p.collections, p.detail?.subtitle)))
}

/** Same make and model, written with or without dashes and spaces ("CR-V", "crv"). */
function sameModel(a: FitmentRow, b: FitmentRow): boolean {
  const key = (row: FitmentRow) => `${row.make}|${row.model}`.toLowerCase().replace(/[^a-z0-9|]/g, '')
  return key(a) === key(b)
}

/** Two fitments name a vehicle in common: one is universal, or a row of each covers the same model in an overlapping run of years. */
export function sharesVehicle(a: Fitment, b: Fitment): boolean {
  if (a.universal || b.universal) return true
  return a.rows.some((x) => b.rows.some((y) => sameModel(x, y) && x.yearFrom <= y.yearTo && y.yearFrom <= x.yearTo))
}

/**
 * The parts the row under a part may show, on an auto-parts store: with the
 * shopper's vehicle chosen, the parts that fit it and the universal ones; without
 * one, the parts that fit a vehicle this part fits, and the universal ones. So truck
 * brake pads are never paired with the car pads. A universal part, or a product
 * without fitment, may show them all (with no vehicle chosen).
 */
export function forSameVehicles<T extends FitmentProduct>(products: readonly T[], product: FitmentProduct, vehicle: Vehicle | null | undefined): T[] {
  if (vehicle) return products.filter((p) => fitsVehicle(p, vehicle))
  const own = product.detail?.fitment
  if (!own || own.universal) return [...products]
  return products.filter((p) => {
    const theirs = p.detail?.fitment
    return theirs !== undefined && sharesVehicle(own, theirs)
  })
}

/**
 * Other products for "You may also like" when the store has no recommendation
 * engine: those in the product's own collection (its breadcrumb) first, then those
 * sharing any of its collections, each in the store's order.
 */
export function relatedByCollection<T extends RelatedProduct>(products: readonly T[], product: RelatedProduct, count = 4): T[] {
  const others = products.filter((p) => p.id !== product.id)
  const primary = product.collections[0]
  const same = primary === undefined ? [] : others.filter((p) => p.collections.includes(primary))
  const sharing = others.filter((p) => !same.includes(p) && p.collections.some((c) => product.collections.includes(c)))
  return [...same, ...sharing].slice(0, count)
}

/**
 * A row that shows the range of the store, not one corner of it: the first product
 * of each category (its first collection), then the second of each, and so on, each
 * category in the order it first appears. An auto-parts store's "Popular parts"
 * before a vehicle is chosen, so it never repeats the brakes row under it.
 */
export function acrossCollections<T extends RelatedProduct>(products: readonly T[], count: number): T[] {
  const groups = new Map<string, T[]>()
  for (const product of products) {
    const key = product.collections[0] ?? ''
    groups.set(key, [...(groups.get(key) ?? []), product])
  }
  const lists = [...groups.values()]
  const mixed: T[] = []
  for (let round = 0; mixed.length < count && lists.some((list) => list.length > round); round++) {
    for (const list of lists) if (list[round] && mixed.length < count) mixed.push(list[round]!)
  }
  return mixed
}
