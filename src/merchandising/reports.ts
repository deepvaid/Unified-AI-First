// A store's Merchandise Cloud report: what it sold, the part search, collections and recommendations
// brought, and the rows behind each. Pure — tests/merchandising/reports.test.ts.
//
// A store with a catalogue of its own has no report written for it, so `storeReport` works one out
// from what the store states (its revenue) and what it sells (its products, best seller first): the
// terms are the store's own categories and product words, the collections its own, the widgets the
// engines it has switched on. Revenue is shared out first and every count follows from it, so the
// rows add up to no more than Merchandise Cloud's part, and that to no more than the store sold.

export interface StoreReport {
  snapshot: {
    revenue: number
    mcRevenue: number
    avgOrderValue: number
    productsSold: number
    visits: number
    uniqueVisitors: number
  }
  searchReport: {
    queries: Array<{ term: string; count: number; ctr: number; conversion: number; revenue: number }>
    noResultQueries: Array<{ term: string; count: number }>
  }
  collectionsReport: {
    rows: Array<{ collection: string; views: number; revenue: number; conversion: number }>
  }
  recommendationsReport: {
    rows: Array<{ engine: string; impressions: number; clicks: number; revenue: number }>
  }
}

export interface ReportProduct {
  title: string
  price: number
  category: string
  /** The collections the product is in. */
  tags: string[]
}

export interface ReportInput {
  /** Keeps the rates the same on every load: the store's id. */
  seed: string
  /** What the store sold in the period, in its own currency. */
  revenue: number
  /** The store's products, best seller first. */
  products: ReportProduct[]
  /** The recommendation engines the store has switched on, by name. */
  engines: string[]
  /** Queries the store already sends to a page: never listed as finding nothing. */
  redirected: string[]
}

/** How many rows a report lists. */
const TOP = 6
/** What shoppers type into any store's search that no product answers. */
const SERVICE_QUERIES = ['gift card', 'discount code', 'track my order', 'returns', 'store locator', 'student discount', 'price match', 'free shipping']
const SMALL_WORDS = new Set(['with', 'from', 'pack', 'size', 'that', 'this', 'your', 'free'])
/** Collections a store arranges ("New in", "Best sellers", "Sale"): shoppers browse them, they do not type them. */
const SHELF = /^(new|best|sale|deal|subscri|featured|all\b)/

/** A steady number between 0 and 1 for a text. */
function steady(text: string): number {
  let hash = 7
  for (const letter of text) hash = (hash * 31 + letter.charCodeAt(0)) % 9973
  return hash / 9973
}

const round1 = (n: number): number => Math.round(n * 10) / 10
const clean = (text: string): string => text.trim().toLowerCase()
const wordsOf = (text: string): string[] => clean(text).split(/[^a-z0-9]+/).filter(Boolean)
/** "tops" and "top" are one term. */
const stem = (term: string): string => term.replace(/s$/, '')

/** "$48.2K" → 48200: the revenue a store's own page states. Unreadable: 0. */
export function statedAmount(text: string): number {
  const read = /([\d,.]+)\s*([KM])?/i.exec(text)
  if (!read) return 0
  const amount = Number.parseFloat(read[1]!.replace(/,/g, ''))
  const times = read[2]?.toUpperCase() === 'M' ? 1_000_000 : read[2] ? 1_000 : 1
  return Number.isFinite(amount) ? Math.round(amount * times) : 0
}

/** The largest rows of `shares`, each with its part of `amount`. */
function topShares(shares: Map<string, number>, amount: number): Array<{ name: string; revenue: number }> {
  const total = [...shares.values()].reduce((sum, share) => sum + share, 0)
  if (total <= 0) return []
  return [...shares]
    .sort((a, b) => b[1] - a[1])
    .slice(0, TOP)
    .map(([name, share]) => ({ name, revenue: Math.round((amount * share) / total) }))
    .filter((row) => row.revenue > 0)
}

/** The part of Merchandise Cloud's revenue a written report's rows come to: the long tail that is not listed is the rest. */
const LISTED = 0.85

/**
 * A report written as rows (the scooter shop's, the fashion store's) for what the store sold. The
 * rows keep their sizes against each other and their rates; together they come to `LISTED` of what
 * Merchandise Cloud brought, and every count follows from its row's revenue.
 */
export function reportForSales(written: StoreReport, sold: StoreReport['snapshot']): StoreReport {
  const { queries, noResultQueries } = written.searchReport
  const collections = written.collectionsReport.rows
  const engines = written.recommendationsReport.rows
  const listed = [...queries, ...collections, ...engines].reduce((sum, row) => sum + row.revenue, 0)
  if (listed <= 0 || sold.mcRevenue <= 0 || sold.avgOrderValue <= 0) {
    return { snapshot: sold, searchReport: { queries: [], noResultQueries: [] }, collectionsReport: { rows: [] }, recommendationsReport: { rows: [] } }
  }
  const scale = (sold.mcRevenue * LISTED) / listed
  const revenueOf = (row: { revenue: number }): number => Math.round(row.revenue * scale)
  // The searches or views it takes: the orders the revenue stands for, at the row's conversion.
  const count = (row: { revenue: number; conversion: number }): number => Math.round(revenueOf(row) / ((row.conversion / 100) * sold.avgOrderValue))
  const orders = scale * (written.snapshot.avgOrderValue / sold.avgOrderValue)
  const visits = sold.visits / written.snapshot.visits
  return {
    snapshot: sold,
    searchReport: {
      queries: queries.map((row) => ({ ...row, revenue: revenueOf(row), count: count(row) })).sort((a, b) => b.count - a.count),
      noResultQueries: noResultQueries.map((row) => ({ ...row, count: Math.max(1, Math.round(row.count * visits)) })),
    },
    collectionsReport: { rows: collections.map((row) => ({ ...row, revenue: revenueOf(row), views: count(row) })) },
    recommendationsReport: { rows: engines.map((row) => ({ ...row, revenue: revenueOf(row), clicks: Math.round(row.clicks * orders), impressions: Math.round(row.impressions * orders) })) },
  }
}

/** The store's report, or null when it has sold nothing or has no priced product. */
export function storeReport(input: ReportInput): StoreReport | null {
  const products = input.products.filter((p) => p.price > 0)
  if (input.revenue <= 0 || products.length === 0) return null
  const rate = (name: string): number => steady(`${input.seed}:${name}`)

  // What each product brought: the earlier in the store's order, the more it sells.
  const sales = products.map((p, index) => p.price / (index + 2))
  const allSales = sales.reduce((sum, amount) => sum + amount, 0)
  const share = sales.map((amount) => amount / allSales)
  const productsSold = Math.max(1, Math.round(products.reduce((sum, p, i) => sum + (input.revenue * share[i]!) / p.price, 0)))
  const orders = Math.max(1, Math.round(productsSold / (1.25 + rate('basket') * 0.5)))
  const avgOrderValue = Math.round((input.revenue / orders) * 100) / 100
  const visits = Math.round(orders / (0.024 + rate('visits') * 0.014))

  const mcRevenue = Math.round(input.revenue * (0.38 + rate('share') * 0.1))
  const recommended = input.engines.length > 0 ? 0.18 : 0
  const searchPart = mcRevenue * (1 - recommended) * 0.54
  const collectionPart = mcRevenue * (1 - recommended) * 0.46
  const count = (revenue: number, ratePct: number): number => Math.max(1, Math.round(revenue / ((ratePct / 100) * avgOrderValue)))

  // Search terms: the store's categories and collections, and the words its product names share.
  const titleWords = new Map<string, number>()
  for (const p of products) for (const word of new Set(wordsOf(p.title))) titleWords.set(word, (titleWords.get(word) ?? 0) + 1)
  const candidates = [
    ...products.flatMap((p) => [p.category, ...p.tags].map(clean)).filter((name) => !SHELF.test(name)),
    ...[...titleWords].filter(([word, n]) => n >= 2 && word.length >= 4 && !/^\d/.test(word) && !SMALL_WORDS.has(word)).map(([word]) => word),
  ].filter(Boolean)
  const termShares = new Map<string, number>()
  const seen = new Set<string>()
  for (const term of candidates) {
    if (seen.has(stem(term))) continue
    seen.add(stem(term))
    const words = wordsOf(term)
    const found = products.reduce((sum, p, i) => {
      const text = wordsOf([p.title, p.category, ...p.tags].join(' ')).map(stem)
      return words.every((word) => text.includes(stem(word))) ? sum + share[i]! : sum
    }, 0)
    if (found > 0) termShares.set(term, found)
  }
  // The listed terms are most of what search brought; the long tail of other queries is the rest.
  const queries = topShares(termShares, searchPart * 0.8).map(({ name, revenue }) => {
    const conversion = round1(2.6 + rate(`convert:${name}`) * 3.8)
    return { term: name, count: count(revenue, conversion), ctr: round1(27 + rate(`click:${name}`) * 18), conversion, revenue }
  }).sort((a, b) => b.count - a.count)

  const sold = new Set(products.flatMap((p) => wordsOf([p.title, p.category, ...p.tags].join(' ')).map(stem)))
  const redirected = input.redirected.map(clean)
  const noResultQueries = SERVICE_QUERIES
    .filter((query) => !redirected.some((r) => r.includes(query) || query.includes(r)))
    .filter((query) => !wordsOf(query).every((word) => sold.has(stem(word))))
    // Which four differs from store to store.
    .sort((a, b) => rate(`asked:${a}`) - rate(`asked:${b}`))
    .slice(0, 4)
    .map((term, index) => ({ term, count: Math.max(1, Math.round(visits * (0.0042 - index * 0.0008) * (0.8 + rate(`none:${term}`) * 0.4))) }))
    .sort((a, b) => b.count - a.count)

  // A product in two collections is browsed from both.
  const collectionShares = new Map<string, number>()
  products.forEach((p, i) => {
    for (const name of new Set(p.tags.map((tag) => tag.trim()).filter(Boolean))) collectionShares.set(name, (collectionShares.get(name) ?? 0) + share[i]!)
  })
  const collections = topShares(collectionShares, collectionPart).map(({ name, revenue }) => {
    const conversion = round1(2.4 + rate(`browse:${name}`) * 3.6)
    return { collection: name, views: count(revenue, conversion), revenue, conversion }
  })

  const engineShares = new Map(input.engines.map((name) => [name, 1 + rate(`engine:${name}`)]))
  const engines = topShares(engineShares, mcRevenue * recommended).map(({ name, revenue }) => {
    const clicks = count(revenue, 7 + rate(`buy:${name}`) * 6)
    return { engine: name, impressions: Math.round(clicks / (0.055 + rate(`seen:${name}`) * 0.04)), clicks, revenue }
  })

  return {
    snapshot: { revenue: input.revenue, mcRevenue, avgOrderValue, productsSold, visits, uniqueVisitors: Math.round(visits * (0.66 + rate('unique') * 0.08)) },
    searchReport: { queries, noResultQueries },
    collectionsReport: { rows: collections },
    recommendationsReport: { rows: engines },
  }
}

/** A store's sales in the period, cut by what brought them. The parts add up to the revenue. */
export interface RevenueSplit {
  search: number
  collections: number
  recommendations: number
  /** Merchandise Cloud's part that no listed row accounts for: the long tail of queries and shelves. */
  other: number
  /** What sold without Merchandise Cloud. */
  without: number
}

export function revenueSplit({ snapshot, searchReport, collectionsReport, recommendationsReport }: StoreReport): RevenueSplit {
  const total = (rows: { revenue: number }[]): number => rows.reduce((sum, row) => sum + row.revenue, 0)
  const search = total(searchReport.queries)
  const collections = total(collectionsReport.rows)
  const recommendations = total(recommendationsReport.rows)
  return {
    search,
    collections,
    recommendations,
    other: Math.max(0, snapshot.mcRevenue - search - collections - recommendations),
    without: Math.max(0, snapshot.revenue - snapshot.mcRevenue),
  }
}
