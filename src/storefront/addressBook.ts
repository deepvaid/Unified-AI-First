// A signed-in trade buyer's saved addresses at checkout (MCB-12397). A buyer may keep
// hundreds: a shop's own sites, and the customers it ships to straight from the
// store's warehouse. Billing belongs to the account and delivery to the order, so
// checkout never copies one from the other. Pure: `npm run test:storefront` runs it.

export interface SavedAddress {
  id: string
  /** Who receives it: a person, a team ("Receiving") or both. */
  name: string
  company?: string
  line1: string
  city: string
  /** State or province; empty where addresses have none. */
  region: string
  postalCode: string
  country: string
  /** The account's default delivery (or billing) address. */
  isDefault?: boolean
  /** ISO date-time of the last order sent here (or billed here). */
  lastUsedAt?: string
}

/** The fields a new or edited address takes. */
export type AddressInput = Omit<SavedAddress, 'id' | 'isDefault' | 'lastUsedAt'>

/** From this many saved addresses checkout shows only the chosen one, and a search for the rest. */
export const SEARCH_FROM = 6
/** How many addresses the picker draws at a time. */
export const PAGE_SIZE = 30
/** How many recently used addresses the picker lists before the rest. */
export const RECENT_COUNT = 5

/**
 * No saved address: the form. A few: each one as a choice. Many: the chosen one and a search.
 * `searchFrom` is the store's own threshold (its checkout builder's Addresses block), else SEARCH_FROM.
 */
export function pickerMode(count: number, searchFrom = SEARCH_FROM): 'form' | 'cards' | 'search' {
  if (count <= 0) return 'form'
  return count < searchFrom ? 'cards' : 'search'
}

/** Who it goes to, as a heading: the company, else the name. */
export function addressTitle(a: Pick<SavedAddress, 'name' | 'company'>): string {
  return a.company?.trim() || a.name
}

/** The street, then city, state and ZIP on one line; the country only when it is not `home`. */
export function addressLine(a: Pick<SavedAddress, 'line1' | 'city' | 'region' | 'postalCode' | 'country'>, home = 'United States'): string {
  const place = [a.city, [a.region, a.postalCode].filter(Boolean).join(' ')].filter(Boolean).join(', ')
  return [a.line1, place, a.country === home ? '' : a.country].filter(Boolean).join(', ')
}

/** The words of a search, lowercased. */
export function queryWords(query: string): string[] {
  return query.trim().toLowerCase().split(/\s+/).filter(Boolean)
}

function haystack(a: SavedAddress): string {
  return [a.name, a.company ?? '', a.line1, a.city, a.region, a.postalCode, a.country].join(' ').toLowerCase()
}

/** Every word of the search is somewhere in the address: name, company, street, city, state, ZIP or country. */
export function matchesQuery(a: SavedAddress, query: string): boolean {
  const text = haystack(a)
  return queryWords(query).every((w) => text.includes(w))
}

export interface AddressGroup {
  title: 'Default' | 'Recent' | 'All addresses A–Z' | 'Matches'
  addresses: SavedAddress[]
}

function byTitle(a: SavedAddress, b: SavedAddress): number {
  return addressTitle(a).localeCompare(addressTitle(b), 'en', { sensitivity: 'base' }) || a.name.localeCompare(b.name, 'en')
}

/**
 * The picker's list. Before a search: the default address, then the last `RECENT_COUNT`
 * used (unless `recentFirst` is off, when they go A–Z with the rest), then the rest A–Z by
 * company or name. With a search: one group of matches in
 * that same order. Empty groups are left out.
 */
export function addressGroups(book: readonly SavedAddress[], query = '', recentFirst = true): AddressGroup[] {
  const defaults = book.filter((a) => a.isDefault)
  // A store can list the rest A–Z straight after the default (its checkout builder's Addresses block).
  const recent = recentFirst
    ? book
      .filter((a) => !a.isDefault && a.lastUsedAt)
      .sort((a, b) => b.lastUsedAt!.localeCompare(a.lastUsedAt!))
      .slice(0, RECENT_COUNT)
    : []
  const rest = book.filter((a) => !defaults.includes(a) && !recent.includes(a)).sort(byTitle)
  const groups: AddressGroup[] = queryWords(query).length
    ? [{ title: 'Matches', addresses: [...defaults, ...recent, ...rest].filter((a) => matchesQuery(a, query)) }]
    : [{ title: 'Default', addresses: defaults }, { title: 'Recent', addresses: recent }, { title: 'All addresses A–Z', addresses: rest }]
  return groups.filter((g) => g.addresses.length)
}

/** What the picker says above its list: all of them, or how many match. */
export function countText(matches: number, total: number, query: string): string {
  if (!queryWords(query).length) return `${total} saved ${total === 1 ? 'address' : 'addresses'}`
  return `${matches} of ${total} ${total === 1 ? 'address' : 'addresses'}`
}

/** `text` cut where the search's words are found, so each match can be marked. */
export function highlightParts(text: string, query: string): { text: string; match: boolean }[] {
  const words = queryWords(query)
  if (!words.length || !text) return [{ text, match: false }]
  const lower = text.toLowerCase()
  const marked = new Array<boolean>(text.length).fill(false)
  for (const w of words) {
    for (let at = lower.indexOf(w); at !== -1; at = lower.indexOf(w, at + 1)) marked.fill(true, at, at + w.length)
  }
  const parts: { text: string; match: boolean }[] = []
  for (let i = 0; i < text.length; i++) {
    const last = parts[parts.length - 1]
    if (last && last.match === marked[i]) last.text += text[i]
    else parts.push({ text: text[i]!, match: marked[i]! })
  }
  return parts
}

/** Why an order can't be sent to the address, or null when it can. Checked before anything is sent. */
export function cannotDeliver(a: Pick<SavedAddress, 'country'>, deliversTo: readonly string[]): string | null {
  return deliversTo.includes(a.country) ? null : `We don’t deliver to ${a.country}`
}

/** Why the address can't be billed, or null when it can. */
export function cannotBill(a: Pick<SavedAddress, 'country'>, billsTo: readonly string[]): string | null {
  return billsTo.includes(a.country) ? null : 'This country isn’t available for billing. Choose another address.'
}

/** What is wrong with a new or edited address, by field; empty when it can be used. */
export function addressErrors(input: AddressInput, deliversTo: readonly string[]): Partial<Record<keyof AddressInput, string>> {
  const e: Partial<Record<keyof AddressInput, string>> = {}
  if (!input.name.trim()) e.name = 'Enter who receives it.'
  if (!input.line1.trim()) e.line1 = 'Enter a street address.'
  if (!input.city.trim()) e.city = 'Enter a city.'
  if (!input.postalCode.trim()) e.postalCode = 'Enter a ZIP or postcode.'
  const why = cannotDeliver(input, deliversTo)
  if (why) e.country = `${why}. Choose another country.`
  return e
}

function clean(input: AddressInput): AddressInput {
  const company = input.company?.trim()
  return {
    name: input.name.trim(),
    ...(company ? { company } : {}),
    line1: input.line1.trim(),
    city: input.city.trim(),
    region: input.region.trim(),
    postalCode: input.postalCode.trim(),
    country: input.country,
  }
}

/** The book with a new address in it, used now. */
export function withAdded(book: readonly SavedAddress[], input: AddressInput, id: string, now: string): SavedAddress[] {
  return [{ ...clean(input), id, lastUsedAt: now }, ...book]
}

/** The book with one address changed; whether it is the default, and when it was used, stay. */
export function withUpdated(book: readonly SavedAddress[], id: string, input: AddressInput): SavedAddress[] {
  return book.map((a) => (a.id === id ? { ...clean(input), id, ...(a.isDefault ? { isDefault: true } : {}), ...(a.lastUsedAt ? { lastUsedAt: a.lastUsedAt } : {}) } : a))
}

/** The book with the address marked as used now: it moves to the top of Recent. */
export function withUsed(book: readonly SavedAddress[], id: string, now: string): SavedAddress[] {
  return book.map((a) => (a.id === id ? { ...a, lastUsedAt: now } : a))
}

/** The address that is chosen first: the default, else the most recently used, else the first. */
export function firstChoice(book: readonly SavedAddress[], canUse: (a: SavedAddress) => boolean = () => true): SavedAddress | null {
  const usable = book.filter(canUse)
  return usable.find((a) => a.isDefault)
    ?? [...usable].filter((a) => a.lastUsedAt).sort((a, b) => b.lastUsedAt!.localeCompare(a.lastUsedAt!))[0]
    ?? usable[0]
    ?? null
}

/** What a browser kept is a list of addresses, checked again in case it was edited by hand. */
export function isAddressList(value: unknown): value is SavedAddress[] {
  return Array.isArray(value) && value.every((a) => {
    if (!a || typeof a !== 'object') return false
    const r = a as Record<string, unknown>
    return ['id', 'name', 'line1', 'city', 'region', 'postalCode', 'country'].every((k) => typeof r[k] === 'string')
      && (r.company === undefined || typeof r.company === 'string')
      && (r.lastUsedAt === undefined || typeof r.lastUsedAt === 'string')
      && (r.isDefault === undefined || typeof r.isDefault === 'boolean')
  })
}
