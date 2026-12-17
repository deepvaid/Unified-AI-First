import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { explainStorefront, rankProducts, reasonFor, strengthOf } from '../../src/merchandising/searchPreview.ts'
import type { PreviewProduct, PreviewRule, SearchSetup } from '../../src/merchandising/searchPreview.ts'
import { NO_SEARCH_RULES, searchStore } from '../../src/storefront/search.ts'
import type { SearchRules } from '../../src/storefront/search.ts'

const product = (id: string, title: string, over: Partial<PreviewProduct> = {}): PreviewProduct =>
  ({ id, title, brand: 'Gripwell', category: 'Accessories', tags: [], popularity: 50, ...over })

const PRODUCTS: PreviewProduct[] = [
  product('p1', 'Commuter Helmet', { category: 'Helmets', tags: ['safety'], popularity: 90 }),
  product('p2', 'Kids Helmet', { category: 'Helmets', brand: 'Northline', popularity: 40 }),
  product('p3', 'Folding Lock', { category: 'Locks', tags: ['security'], popularity: 70 }),
  product('p4', 'Chain Lock', { category: 'Locks', popularity: 30 }),
  product('p5', 'Helmet Light', { category: 'Lights', popularity: 60 }),
  product('p6', 'Bell', { popularity: 100 }),
]

const rule = (over: Partial<PreviewRule> = {}): PreviewRule =>
  ({ id: 'r1', name: 'Boost helmets', terms: ['helmet'], status: 'active', conditions: [{ id: 'c1', action: 'promote', weight: 70, field: 'Category', values: ['Helmets'] }], ...over })

const setup = (over: Partial<SearchRules> = {}, merchRules: PreviewRule[] = []): SearchSetup =>
  ({ products: PRODUCTS, rules: { ...NO_SEARCH_RULES, ...over }, merchRules })

const ids = (rows: { product: PreviewProduct }[]): string[] => rows.map((row) => row.product.id)

describe('ranking where no storefront search decides', () => {
  it('lists every product by popularity when nothing is typed', () => {
    const rows = rankProducts(setup(), '')
    assert.equal(rows.length, PRODUCTS.length)
    assert.equal(rows[0]!.product.id, 'p6')
    assert.deepEqual(rows.map((row) => row.rank), [1, 2, 3, 4, 5, 6])
    assert.ok(rows.every((row) => row.fields.every((f) => !f.matched) && row.searchScore === 0))
  })

  it('finds a product by the fields the query is in, and scores the match', () => {
    const rows = rankProducts(setup(), 'helmet')
    assert.deepEqual(ids(rows).sort(), ['p1', 'p2', 'p5'])
    const commuter = rows.find((row) => row.product.id === 'p1')!
    assert.deepEqual(commuter.fields.filter((f) => f.matched).map((f) => f.field), ['Title', 'Category'])
    assert.equal(commuter.searchScore, 70)
    assert.equal(rows.find((row) => row.product.id === 'p5')!.searchScore, 50)
  })

  it('reads words as the storefront does: plurals, filler words, the start of a word', () => {
    assert.deepEqual(ids(rankProducts(setup(), 'Locks')).sort(), ['p3', 'p4'])
    assert.deepEqual(ids(rankProducts(setup(), 'a lock for my bike')), [])
    assert.deepEqual(ids(rankProducts(setup(), 'something with a helm')).sort(), ['p1', 'p2', 'p5'])
    assert.deepEqual(rankProducts(setup(), 'zzxq'), [])
  })

  it('orders by the final score, which is the sum of its parts', () => {
    const rows = rankProducts(setup(), 'helmet')
    for (const row of rows) assert.equal(row.finalScore, Math.round((row.searchScore + row.popularityScore + row.queryPopularityScore) * 10) / 10)
    assert.deepEqual(rows.map((row) => row.finalScore), [...rows.map((row) => row.finalScore!)].sort((a, b) => b - a))
  })

  it('works the same figures out on every load', () => {
    assert.deepEqual(rankProducts(setup(), 'lock'), rankProducts(setup(), 'lock'))
  })

  it('puts the products of a pin for the query first, in the pin\'s order, whatever the query finds', () => {
    const rows = rankProducts(setup({ pins: [{ query: 'Helmet', pinnedProductIds: ['p6', 'p2'] }] }), 'helmet')
    assert.deepEqual(ids(rows).slice(0, 2), ['p6', 'p2'])
    assert.deepEqual(rows.slice(0, 2).map((row) => row.pinnedTo), [1, 2])
    assert.equal(rows[2]!.pinnedTo, undefined)
    assert.match(reasonFor(rows[0]!), /manually pinned/)
    // A pin is for its own query only.
    assert.ok(rankProducts(setup({ pins: [{ query: 'helmet', pinnedProductIds: ['p6'] }] }), 'lock').every((row) => !row.pinnedTo))
  })

  it('never lists a blacklisted product, pinned or not', () => {
    const rows = rankProducts(setup({ hiddenProductIds: ['p1'], pins: [{ query: 'helmet', pinnedProductIds: ['p1', 'p2'] }] }), 'helmet')
    assert.ok(!ids(rows).includes('p1'))
    assert.equal(rows[0]!.product.id, 'p2')
    assert.equal(rows[0]!.pinnedTo, 1)
  })

  it('finds a product through an enabled synonym, and says which', () => {
    const synonyms: SearchRules['synonyms'] = [{ status: 'active', type: 'one_way', queries: ['padlock'], leadsTo: ['lock'] }]
    const rows = rankProducts(setup({ synonyms }), 'padlock')
    assert.deepEqual(ids(rows).sort(), ['p3', 'p4'])
    assert.ok(rows.every((row) => row.synonym === 'lock'))
    // What the shopper typed outweighs what a synonym added.
    assert.ok(rows[0]!.searchScore < rankProducts(setup(), 'lock')[0]!.searchScore)
    assert.deepEqual(rankProducts(setup({ synonyms: [{ ...synonyms[0]!, status: 'inactive' }] }), 'padlock'), [])
    assert.ok(rankProducts(setup({ synonyms }), 'lock').every((row) => !row.synonym))
  })

  it('lifts the products an active rule for the query promotes', () => {
    const plain = rankProducts(setup(), 'helmet')
    const rows = rankProducts(setup({}, [rule()]), 'helmet')
    const light = rows.find((row) => row.product.id === 'p5')!
    assert.equal(rows.at(-1)!.product.id, 'p5')
    assert.deepEqual(light.rules, [])
    const kids = rows.find((row) => row.product.id === 'p2')!
    assert.deepEqual(kids.rules, [{ id: 'c1', name: 'Boost helmets', type: 'Promote (+70)', by: 'Category: Helmets', lift: 70 }])
    assert.equal(kids.finalScore, plain.find((row) => row.product.id === 'p2')!.finalScore! + 70)
    assert.match(reasonFor(kids), /actively boosted by merchandising rules/)
    assert.equal(reasonFor(light), 'because of its query match and popularity.')
  })

  it('leaves a rule out when it is inactive or for another query', () => {
    assert.ok(rankProducts(setup({}, [rule({ status: 'inactive' })]), 'helmet').every((row) => !row.rules.length))
    assert.ok(rankProducts(setup({}, [rule({ terms: ['safety'] })]), 'helmet').every((row) => !row.rules.length))
  })

  it('keeps or drops products by a rule\'s include and exclude conditions, and buries by a negative weight', () => {
    const only = rule({ conditions: [{ id: 'c2', action: 'include', field: 'Category', values: ['Helmets'] }] })
    assert.deepEqual(ids(rankProducts(setup({}, [only]), 'helmet')).sort(), ['p1', 'p2'])
    const without = rule({ conditions: [{ id: 'c3', action: 'exclude', field: 'Brand', values: ['Northline'] }] })
    assert.deepEqual(ids(rankProducts(setup({}, [without]), 'helmet')).sort(), ['p1', 'p5'])
    const bury = rule({ conditions: [{ id: 'c4', action: 'promote', weight: -99, field: 'Category', values: ['Helmets'] }] })
    const rows = rankProducts(setup({}, [bury]), 'helmet')
    assert.equal(rows[0]!.product.id, 'p5')
    assert.equal(rows[1]!.rules[0]!.type, 'Promote (-99)')
    assert.equal(reasonFor(rows[1]!), 'because of its query match and popularity.')
  })

  it('names a match strong, medium or low', () => {
    assert.deepEqual([70, 50, 49, 20, 19, 0].map(strengthOf), ['Strong', 'Strong', 'Medium', 'Medium', 'Low', 'Low'])
  })
})

describe('explaining a store\'s own storefront search', () => {
  // A store's own products: their collections are their tags, and the storefront reads the subtitle and description too.
  const OWN: PreviewProduct[] = [
    product('101', 'Merino Sweater', { tags: ['Knitwear', 'Women'], popularity: 4, subtitle: 'A soft crew neck' }),
    product('102', 'Linen Shirt', { tags: ['Shirts'], popularity: 3, description: 'Light enough to wear under a sweater.' }),
    product('103', 'Wool Scarf', { tags: ['Accessories'], popularity: 2 }),
    product('104', 'Cotton Sweater', { tags: ['Knitwear'], popularity: 1 }),
  ]
  const searchable = OWN.map((p) => ({ id: Number(p.id), name: p.title, price: '0', collections: p.tags, detail: { subtitle: p.subtitle, description: p.description } }))
  const storefront = (query: string, rules: Partial<SearchRules> = {}) => {
    const result = searchStore(query, searchable, { ...NO_SEARCH_RULES, ...rules })
    return { result, rows: explainStorefront(OWN, query, { ids: result.products.map((p) => String(p.id)), pinnedIds: result.pinnedIds.map(String), alsoSearched: result.alsoSearched }) }
  }

  it('keeps the storefront\'s order and ranks by it', () => {
    const { result, rows } = storefront('sweater')
    assert.deepEqual(ids(rows), result.products.map((p) => String(p.id)))
    assert.deepEqual(ids(rows), ['101', '104', '102'])
    assert.deepEqual(rows.map((row) => row.rank), [1, 2, 3])
  })

  it('gives the storefront\'s relevance as the search score, so the order follows it, and no final score', () => {
    const { rows } = storefront('sweater')
    assert.deepEqual(rows.map((row) => row.searchScore), [...rows.map((row) => row.searchScore)].sort((a, b) => b - a))
    assert.ok(rows.every((row) => row.searchScore > 0 && row.finalScore === undefined && !row.rules.length))
    // Equal matches: the store's own order, which is its popularity, settles it.
    assert.equal(rows[0]!.searchScore, rows[1]!.searchScore)
    assert.ok(rows[0]!.popularityScore > rows[1]!.popularityScore)
  })

  it('says which of the fields the storefront reads hold the query', () => {
    const { rows } = storefront('sweater')
    assert.deepEqual(rows[0]!.fields.map((f) => f.field), ['Title', 'Collections', 'Subtitle', 'Description'])
    assert.deepEqual(rows[0]!.fields.filter((f) => f.matched).map((f) => f.field), ['Title'])
    assert.deepEqual(rows[2]!.fields.filter((f) => f.matched).map((f) => f.field), ['Description'])
  })

  it('marks the products a pin put first', () => {
    const { rows } = storefront('sweater', { pins: [{ query: 'sweater', pinnedProductIds: ['103'] }] })
    assert.equal(rows[0]!.product.id, '103')
    assert.equal(rows[0]!.pinnedTo, 1)
    assert.match(reasonFor(rows[0]!), /manually pinned/)
    assert.equal(rows[1]!.pinnedTo, undefined)
  })

  it('names the synonym that found a product', () => {
    const { rows } = storefront('jumper', { synonyms: [{ status: 'active', type: 'one_way', queries: ['jumper'], leadsTo: ['sweater'] }] })
    assert.deepEqual(ids(rows), ['101', '104', '102'])
    assert.ok(rows.every((row) => row.synonym === 'sweater'))
    assert.deepEqual(rows[0]!.fields.filter((f) => f.matched).map((f) => f.field), ['Title'])
  })

  it('lists what it is given for an empty query, with nothing matched', () => {
    const rows = explainStorefront(OWN, '', { ids: OWN.map((p) => p.id), pinnedIds: [], alsoSearched: [] })
    assert.deepEqual(ids(rows), ['101', '102', '103', '104'])
    assert.ok(rows.every((row) => row.searchScore === 0 && row.fields.every((f) => !f.matched)))
  })
})
