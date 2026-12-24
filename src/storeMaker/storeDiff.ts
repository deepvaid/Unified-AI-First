// What a change means for a store that is already there. The store before and after are both built
// from the brief (blueprint.ts), and only what differs between the two is changed: what the
// merchant edited by hand since, in the theme editor or in Products, stays. Pure.

import type { Product } from '../stores/useCommerce.ts'
import type { StorefrontChrome } from '../stores/useStorefront.ts'
import type { StoreMenu } from '../stores/useStoreNavigation.ts'
import type { ContentEntry } from '../stores/useStoreContent.ts'
import type { TemplateType, ThemeSection, ThemeStyles } from '../storefront/themeSections.ts'
import type { BookingSetup } from '../bookings/setup.ts'
import type { StoreCore } from './brief.ts'
import type { StoreFeatures } from './features.ts'
import type { PageView } from './storeEdits.ts'

const same = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b)
const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T

/** A record with what differs between two others put in it. The rest stays, changed by hand or not. */
export function fieldsAfter<T extends object>(now: T, before: T, after: T): T {
  const next = copy(now)
  for (const key of new Set([...Object.keys(before), ...Object.keys(after)]) as Set<keyof T>) {
    if (same(before[key], after[key])) continue
    if (after[key] === undefined) delete next[key]
    else next[key] = copy(after[key])
  }
  return next
}

export interface Look { styles: ThemeStyles; templates: Record<TemplateType, ThemeSection[]> }

// ── The theme ────────────────────────────────────────────────────────────────

/**
 * A list with what was added, taken out and moved between two others. Rows of the merchant's own
 * keep their place: a new one goes after the one it follows, and ours trade places among themselves.
 */
function follow<T extends { id: string | number }>(now: readonly T[], before: readonly { id: T['id'] }[], after: readonly T[]): T[] {
  const ids = (list: readonly { id: T['id'] }[]) => list.map((row) => row.id)
  const [was, is] = [ids(before), ids(after)]
  let rows = now.filter((row) => !was.includes(row.id) || is.includes(row.id))
  for (const [index, row] of after.entries()) {
    if (was.includes(row.id) || rows.some((each) => each.id === row.id)) continue
    const neighbour = is.slice(0, index).reverse().find((id) => rows.some((each) => each.id === id))
    const at = neighbour === undefined ? 0 : rows.findIndex((each) => each.id === neighbour) + 1
    rows = [...rows.slice(0, at), copy(row), ...rows.slice(at)]
  }
  const kept = (list: T['id'][]) => list.filter((id) => was.includes(id) && is.includes(id))
  if (!same(kept(was), kept(is))) {
    const ours = is.flatMap((id) => rows.find((row) => row.id === id) ?? [])
    let next = 0
    rows = rows.map((row) => (ours.includes(row) ? ours[next++]! : row))
  }
  return rows
}

/** The settings of our sections a merchant names outright, so their new words win over any by hand. */
const SETTING_OF: Readonly<Record<string, [section: string, key: string]>> = {
  'hero.headline': ['home-hero', 'headline'], 'hero.line': ['home-hero', 'subheadline'], 'strip.text': ['home-announcement', 'text'], 'products.title': ['home-products', 'title'],
  'hero.button': ['home-hero', 'blocks'], 'hero.second': ['home-hero', 'blocks'],
  'set.title': ['home-set', 'heading'], 'set.text': ['home-set', 'body'], 'about.title': ['home-about', 'heading'], 'about.text': ['home-about', 'body'],
}
const settingOf = (prefix: string, place: string): string => {
  const [section, key] = SETTING_OF[place] ?? [`home-${place.split('.')[0]}`, place.endsWith('.title') ? 'heading' : 'body']
  return `${prefix}-${section}/${key}`
}

/** The theme with a change in it. `asked`: the places whose words the merchant has just set. */
export function lookAfter(now: Look, before: Look, after: Look, prefix: string, asked: readonly string[] = []): Look {
  const styles = copy(now.styles) as unknown as Record<string, unknown>
  const [was, is] = [before.styles, after.styles] as unknown as Record<string, unknown>[]
  for (const key of new Set([...Object.keys(was!), ...Object.keys(is!)])) if (!same(was![key], is![key])) styles[key] = is![key]
  const named = new Set(asked.map((place) => settingOf(prefix, place)))
  const templates = {} as Look['templates']
  for (const template of Object.keys(now.templates) as TemplateType[]) {
    const [old, fresh] = [before.templates[template] ?? [], after.templates[template] ?? []]
    templates[template] = follow(copy(now.templates[template]), old, fresh).map((section) => {
      const [from, to] = [old.find((each) => each.id === section.id), fresh.find((each) => each.id === section.id)]
      if (!from || !to) return section
      const settings = { ...section.settings }
      for (const key of new Set([...Object.keys(from.settings), ...Object.keys(to.settings)])) {
        if (same(from.settings[key], to.settings[key])) continue
        // Changed by hand since: only words asked for now go over it.
        if (same(settings[key], from.settings[key]) || named.has(`${section.id}/${key}`)) settings[key] = to.settings[key]!
      }
      const whole = !same(from.blocks, to.blocks) && (same(section.blocks, from.blocks) || named.has(`${section.id}/blocks`))
      const blocks = whole ? copy(to.blocks) : section.blocks
      return { ...section, settings, ...(blocks && { blocks }) }
    })
  }
  return { styles: styles as unknown as ThemeStyles, templates }
}

// ── What it sells ────────────────────────────────────────────────────────────

type Made = Omit<Product, 'status'>
const PLAIN_FIELDS = ['name', 'price', 'compareAtPrice', 'category', 'vendor', 'collections', 'type', 'productType', 'components', 'salesChannelNames', 'variants'] as const

function productAfter<P extends Made>(row: P, before: Made, after: Made): P {
  const next = copy(row)
  for (const key of PLAIN_FIELDS) if (!same(before[key], after[key])) (next as Record<string, unknown>)[key] = copy(after[key])
  if (!same(before.imageUrls, after.imageUrls) && same(row.imageUrls, before.imageUrls)) Object.assign(next, { imageUrls: after.imageUrls, images: after.images })
  const [own, was, is] = [next.detail, before.detail, after.detail]
  if (!own || !was || !is) return next
  for (const key of ['description', 'brand', 'url', 'collection', 'salesChannels', 'seo'] as const) if (!same(was[key], is[key])) Object.assign(own, { [key]: copy(is[key]) })
  const counted = !same(was.variantsList.map((v) => [v.manageInventory, v.stock]), is.variantsList.map((v) => [v.manageInventory, v.stock]))
  const choices = !same(was.options, is.options) || was.variantsList.length !== is.variantsList.length
  if (choices) {
    // Other choices: the ones that stay keep what there is of them.
    own.variantsList = is.variantsList.map((variant) => {
      const old = own.variantsList.find((each) => each.title === variant.title)
      return old && !counted ? { ...copy(variant), stock: old.stock, manageInventory: old.manageInventory } : copy(variant)
    })
    Object.assign(own, { options: copy(is.options), hasVariants: is.hasVariants })
  } else {
    const price = !same(was.variantsList.map((v) => [v.price, v.compareAtPrice]), is.variantsList.map((v) => [v.price, v.compareAtPrice]))
    own.variantsList = own.variantsList.map((variant) => {
      const to = is.variantsList.find((each) => each.id === variant.id)
      if (!to) return variant
      const { compareAtPrice: _old, ...rest } = variant
      return { ...(price ? { ...rest, price: to.price, ...(to.compareAtPrice && { compareAtPrice: to.compareAtPrice }) } : variant), ...(counted && { stock: { ...to.stock }, manageInventory: to.manageInventory }) }
    })
  }
  if (counted || choices) next.inventory = after.inventory
  return next
}

/** The store's products with a change in them: the merchant's own among them stay, and so does what was sold since. */
export function productsAfter<P extends Made>(rows: readonly P[], before: readonly Made[], after: readonly Made[]): (P | Made)[] {
  return follow<P | Made>(rows, before, after).map((row) => {
    const [from, to] = [before.find((each) => each.id === row.id), after.find((each) => each.id === row.id)]
    return from && to && !same(from, to) ? productAfter(row, from, to) : row
  })
}

// ── Its name, its menus and its pages ────────────────────────────────────────

/** What the store says around its pages, apart from its menus. */
export type ChromeWords = Pick<StorefrontChrome, 'wordmark' | 'tagline' | 'searchPlaceholder' | 'newsletter' | 'copyright'> & { headings: string[] }
export function isChromeWords(value: unknown): value is ChromeWords {
  const words = value as ChromeWords | null
  return !!words && typeof words.wordmark === 'string' && typeof words.copyright === 'string' && Array.isArray(words.headings) && words.headings.every((heading) => typeof heading === 'string')
}
export const chromeWords = (chrome: StorefrontChrome): ChromeWords => ({
  wordmark: chrome.wordmark, tagline: chrome.tagline, searchPlaceholder: chrome.searchPlaceholder, newsletter: chrome.newsletter, copyright: chrome.copyright, headings: chrome.footerColumns.map((column) => column.heading.label),
})

export function menusAfter(menus: readonly StoreMenu[], before: readonly StoreMenu[], after: readonly StoreMenu[]): StoreMenu[] {
  return menus.map((menu) => {
    const [from, to] = [before.find((each) => each.id === menu.id), after.find((each) => each.id === menu.id)]
    return from && to && !same(from.items, to.items) ? { ...menu, items: follow(menu.items, from.items, to.items) } : menu
  })
}

/** The pages that change, each as it should be now. Text the merchant rewrote stays theirs. */
export function pagesAfter(pages: readonly ContentEntry[], before: readonly ContentEntry[], after: readonly ContentEntry[]): ContentEntry[] {
  return pages.flatMap((page) => {
    const [from, to] = [before.find((each) => each.id === page.id), after.find((each) => each.id === page.id)]
    if (!from || !to) return []
    const next = { ...page }
    for (const key of ['title', 'body', 'seoTitle', 'seoDescription'] as const) if (from[key] !== to[key] && page[key] === from[key]) next[key] = to[key]
    return same(next, page) ? [] : [next]
  })
}

// ── What the page says now ───────────────────────────────────────────────────

/** The home page as the merchant sees it: Da Vinci's parts in order, and what each place says. */
export function viewOfPage(home: readonly ThemeSection[], chrome: ChromeWords, prefix: string): PageView {
  const start = `${prefix}-home-`
  const keyOf = (id: string) => (id === `${start}marquee` ? 'names' : id.slice(start.length))
  const ours = home.filter((section) => section.id.startsWith(start) && !section.hidden)
  const words: Record<string, string> = { 'footer.line': chrome.tagline ?? '', 'newsletter.title': chrome.newsletter?.heading ?? '', 'newsletter.button': chrome.newsletter?.button ?? '' }
  const put = (place: string, value: unknown) => { if (typeof value === 'string' && value) words[place] = value }
  for (const section of ours) {
    const key = keyOf(section.id)
    if (key === 'announcement') put('strip.text', section.settings.text)
    else if (key === 'hero') {
      put('hero.headline', section.settings.headline)
      put('hero.line', section.settings.subheadline)
      put('hero.button', section.blocks?.[0]?.settings.label)
      put('hero.second', section.blocks?.[1]?.settings.label)
    } else {
      put(`${key}.title`, section.settings.heading ?? section.settings.title ?? section.settings.headline)
      put(`${key}.text`, section.settings.body)
    }
  }
  return { parts: ours.map((section) => keyOf(section.id)).filter((key) => !['announcement', 'header', 'footer'].includes(key)), words }
}

/** Where a part stands on the page, for bringing it into view. */
export const sectionIdOf = (prefix: string, key: string): string => `${prefix}-home-${key === 'names' ? 'marquee' : key}`

// ── What the merchant changed elsewhere ──────────────────────────────────────

/**
 * The brief catches up with the store: a price, name or count changed in Products, an order that
 * took stock, a product deleted there. `base` is what the store was last given; what is only in the
 * draft (`core` differs from `base`) stays the draft's.
 */
export function caughtUp(core: StoreCore, base: StoreCore, rows: readonly Product[], idOf: (itemId: string) => number | undefined): { core: StoreCore; base: StoreCore } {
  const read = (itemId: string) => rows.find((row) => row.id === idOf(itemId))
  const gone = new Set(base.catalog.filter((item) => idOf(item.id) !== undefined && !read(item.id)).map((item) => item.id))
  const now = (item: StoreCore['catalog'][number]) => {
    const row = read(item.id)!
    const variants = row.detail?.variantsList ?? []
    const counted = !item.parts && variants.some((variant) => variant.manageInventory)
    return { name: row.name, price: Number.parseFloat(row.price), description: row.detail?.description ?? item.description, stock: item.parts ? item.stock : counted ? variants.reduce((sum, variant) => sum + Object.values(variant.stock).reduce((all, units) => all + units, 0), 0) : null }
  }
  const nextBase = base.catalog.filter((item) => !gone.has(item.id)).map((item) => (read(item.id) ? { ...item, ...now(item) } : item))
  const nextCore = core.catalog.filter((item) => !gone.has(item.id) && !item.parts?.some((part) => gone.has(part))).map((item) => {
    const [from, to] = [base.catalog.find((each) => each.id === item.id), nextBase.find((each) => each.id === item.id)]
    if (!from || !to) return item
    const next = { ...item }
    for (const key of ['name', 'price', 'description', 'stock'] as const) if (item[key] === from[key]) Object.assign(next, { [key]: to[key] })
    return next
  })
  const keep = (was: StoreCore, catalog: StoreCore['catalog']) => (same(was.catalog, catalog) ? was : { ...was, catalog })
  return { core: keep(core, nextCore), base: keep(base, nextBase) }
}

/** What the store does beyond selling, as it is now: bookings changed on their own page, a plan paused in Commerce, business accounts switched off. */
export function featuresCaughtUp(features: StoreFeatures, base: StoreFeatures, now: { booking: BookingSetup | null; subscribe: boolean; trade: boolean }): StoreFeatures {
  const next = { ...features }
  if (base.booking && !same(base.booking, now.booking)) {
    if (!now.booking) delete next.booking
    else if (next.booking) next.booking = fieldsAfter(now.booking, base.booking, next.booking)
  }
  if (base.subscribe && !now.subscribe) delete next.subscribe
  if (base.trade && !now.trade) delete next.trade
  return same(next, features) ? features : next
}
