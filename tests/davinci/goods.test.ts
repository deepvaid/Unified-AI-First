// Prices, a product's place in the store, stock and draft orders (src/davinci/jobs/): what a request says, that it can be
// written out and read the same way again, which product and place a name fits, and what an answer or a short message changes.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { answerJob, jobAsked } from '../../src/davinci/jobs/ask.ts'
import { draftSaid, goodsAsked, goodsFollowOn, goodsSaid, twoRequests, type GoodsAsk } from '../../src/davinci/jobs/goods.ts'
import { closest, pickedFrom, productsCalled, type ProductNamed, type Sellable } from '../../src/davinci/jobs/products.ts'
import { placesCalled } from '../../src/davinci/jobs/stock.ts'
import { followOn, splitRequests } from '../../src/davinci/followOn.ts'
import { isAside, routePrompt } from '../../src/davinci/promptRouting.ts'
import { locations } from '../../src/commerce/stockLocations.ts'
import { CATALOGUE } from '../../src/business/catalogue.ts'
import { ctx } from './fixtures.ts'
import { SENTENCES } from './goodsSentences.ts'

const NOW = new Date(2026, 11, 26, 11)

const product = (p: ProductNamed | null): string => (!p ? '-' : p.by === 'shown' ? (p.nth ? `it #${p.nth}` : 'it') : p.by === 'many' ? `many: ${p.said}` : `${p.name}${p.every ? ', every one' : ''}`)
function words(ask: GoodsAsk): string {
  switch (ask.job) {
    case 'set-price': return `price [${product(ask.product)}] ${ask.to !== null ? `to ${ask.to}` : ask.by ? `by ${ask.by.value}${ask.by.unit === 'percent' ? '%' : ask.by.unit === 'money' ? ' money' : ' ?'}` : '?'}${ask.way ? ` ${ask.way}` : ''}${ask.currency && ask.currency !== '$' ? ` ${ask.currency}` : ''}${ask.unclear ? ` unclear: ${ask.unclear}` : ''}`
    case 'set-shown': return `${ask.shown ? 'show' : ask.draft ? 'unpublish' : 'hide'} [${product(ask.product)}]${ask.where ? ` at ${ask.where}` : ''}${ask.unclear ? ` unclear: ${ask.unclear}` : ''}`
    case 'find-product': return `look [${product(ask.product)}] ${ask.about}${ask.at ? ` at ${ask.at}` : ''}`
    case 'new-draft': return `draft [${ask.customer ?? '-'}]${ask.lines.map((line) => ` ${line.qty}${line.one ? '?' : ''} × ${line.name}`).join(',')}${ask.again ? ' as last time' : ''}${ask.shipping ? ` ${ask.shipping}` : ''}${ask.discount ? ` ${ask.discount.value}${ask.discount.type === 'Percentage' ? '%' : ' money'} off` : ''}`
    default: return `${ask.way ?? 'move'} ${ask.units ?? '?'} [${product(ask.product)}]${ask.from ? ` from ${ask.from}` : ''}${ask.to ? ` to ${ask.to}` : ''}${ask.at ? ` at ${ask.at}` : ''}${ask.reason ? `: ${ask.reason}` : ''}${ask.unclear ? ` unclear: ${ask.unclear}` : ''}`
  }
}
const says = (text: string): string => {
  const read = goodsAsked(text)
  return read ? `${read.sure ? '' : 'maybe '}${words(read.ask)}` : ''
}

for (const [about, rows] of Object.entries(SENTENCES)) {
  test(`${rows.length} sentences about ${about} are read as they were meant`, () => {
    for (const [said, read] of rows) assert.equal(says(said), read, said)
  })
}

test('a request written out in full is read as the same request again', () => {
  const NAME = 'Halocap Urban Helmet - Sand'
  for (const [said] of Object.values(SENTENCES).flat()) {
    const ask = goodsAsked(said)?.ask
    if (!ask || ('unclear' in ask && ask.unclear) || ('where' in ask && ask.where)) continue
    if (ask.job === 'new-draft') {
      const again = goodsAsked(draftSaid(ask))?.ask
      assert.ok(again?.job === 'new-draft', draftSaid(ask))
      assert.deepEqual({ ...again, lines: again.lines.map(({ qty, name }) => ({ qty, name })) }, { ...ask, lines: ask.lines.map(({ qty, name }) => ({ qty, name })) }, said)
      continue
    }
    if (ask.product?.by === 'many') continue
    const full = goodsSaid(ask, NAME)
    const again = goodsAsked(full)?.ask
    assert.ok(again && 'product' in again && again.product?.by === 'name' && again.product.name === NAME, `${said} → ${full}`)
    const plain = (text: string) => text.replace(/\[.*?\]/, '').replace(/[“”]/g, '').replace(/ (?:up|down)(?= |$)/, '')
    if (ask.job !== 'find-product') assert.equal(plain(words(again)), plain(words(ask)), `${said} → ${full}`)
  }
})

// ── Which product ────────────────────────────────────────────────────────────

const shop: Sellable[] = [
  ...CATALOGUE.map((item, i) => ({ id: 1000 + i, name: item.name, sku: `SKU-${10000 + i}`, stores: [], variants: [] })),
  { id: 2001, name: 'Unwind', sku: 'VTH-UNW', stores: ['Vitaheal (demo)'], variants: [{ id: 1, title: 'Can', sku: 'VTH-UNW-CAN' }, { id: 2, title: 'Bag', sku: 'VTH-UNW-BAG' }] },
  { id: 2017, name: 'Unwind Starter Kit', sku: 'VTH-UNW-KIT', stores: ['Vitaheal (demo)'], variants: [] },
  { id: 2010, name: 'Daily Greens', sku: 'VTH-GRN', stores: ['Vitaheal (demo)'], variants: [] },
  { id: 7002, name: 'Daily Greens', sku: 'DB-GRN', stores: ['Daybloom (demo)'], variants: [] },
  { id: 3003, name: 'Breton Stripe Top', sku: 'NF-BRT', stores: ['Northfold (demo)'], variants: ['Navy Stripe / S', 'Navy Stripe / M', 'Black Stripe / S', 'Black Stripe / M'].map((title, i) => ({ id: 11 + i, title, sku: `NF-BRT-${i}` })) },
  { id: 5006, name: 'Weave Wool Rug', sku: 'LM-RUG', stores: ['Lumos Home (demo)'], variants: [{ id: 21, title: '5 × 8 ft', sku: 'R58' }, { id: 22, title: '8 × 10 ft', sku: 'R810' }] },
]
const fits = (said: string): string => productsCalled(said, shop).map(({ id, variants }) => `${id}${variants ? `:${variants.join(',')}` : ''}`).join(' ')

test('a name fits a product word for word, or no product at all', () => {
  const cases: Record<string, string> = {
    'glide 350': '1003', 'Boltline Glide': '1003', 'the glide': '1003', 'SKU-10003': '1003', 'sku 10003': '1003',
    'urban helmet': '1010 1011', 'urban helmets in sand': '1011', 'Halocap Urban Helmet - Sand': '1011', 'light up helmet': '1012', 'lightup helmet': '1012',
    '10 inch inner tube': '1023', '10-inch inner tubes': '1023', '42V charger': '1025',
    // A word that is in no product's name is never passed over.
    'red glide 350': '', 'glide 500': '', 'trail lamp': '', 'glide 350 for vips': '',
    // A name said in full is that product.
    unwind: '2001', 'unwind can': '2001:1', 'unwind kit': '2017',
    'daily greens': '2010 7002', 'daily greens daybloom': '7002', 'daily greens vitaheal': '2010',
    'breton stripe top': '3003', 'breton top navy': '3003:11,12', 'breton top navy M': '3003:12', 'breton stripe top in medium': '3003:12,14', 'breton top green': '', 'NF-BRT-2': '3003:13',
    'weave wool rug 8 x 10 ft': '5006:22', 'weave wool rug 5 × 8 ft': '5006:21', 'wool rug 8 by 12': '',
    // A color alone names nothing.
    navy: '', 'the black one': '1010',
  }
  for (const [said, want] of Object.entries(cases)) assert.equal(fits(said), want, said)
})

test('what is nearest is offered, unless half the shop is as near', () => {
  const near = (said: string) => closest(said, shop).map((id) => shop.find((entry) => entry.id === id)!.name)
  assert.deepEqual(near('glide 500'), ['Boltline Trail 500 Off-Road Scooter', 'Boltline Glide 350 Electric Scooter'])
  assert.deepEqual(near('the scooter thing'), [])
  assert.deepEqual(near('zebra'), [])
})

test('an answer picks from what was listed', () => {
  const listed = [{ name: 'Halocap Urban Helmet - Matte Black' }, { name: 'Halocap Urban Helmet - Sand' }]
  assert.deepEqual(pickedFrom('the sand one', listed), [listed[1]])
  assert.deepEqual(pickedFrom('black', listed), [listed[0]])
  assert.deepEqual(pickedFrom('the red one', listed), [])
  assert.deepEqual(pickedFrom('helmet', listed), listed)
  assert.deepEqual(pickedFrom('size medium', [{ name: 'Top Navy S' }, { name: 'Top Navy M' }]), [{ name: 'Top Navy M' }])
})

test('a place is known by its name, its town and its state', () => {
  const places = [...locations, { id: 'Oxford Warehouse', name: 'Oxford Warehouse' }]
  const named = (said: string) => placesCalled(said, places).map(({ name }) => name)
  const cases: Record<string, string[]> = {
    Texas: ['Retail Hub - TX'], 'the Texas hub': ['Retail Hub - TX'], Dallas: ['Retail Hub - TX'], florida: ['Main Warehouse - FL'], 'the Florida warehouse': ['Main Warehouse - FL'],
    'the main warehouse': ['Main Warehouse - FL'], bondi: ['Bondi Junction'], 'the Bondi store': ['Bondi Junction'], California: ['Secondary Node - CA'], 'New York': ['SoHo Flagship'], soho: ['SoHo Flagship'],
    Auckland: ['Newmarket'], Vancouver: ['Robson Street'], 'Oxford Warehouse': ['Oxford Warehouse'], mars: [], 'the bondi warehouse': [],
    'the warehouse': ['Main Warehouse - FL', 'Secondary Node - CA', 'Retail Hub - TX', 'Oxford Warehouse'],
  }
  for (const [said, want] of Object.entries(cases)) assert.deepEqual(named(said), want, said)
})

// ── Answers, and short messages after a card ─────────────────────────────────

test('an answer fills in the one thing that was asked, and a new request is none', () => {
  const answer = (said: string, slot: string, text: string, of?: string[]) => { const ask = answerJob(said, slot, text, NOW, of); return ask ? words(ask as GoodsAsk) : null }
  assert.equal(answer('Change a price', 'product', 'the glide 350'), 'price [glide 350] ?')
  assert.equal(answer('Change the price of “Glide 350”', 'price', '399'), 'price [Glide 350] to 399')
  assert.equal(answer('Change the price of “Glide 350”', 'price', '10% less'), 'price [Glide 350] by -10% down')
  assert.equal(answer('Change the price of “Glide 350”', 'price', 'make it $399'), 'price [Glide 350] to 399')
  assert.equal(answer('Raise the price of “Glide 350” by 20', 'unit', 'percent'), 'price [Glide 350] by 20% up')
  assert.equal(answer('Put “Weave Wool Rug” at $299', 'product', 'all of them'), 'price [Weave Wool Rug, every one] to 299')
  assert.equal(answer('Move 10 “Glide 350”', 'to', 'to Texas'), 'move 10 [Glide 350] to Texas')
  assert.equal(answer('Move “Glide 350” to “Bondi Junction”', 'units', 'all of them'), 'move all [Glide 350] to Bondi Junction')
  assert.equal(answer('Take 3 units of “Glide 350” off the stock', 'at', 'Bondi'), 'off 3 [Glide 350] at Bondi')
  assert.equal(answer('Take 3 units of “Glide 350” off the stock in “Bondi Junction”', 'reason', 'they broke'), 'off 3 [Glide 350] at Bondi Junction: Damaged')
  assert.equal(answer('Make a draft order', 'customer', 'Northside Tire & Brake'), 'draft [Northside Tire & Brake]')
  assert.equal(answer('Make a draft order for “Northside Tire & Brake”', 'lines', '4 cabin air filters and a battery'), 'draft [Northside Tire & Brake] 4 × cabin air filters, 1 × battery')
  assert.equal(answer('Make a draft order for “Northside Tire & Brake”', 'lines', 'same as last time'), 'draft [Northside Tire & Brake] as last time')
  // What was listed goes with it, for the caller to pick from.
  assert.deepEqual((answerJob('Put a product at $59', 'product', 'the sand one', NOW, ['1010', '1011']) as { product: unknown }).product, { by: 'name', name: 'sand one', among: ['1010', '1011'] })
  // The same request again, with more in it, is the answer. Another one is not.
  assert.equal(answer('Change a price', 'product', 'put the glide 350 at $399'), 'price [glide 350] to 399')
  for (const other of ['hide the glide 350 from the store', 'how many are left?', 'what is my revenue this week', 'mark order 128874 as shipped', 'create a segment of VIP customers', 'never mind that, show me around please and thank you so much']) assert.equal(answer('Change a price', 'product', other), null, other)
})

test('a short message after a card is about what is on it', () => {
  const price = 'Put “Glide 350” at $429'
  const move = 'Move 10 “Glide 350” from “Main Warehouse - FL” to “Retail Hub - TX”'
  const off = 'Take 3 units of “Glide 350” off the stock in “Bondi Junction”, correction'
  const draft = 'Make a draft order for “Northside Tire & Brake” with 4 × “Cabin Air Filter”'
  const cases: Array<[string, string, string | null]> = [
    [price, 'make it $439 instead', 'Put “Glide 350” at $439'], [price, 'no, 439', 'Put “Glide 350” at $439'], [price, '10% less', 'Lower the price of “Glide 350” by 10%'],
    [price, 'hide it', 'Hide “Glide 350” from the store'], [price, 'move 10 to Texas', 'Move 10 “Glide 350” to “Texas”'], [price, 'how many are left?', 'Stock of “Glide 350”'],
    ['Stock of “Glide 350”', 'put it at $429', price], ['Stock of “Glide 350”', 'take 3 off in bondi', 'Take 3 units of “Glide 350” off the stock in “bondi”'],
    [move, 'make it 5', 'Move 5 “Glide 350” from “Main Warehouse - FL” to “Retail Hub - TX”'], [move, 'from bondi instead', 'Move 10 “Glide 350” from “bondi” to “Retail Hub - TX”'], [move, 'to chadstone', 'Move 10 “Glide 350” from “Main Warehouse - FL” to “chadstone”'],
    [off, 'damaged', 'Take 3 units of “Glide 350” off the stock in “Bondi Junction”, damaged'], [off, 'make it 5', 'Take 5 units of “Glide 350” off the stock in “Bondi Junction”, correction'], [off, 'in soho', 'Take 3 units of “Glide 350” off the stock in “soho”, correction'],
    [draft, 'add 2 batteries', 'Make a draft order for “Northside Tire & Brake” with 4 × “Cabin Air Filter”, 2 × “batteries”'], [draft, 'express shipping', `${draft}, express shipping`], [draft, 'with 10% off', `${draft}, 10% off`],
    // About something else, or another product.
    [price, 'put the commuter max at $599', null], [price, 'what is my revenue this week', null], [price, 'change a price', null], [move, 'mark order 128874 as shipped', null], [draft, 'show me around', null], [draft, 'thanks', null],
  ]
  for (const [about, said, want] of cases) assert.equal(goodsFollowOn(said, about), want, `${about} >> ${said}`)
  // Through the door every message goes through.
  assert.equal(followOn('hide it', price), 'Hide “Glide 350” from the store')
  assert.equal(followOn('How’s revenue this week?', price), 'How’s revenue this week?')
  assert.equal(followOn('make it $10', 'Coupon SAVE20'), 'make it $10')
})

test('two requests are answered one at a time, and one with "and" in it is one', () => {
  const two = (text: string) => { const { first, next } = splitRequests(text, ctx()); return next ? [first, next] : [first] }
  assert.deepEqual(two('put the glide 350 at $429 and hide the commuter max'), ['put the glide 350 at $429', 'Hide the commuter max'])
  assert.deepEqual(two('hide the glide 350 from the store, then move 10 brass bells to texas'), ['hide the glide 350 from the store', 'Move 10 brass bells to texas'])
  assert.deepEqual(two('move 10 glide 350 to texas and mark order 128874 as shipped'), ['move 10 glide 350 to texas', 'Mark order 128874 as shipped'])
  for (const one of ['put the front and rear light set at $49', 'make a draft order for Olivia Murphy with 2 brass bells and 1 cable lock', 'put the glide 350 and the brass bell at $20', 'take 3 glide 350 off in bondi, damaged']) assert.deepEqual(two(one), [one])
  assert.equal(twoRequests('put “A and hide B” at $5', () => true), null)
})

test('a request only the shop can tell is asked last, and what is being drafted keeps its price', () => {
  const lane = (text: string) => { const route = routePrompt(text, ctx({ onDashboard: false })); return route.lane === 'job' ? route.ask.job : route.lane === 'intent' ? route.intent : route.lane }
  // Something else answers these, whatever they could mean of a product.
  for (const [said, want] of [['Take me to my contacts', 'navigate'], ['How’s revenue this week?', 'revenue'], ['Create a coupon for $10 off', 'new-coupon'], ['Refund $20 on order 128785', 'refund-order'], ['Which products are running low?', 'low-stock'], ['Add a product: linen shirt, $45', 'product'], ['Hide the revenue chart', 'navigate']] as const) assert.equal(lane(said), want, said)
  assert.equal(jobAsked('hide the glide 350', NOW), null)
  assert.equal(lane('hide the glide 350'), 'set-shown')
  assert.equal(jobAsked('hide the glide 350 from the store', NOW)?.job, 'set-shown')
  // While Da Vinci drafts a product, a price is the draft's.
  for (const said of ['set the price to $45', 'make it $45', 'change the price to 45']) assert.equal(isAside(said), false, said)
  assert.equal(isAside('hide the glide 350 from the store'), true)
})
