// A product's options and variants as a shopper picks them: which variant a
// choice of values is, whether a value can still be bought, what is chosen
// first, and how a choice reads on a cart line. Also how the product form builds
// and numbers variants. Pure rules: no Vue, no Pinia, no `@/` imports, so
// `npm run test:storefront` runs them in Node.

import { toHandle } from './handles.ts'

/** How an option's values are offered on the product page. */
export type OptionDisplay = 'buttons' | 'swatches'

/** The fields these rules read from an option. A commerce `ProductOption` satisfies it. */
export interface VariantOption {
  name: string
  values: string[]
  display?: OptionDisplay
  /** Value → hex colour ("#1a1a1a"), for an option shown as swatches. */
  swatches?: Record<string, string>
}

/** The fields these rules read from a variant. A commerce `ProductVariant` satisfies it. */
export interface SellableVariant {
  id: number
  title: string
  manageInventory: boolean
  allowBackorder: boolean
  /** On-hand counts by location name. */
  stock: Record<string, number>
  /** The variant's value for each option, in the options' order. Older seeds have none: the title holds them, split by " / ". */
  optionValues?: string[]
}

/** The fields these rules read from a product. A commerce `Product` satisfies it. */
export interface VariantProduct<V extends SellableVariant = SellableVariant> {
  detail?: { options: VariantOption[]; variantsList: V[] }
}

/** Option name → the value chosen. An option that is left out is not chosen yet. */
export type VariantSelection = Readonly<Record<string, string | undefined>>

/** What an option is about, which decides what the product page chooses first and how a line reads. */
export type OptionKind = 'color' | 'size' | 'plain'

/** Whether a value can be chosen given the other choices: in stock, sold out, or no such combination. */
export type ValueState = 'available' | 'sold-out' | 'absent'

/** At this many units or fewer a variant says how many are left. */
export const LOW_STOCK = 3

/** The option's name as a URL query key, and a value as the query writes it: "Light grey" → "light-grey". */
export function optionKey(text: string): string {
  return toHandle(text)
}

/** A colour when it is shown as swatches or named Colour/Color, a size when named Size, else plain. */
export function optionKind(option: Pick<VariantOption, 'name' | 'display' | 'swatches'>): OptionKind {
  if (option.display === 'swatches' || Object.keys(option.swatches ?? {}).length || /\bcolou?rs?\b/i.test(option.name)) return 'color'
  if (/\bsizes?\b/i.test(option.name)) return 'size'
  return 'plain'
}

/** Units on hand across every location. */
export function variantUnits(variant: Pick<SellableVariant, 'stock'>): number {
  return Object.values(variant.stock).reduce((sum, qty) => sum + (Number(qty) || 0), 0)
}

/** A shopper can buy it: there is stock, or it is sold without tracking stock or on backorder. */
export function variantAvailable(variant: Pick<SellableVariant, 'manageInventory' | 'allowBackorder' | 'stock'>): boolean {
  return !variant.manageInventory || variant.allowBackorder || variantUnits(variant) > 0
}

/**
 * The variant's value for each option, in the options' order. From `optionValues`
 * when it has one per option; otherwise from the title: a one-option title is the
 * value whole, and a longer one is split by " / " ("M / Black").
 */
export function optionValuesOf(
  variant: Pick<SellableVariant, 'title' | 'optionValues'>,
  options: readonly Pick<VariantOption, 'name'>[],
): string[] {
  if (variant.optionValues?.length === options.length) return [...variant.optionValues]
  if (options.length === 1) return [variant.title.trim()]
  const parts = variant.title.split(' / ').map((part) => part.trim())
  return options.map((_, i) => parts[i] ?? '')
}

/**
 * The variant a selection names, or undefined while an option is still unchosen
 * or the combination does not exist. A product without options has one variant,
 * and that is it.
 */
export function variantFor<V extends SellableVariant>(product: VariantProduct<V>, selection: VariantSelection): V | undefined {
  const options = product.detail?.options ?? []
  const variants = product.detail?.variantsList ?? []
  if (!options.length) return variants[0]
  const chosen = options.map((option) => selection[option.name])
  if (chosen.some((value) => value === undefined)) return undefined
  return variants.find((variant) => optionValuesOf(variant, options).every((value, i) => value === chosen[i]))
}

/**
 * Whether `value` of the option `optionName` can be chosen, given what is chosen
 * for the other options (an unchosen option matches anything). Available when a
 * matching variant can be bought, sold out when every matching one is out of
 * stock, absent when no variant has that combination.
 */
export function valueState(product: VariantProduct, selection: VariantSelection, optionName: string, value: string): ValueState {
  const options = product.detail?.options ?? []
  const index = options.findIndex((option) => option.name === optionName)
  if (index < 0) return 'absent'
  const matching = (product.detail?.variantsList ?? []).filter((variant) => {
    const values = optionValuesOf(variant, options)
    return options.every((option, i) => {
      const wanted = i === index ? value : selection[option.name]
      return wanted === undefined || values[i] === wanted
    })
  })
  if (!matching.length) return 'absent'
  return matching.some(variantAvailable) ? 'available' : 'sold-out'
}

/**
 * What the product page has chosen when it opens. A value named in the URL
 * (`?color=black&size=m`, keys and values as `optionKey` writes them) wins when
 * that combination exists. Otherwise an option with one value is chosen, and a
 * colour starts on the first one in stock. A size, or any other option with a
 * real choice, is left for the shopper.
 */
export function initialSelection(product: VariantProduct, query: Readonly<Record<string, string | undefined>> = {}): Record<string, string> {
  const options = product.detail?.options ?? []
  const selection: Record<string, string> = {}
  for (const option of options) {
    const asked = query[optionKey(option.name)]
    const value = asked === undefined ? undefined : option.values.find((v) => optionKey(v) === optionKey(asked))
    if (value !== undefined && valueState(product, selection, option.name, value) !== 'absent') selection[option.name] = value
  }
  for (const option of options) {
    if (selection[option.name] !== undefined) continue
    if (option.values.length === 1) selection[option.name] = option.values[0]!
    else if (optionKind(option) === 'color') {
      const first = option.values.find((v) => valueState(product, selection, option.name, v) === 'available')
        ?? option.values.find((v) => valueState(product, selection, option.name, v) !== 'absent')
      if (first !== undefined) selection[option.name] = first
    }
  }
  return selection
}

/**
 * The choice of the lowest-priced variant a shopper can buy (the first of any that
 * cost the same), for a product page that opens on it: Unwind opens on Bag at $39.99
 * rather than "From $39.99". With `given`, among the variants that come with those
 * values (the cheapest in Sand). Empty when nothing can be bought, or there is no choice.
 */
export function cheapestSelection<V extends SellableVariant & { price: string }>(product: VariantProduct<V>, given: VariantSelection = {}): Record<string, string> {
  const options = product.detail?.options ?? []
  if (!options.length) return {}
  const cost = (variant: V) => {
    const price = Number.parseFloat(variant.price)
    return Number.isFinite(price) ? price : Infinity
  }
  const fits = (variant: V) => {
    const values = optionValuesOf(variant, options)
    return options.every((option, i) => given[option.name] === undefined || values[i] === given[option.name])
  }
  const cheapest = (product.detail?.variantsList ?? []).filter((variant) => variantAvailable(variant) && fits(variant))
    .reduce<V | undefined>((best, variant) => (!best || cost(variant) < cost(best) ? variant : best), undefined)
  if (!cheapest) return {}
  const values = optionValuesOf(cheapest, options)
  const selection: Record<string, string> = {}
  options.forEach((option, i) => {
    if (values[i]) selection[option.name] = values[i]!
  })
  return selection
}

/**
 * What a page that opens on the lowest-priced choice has chosen: what the URL names
 * (as `initialSelection` reads it), the rest from the cheapest variant that comes with
 * it, then the usual start for anything still open. `?format=can` opens Unwind on Can;
 * no query opens it on Bag.
 */
export function cheapestInitialSelection<V extends SellableVariant & { price: string }>(
  product: VariantProduct<V>,
  query: Readonly<Record<string, string | undefined>> = {},
): Record<string, string> {
  const usual = initialSelection(product, query)
  const named = Object.fromEntries(Object.entries(usual).filter(([name]) => query[optionKey(name)] !== undefined))
  const selection = { ...named, ...cheapestSelection(product, named) }
  for (const [name, value] of Object.entries(usual)) {
    if (selection[name] === undefined && valueState(product, selection, name, value) !== 'absent') selection[name] = value
  }
  return selection
}

/**
 * How a chosen variant reads on a cart line, an order and the checkout: sizes
 * first, then the other values, "Size M · Black" or "Front". Empty for a product
 * without options.
 */
export function describeVariant(variant: Pick<SellableVariant, 'title' | 'optionValues'>, options: readonly VariantOption[]): string {
  if (!options.length) return ''
  const values = optionValuesOf(variant, options)
  const sizes: string[] = []
  const others: string[] = []
  options.forEach((option, i) => {
    const value = values[i]
    if (!value) return
    if (optionKind(option) !== 'size') others.push(value)
    else sizes.push(/\bsize\b/i.test(value) ? value : `Size ${value}`)
  })
  return [...sizes, ...others].join(' · ')
}

/** "Only 2 left" when a tracked variant is down to `LOW_STOCK` or fewer; null otherwise, sold out included. */
export function stockNote(variant: Pick<SellableVariant, 'manageInventory' | 'allowBackorder' | 'stock'>): string | null {
  if (!variant.manageInventory || variant.allowBackorder) return null
  const units = variantUnits(variant)
  return units > 0 && units <= LOW_STOCK ? `Only ${units} left` : null
}

// ── The product form ─────────────────────────────────────────────────────────

/** What a product form remembers of its variants while its options are edited, so a choice that comes back gets its variant back. */
export interface VariantMemory<V> {
  /** The options the variants on the form were made from, by name. Null until the first are made. */
  names: string[] | null
  /** The choices that were on the form and no longer are, the last one to go first. */
  gone: { names: string[]; values: string[]; id: number }[]
  /** Each variant as it was last on the form. */
  latest: Map<number, V>
}

export function newVariantMemory<V>(): VariantMemory<V> {
  return { names: null, gone: [], latest: new Map() }
}

/**
 * The variants a product form's options make: one per combination of values, in
 * option order, titled "M / Black" and carrying its `optionValues`. Options without
 * a name or values make nothing. `make(title)` makes a new variant.
 *
 * A combination keeps its variant (id, SKU, prices, stock) for as long as its choice
 * exists: when an option is renamed or moved, when an option of one value is added or
 * taken away (which is no choice), and, with the form's `memory`, when the choice is
 * gone for a while: a name cleared and typed again, a value removed and added back.
 * Matched by option name and value first, then by the values alone.
 */
export function buildVariants<V extends { id: number; title: string; optionValues?: string[] }>(
  options: readonly Pick<VariantOption, 'name' | 'values'>[],
  previous: readonly V[],
  make: (title: string) => V,
  memory: VariantMemory<V> = newVariantMemory(),
): V[] {
  interface Choice { names: string[]; values: string[] }
  const valid = options.filter((option) => option.name.trim() && option.values.length)
  const names = valid.map((option) => option.name.trim())
  let combos: string[][] = valid.length ? [[]] : []
  for (const option of valid) combos = combos.flatMap((combo) => option.values.map((value) => [...combo, value]))

  const before = memory.names ?? names
  const rows = previous.map((variant) => ({ names: before, values: optionValuesOf(variant, before.map((name) => ({ name }))), id: variant.id, variant }))
  for (const variant of previous) memory.latest.set(variant.id, variant)

  const byChoice = ({ names, values }: Choice) => JSON.stringify(names.map((name, i) => [name, values[i]]).sort())
  const inOrder = ({ values }: Choice) => JSON.stringify(values)
  const byValues = ({ values }: Choice) => JSON.stringify([...values].sort())

  const found: (V | undefined)[] = combos.map(() => undefined)
  const used = new Set<number>()
  /** Gives each combination still without one the variant of `pool` with the same key, never one variant to two rows. */
  function match<R extends Choice & { id: number }>(pool: readonly R[], keyOf: (choice: Choice) => string, variantOf: (row: R) => V | undefined, fits: (combo: string[]) => boolean = () => true) {
    const byKey = new Map<string, R[]>()
    for (const row of pool) byKey.set(keyOf(row), [...(byKey.get(keyOf(row)) ?? []), row])
    combos.forEach((values, i) => {
      if (found[i] || !fits(values)) return
      const row = byKey.get(keyOf({ names, values }))?.find((r) => !used.has(r.id))
      if (!row) return
      found[i] = variantOf(row)
      used.add(row.id)
    })
  }
  const onForm = (row: { variant: V }) => row.variant
  const remembered = (row: { id: number }) => memory.latest.get(row.id)

  match(rows, byChoice, onForm)
  match(rows, inOrder, onForm)
  match(memory.gone, byChoice, remembered)
  match(memory.gone, inOrder, remembered)
  match([...rows, ...memory.gone], byValues, remembered)
  // An option added or taken away since: its variants stay when it has one value, or go to the first value of a new one.
  const kept = names.filter((name) => before.includes(name))
  const oneValue = (at: number) => new Set(rows.map((row) => row.values[at])).size === 1
  if (kept.length && before.every((name, at) => names.includes(name) || oneValue(at))) {
    match(rows, (choice) => JSON.stringify(kept.map((name) => choice.values[choice.names.indexOf(name)])), onForm,
      (combo) => names.every((name, at) => before.includes(name) || combo[at] === valid[at]!.values[0]))
  }

  const built = combos.map((values, i) => {
    const title = values.join(' / ')
    return { ...(found[i] ?? make(title)), title, optionValues: values }
  })
  const still = new Set(built.map((variant) => `${variant.id} ${JSON.stringify(variant.optionValues)}`))
  const left = rows.filter((row) => !still.has(`${row.id} ${inOrder(row)}`)).map(({ names, values, id }) => ({ names, values, id }))
  const leftKeys = new Set(left.map(byChoice))
  memory.gone = [...left, ...memory.gone.filter((choice) => !leftKeys.has(byChoice(choice)))]
  memory.names = names
  return built
}

/**
 * The product's next variant id: `productId * 100 + n`, with n past the highest
 * n among `taken` (ids outside the product's block don't count), so an id that
 * was given out and then removed is never given out again.
 */
export function nextVariantId(productId: number, taken: Iterable<number>): number {
  const base = productId * 100
  const ids = new Set(taken)
  let n = 0
  for (const id of ids) if (id > base && id < base + 100) n = Math.max(n, id - base)
  do n++
  while (ids.has(base + n))
  return base + n
}

/**
 * A product's variants with their ids as saved. A variant that has an id keeps it,
 * so carts and orders that name it still find it; a new one (the form gives them
 * 0 or less) gets the product's next id, as does a repeat of an id. `alsoTaken` is
 * the ids the product had before, removed ones included, so a new variant never
 * takes the id of one that was removed. Ids are unique within the product; while
 * n stays within 99 they are also unique across products, because each product
 * has its own block.
 */
export function numberVariants<V extends { id: number }>(variants: readonly V[], productId: number, alsoTaken: Iterable<number> = []): V[] {
  const taken = new Set(alsoTaken)
  const kept = new Set<number>()
  const keeps = variants.map((variant) => {
    const keep = variant.id > 0 && !kept.has(variant.id)
    if (keep) kept.add(variant.id)
    return keep
  })
  for (const id of kept) taken.add(id)
  return variants.map((variant, i) => {
    if (keeps[i]) return variant
    const id = nextVariantId(productId, taken)
    taken.add(id)
    return { ...variant, id }
  })
}

/**
 * A product's variants, each with a SKU of its own, so a scan, a count and a stock movement name one of
 * them: one left empty gets the product's and its values, "SKU-20001-SMALL-BLACK". The only variant of
 * a product goes by the product's.
 */
export function fillSkus<V extends { title: string; sku: string }>(variants: readonly V[], productSku: string): V[] {
  if (variants.length < 2) return [...variants]
  const taken = new Set([productSku, ...variants.map((variant) => variant.sku.trim())])
  return variants.map((variant) => {
    if (variant.sku.trim()) return variant
    const base = [productSku, toHandle(variant.title).toUpperCase()].filter(Boolean).join('-')
    let sku = base
    for (let n = 2; taken.has(sku); n++) sku = `${base}-${n}`
    taken.add(sku)
    return { ...variant, sku }
  })
}
