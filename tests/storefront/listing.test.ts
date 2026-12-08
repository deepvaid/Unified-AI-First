// How products read in a store's lists on the richer theme drawing (src/storefront/listing.ts),
// checked on the Northfold (demo) seed and on Vitaheal's, which must keep reading as products.

import { test } from 'node:test'
import assert from 'node:assert/strict'
import { NORTHFOLD_BLUEPRINT } from '../../src/storefront/demoStores/northfold.ts'
import { snapshotFor } from '../../src/storefront/demoStores/install.ts'
import { DEFAULT_GRID, addsDirectly, soldOutText, storeNoun, cardBadge, cardPhoto, cardPrice, choiceSummary, chosenColor, colorsOf, gridSettings, isNewArrival, isNewCollection, listingNoun, needsChoice, partNumber, soldOut, stockLine, unbrokenHyphens } from '../../src/storefront/listing.ts'
import { partNumberOf } from '../../src/storefront/productPage.ts'
import { TORQLINE_BLUEPRINT } from '../../src/storefront/demoStores/torqline.ts'
import { LUMOS_BLUEPRINT } from '../../src/storefront/demoStores/lumos.ts'
import { emptyFilters, facetGroups } from '../../src/storefront/facets.ts'
import type { CardProduct } from '../../src/storefront/listing.ts'
import { VITAHEAL_CHANNEL_ID, VITAHEAL_PLANS, VITAHEAL_THEME_STYLES, vitahealProducts } from '../../src/storefront/vitahealDemo.ts'
import { storefrontThemeVars } from '../../src/storefront/themeSections.ts'
import { plansForProduct } from '../../src/subscriptions/plans.ts'
import { contrastRatio } from '../../src/utils/brandContrast.ts'

const northfold = snapshotFor(NORTHFOLD_BLUEPRINT.homeChannel, 'northfold', '2026-11-20')
const torqline = snapshotFor(TORQLINE_BLUEPRINT.homeChannel, 'torqline', '2026-11-20')
const products = northfold.products as CardProduct[]
const byName = (name: string): CardProduct => {
  const product = northfold.products.find((p) => p.name === name)
  assert.ok(product, name)
  return product as CardProduct
}

test('a card shows the lowest price, and the sale price with the saving on the "was" price', () => {
  assert.deepEqual(cardPrice(byName('Linen Overshirt')), { price: '98.00', from: false })
  assert.deepEqual(cardPrice(byName('Washed Silk Blouse')), { price: '88.00', compareAt: '118.00', salePercent: 25, from: false })
  assert.deepEqual(cardPrice(byName('Cotton Cable Sweater')), { price: '118.00', compareAt: '148.00', salePercent: 20, from: false })
  // Only the two sale styles carry a "was" price.
  assert.deepEqual(products.filter((p) => cardPrice(p).compareAt).map((p) => p.id), [3006, 3008])
})

test('a card reads "From" when the variants differ in price, and prices the cheapest one in stock', () => {
  const tee = structuredClone(byName('Organic Cotton Tee'))
  tee.detail!.variantsList[0]!.price = '30.00'
  assert.deepEqual(cardPrice(tee), { price: '30.00', from: true })
  // That variant sells out: the card prices what can be bought.
  tee.detail!.variantsList[0]!.stock = { 'Oxford Warehouse': 0 }
  assert.equal(cardPrice(tee).price, '34.00')
  // A product without variants reads its own price and "was" price.
  assert.deepEqual(cardPrice({ id: 1, price: '20.00', compareAtPrice: '25.00', inventory: 3 }), { price: '20.00', compareAt: '25.00', salePercent: 20, from: false })
  assert.deepEqual(cardPrice({ id: 1, price: '20.00', compareAtPrice: '', inventory: 3 }), { price: '20.00', from: false })
})

test('colours come in the product\'s order with their swatches, and the chosen colour leads with its own photo', () => {
  const overshirt = byName('Linen Overshirt')
  assert.deepEqual(colorsOf(overshirt).map((c) => [c.name, c.key, c.hex]), [['Sand', 'sand', '#d2bf9f'], ['Black', 'black', '#1a1a1a'], ['Olive', 'olive', '#6b6b3f']])
  assert.equal(cardPhoto(overshirt), '/storefront/northfold/linen-overshirt-sand.jpg')
  assert.equal(cardPhoto(overshirt, chosenColor(overshirt, ['black'])), '/storefront/northfold/linen-overshirt-black.jpg')
  // The first chosen colour the product has wins; a colour it does not come in is passed over.
  assert.equal(chosenColor(overshirt, ['navy', 'olive', 'black'])?.name, 'Olive')
  assert.equal(chosenColor(overshirt, ['navy']), undefined)
  // A colour without photos of its own shows the product's first photo.
  const tee = byName('Heavyweight Pocket Tee')
  assert.equal(cardPhoto(tee, chosenColor(tee, ['black'])), '/storefront/northfold/heavyweight-pocket-tee-1.jpg')
  // The tote has no colour option.
  assert.deepEqual(colorsOf(byName('Canvas Market Tote')), [])
})

test('a colour is available while a variant in it can be bought', () => {
  const sweater = structuredClone(byName('Merino Crewneck Sweater'))
  assert.ok(colorsOf(sweater).every((c) => c.available))
  for (const v of sweater.detail!.variantsList) if (v.title.startsWith('Rust')) v.stock = { 'Oxford Warehouse': 0 }
  assert.deepEqual(colorsOf(sweater).map((c) => c.available), [true, true, false])
})

test('quick add asks for a choice unless the product has one variant', () => {
  assert.equal(needsChoice(byName('Linen Overshirt')), true)
  // Colour only: the scarf and the beanie still need a colour.
  assert.equal(needsChoice(byName('Lambswool Scarf')), true)
  assert.equal(needsChoice(byName('Canvas Market Tote')), false)
  assert.deepEqual(products.filter((p) => !needsChoice(p)).map((p) => p.id), [3014])
})

test('"New" goes on products in a New… collection; sold out means every variant is', () => {
  assert.deepEqual(products.filter(isNewArrival).map((p) => p.id), [3015, 3016, 3017, 3018, 3019, 3020])
  assert.equal(products.some(soldOut), false)
  const coat = structuredClone(byName('Wool-Blend Car Coat'))
  for (const v of coat.detail!.variantsList) v.stock = { 'Oxford Warehouse': 0 }
  assert.equal(soldOut(coat), true)
  assert.equal(soldOut({ id: 1, price: '1.00', inventory: 0 }), true)
})

test('a list of a New… collection, by its name or handle, is the one rule for leaving the "New" mark off', () => {
  // Northfold's and Aurora's rows, and their collection pages, by handle and by name.
  for (const name of ['new-in', 'new-arrivals', 'New in', 'New arrivals', '  NEW arrivals ']) assert.equal(isNewCollection(name), true, name)
  for (const name of ['newsletter-picks', 'Renewed', 'all', 'outerwear', 'best-sellers', '']) assert.equal(isNewCollection(name), false, name)
  // A product is new by the same rule.
  assert.equal(isNewArrival({ collections: ['Jackets', 'New arrivals'] }), true)
  assert.equal(isNewArrival({ collections: ['Newsletter picks'] }), false)
})

test('a list of clothes holds styles; supplements stay products', () => {
  assert.deepEqual(listingNoun(products), { one: 'style', other: 'styles' })
  assert.deepEqual(listingNoun(vitahealProducts() as CardProduct[]), { one: 'product', other: 'products' })
  assert.deepEqual(listingNoun([{ id: 1, price: '9.00', inventory: 1, detail: { options: [], variantsList: [], fitment: { universal: true, rows: [] } } }]), { one: 'part', other: 'parts' })
})

test('an empty list names what is on its way in the store\'s word: its catalogue\'s, else what it is set up to sell', () => {
  assert.equal(storeNoun(products).other, 'styles')
  assert.equal(storeNoun(torqline.products as CardProduct[]).other, 'parts')
  assert.equal(storeNoun(vitahealProducts() as CardProduct[]).other, 'products')
  // No products yet: Northfold has size charts, Torqline's product page shows the vehicle fit banner.
  assert.equal(storeNoun([], { sizeCharts: true }).other, 'styles')
  assert.equal(storeNoun([], { fitment: true }).other, 'parts')
  assert.equal(storeNoun([]).other, 'products')
})

test('the grid follows the collection template, falling back to every feature on and four columns', () => {
  assert.deepEqual(gridSettings(northfold.theme.templates.collection), { filters: true, sort: true, quickAdd: true, columns: 4, cardStyle: 'Editorial' })
  assert.deepEqual(gridSettings(undefined), DEFAULT_GRID)
  assert.deepEqual(gridSettings([{ kind: 'collection-grid', settings: { filters: false, quickAdd: 'false', columns: 9 } }]), { filters: false, sort: true, quickAdd: false, columns: 5, cardStyle: 'Editorial' })
  assert.deepEqual(gridSettings([{ kind: 'rich-text', settings: {} }]), DEFAULT_GRID)
})

test('the grid names the filter groups it shows, in its order; without the setting, every group as before', () => {
  const grid = (facets: string) => gridSettings([{ kind: 'collection-grid', settings: { facets } }])
  assert.deepEqual(grid('category,color,brand,price').facets, ['category', 'color', 'brand', 'price'])
  assert.deepEqual(grid('Price, brand, colour').facets, ['price', 'brand'])
  assert.equal('facets' in grid(''), false)
  assert.equal('facets' in gridSettings(northfold.theme.templates.collection), false)
  assert.equal('facets' in gridSettings(torqline.theme.templates.collection), false)
  // A furniture room (Lumos's Living Room): Category, Color, Brand and Price; the rug's sizes make no Size group.
  const lumos = snapshotFor(LUMOS_BLUEPRINT.homeChannel, 'lumos', '2026-11-20')
  const living = lumos.products.filter((p) => p.collections?.includes('Living Room'))
  assert.ok(living.length > 2)
  assert.deepEqual(facetGroups(living, emptyFilters(), { facets: grid('category,color,brand,price').facets }).map((g) => g.label), ['Category', 'Color', 'Brand', 'Price'])
  assert.ok(facetGroups(living, emptyFilters()).some((g) => g.key === 'size'))
})

test('a parts grid asks for dense cards; any other word keeps the editorial card', () => {
  assert.equal(gridSettings([{ kind: 'collection-grid', settings: { cardStyle: 'Dense' } }]).cardStyle, 'Dense')
  assert.equal(gridSettings([{ kind: 'collection-grid', settings: { cardStyle: 'Compact' } }]).cardStyle, 'Editorial')
})

test('Aurora\'s grid asks for framed cards, by that exact name', () => {
  assert.equal(gridSettings([{ kind: 'collection-grid', settings: { cardStyle: 'Framed', columns: 3 } }]).cardStyle, 'Framed')
  assert.equal(gridSettings([{ kind: 'collection-grid', settings: { cardStyle: 'framed' } }]).cardStyle, 'Editorial')
})

const tracked = (units: number, sku?: string) => ({ id: units + 1, title: 'Default', price: '10.00', manageInventory: true, allowBackorder: false, stock: { Main: units }, ...(sku ? { sku } : {}) })
const part = (variants: ReturnType<typeof tracked>[], extra: Partial<CardProduct> = {}): CardProduct => ({
  id: 1, price: '10.00', inventory: 0, ...extra, detail: { options: [], variantsList: variants },
})

test('a dense card names a part with one number by it, and a part with choices by what it comes in', () => {
  assert.equal(partNumber(part([tracked(5)], { sku: 'TQ-ACC-9001' })), 'TQ-ACC-9001')
  assert.equal(partNumber(part([tracked(5, 'TQ-ACC-9002')])), 'TQ-ACC-9002', 'its one variant\'s')
  assert.equal(partNumber(part([])), '')
  const pads = part([tracked(5, 'TQ-BRK-4471'), tracked(5, 'TQ-BRK-4472')], { sku: 'TQ-BRK-4471' })
  pads.detail!.options = [{ name: 'Position', values: ['Front', 'Rear'], display: 'buttons' }]
  assert.equal(partNumber(pads), '', 'Front and Rear each have their own')
  assert.equal(choiceSummary(pads), 'Front or rear')
  const wiper = part([16, 18, 20, 22, 24, 26].map((n) => tracked(5, `TQ-WPR-60${n}`)))
  wiper.detail!.options = [{ name: 'Length', values: ['16 in', '18 in', '20 in', '22 in', '24 in', '26 in'], display: 'buttons' }]
  assert.equal(choiceSummary(wiper), '6 lengths')
  assert.equal(choiceSummary(part([tracked(5)], { sku: 'TQ-ACC-9001' })), '', 'nothing to choose')
  // The card and the product page agree on every Torqline part.
  for (const p of torqline.products) assert.equal(partNumber(p), partNumberOf(p), p.name)
})

test('a dense card says how many are left: in stock, only a few, or sold out', () => {
  assert.deepEqual(stockLine(part([tracked(12)])), { level: 'in', text: 'In stock' })
  assert.deepEqual(stockLine(part([tracked(2)])), { level: 'low', text: 'Only 2 left' })
  assert.deepEqual(stockLine(part([tracked(0)])), { level: 'out', text: 'Sold out' })
  // Across the variants still in stock: a sold-out position does not make the other one scarce.
  assert.deepEqual(stockLine(part([tracked(0), tracked(9)])), { level: 'in', text: 'In stock' })
  assert.deepEqual(stockLine(part([tracked(1), tracked(1)])), { level: 'low', text: 'Only 2 left' })
  // Sold untracked or on backorder, it never runs short.
  assert.deepEqual(stockLine(part([{ ...tracked(1), allowBackorder: true }])).level, 'in')
  assert.deepEqual(stockLine(part([{ ...tracked(0), manageInventory: false }])).level, 'in')
  // A product without variants counts its own units.
  assert.deepEqual(stockLine({ id: 2, price: '1.00', inventory: 3 }), { level: 'low', text: 'Only 3 left' })
})

test('a fit badge never breaks a model at its hyphen, and keeps every other dash', () => {
  assert.equal(unbrokenHyphens('Doesn’t fit your 2019 Ford F-150'), 'Doesn’t fit your 2019 Ford F‑150')
  assert.equal(unbrokenHyphens('Fits your 2020 Honda CR-V'), 'Fits your 2020 Honda CR‑V')
  assert.equal(unbrokenHyphens('2015 - 2020'), '2015 - 2020')
  assert.equal(unbrokenHyphens('Universal fit'), 'Universal fit')
})

test('a card adds a part straight to the cart only when there is nothing to choose and nothing that says it won\'t fit', () => {
  const plain = part([tracked(5)])
  const choice: CardProduct = { id: 3, price: '10.00', inventory: 0, detail: { options: [{ name: 'Position', values: ['Front', 'Rear'] }], variantsList: [tracked(5), tracked(5)] } }
  assert.equal(addsDirectly(plain), true)
  assert.equal(addsDirectly(plain, 'fits'), true)
  assert.equal(addsDirectly(plain, 'universal'), true)
  assert.equal(addsDirectly(plain, 'unknown'), true)
  // Doesn't fit the vehicle: quick add opens and says so first.
  assert.equal(addsDirectly(plain, 'no-fit'), false)
  assert.equal(addsDirectly(choice, 'fits'), false)
  // On a subscription plan: quick add opens to offer the plans, even with nothing to choose.
  assert.equal(addsDirectly(plain, 'unknown', true), false)
  assert.equal(addsDirectly(plain, 'unknown', false), true)
})

test('a card carries one mark: sold out, else the saving, else "Subscribe available", else new', () => {
  const blouse = byName('Washed Silk Blouse')
  const jacket = byName('Quilted Liner Jacket')
  const tee = byName('Organic Cotton Tee')
  const gone = structuredClone(blouse)
  for (const v of gone.detail!.variantsList) v.stock = Object.fromEntries(Object.keys(v.stock).map((k) => [k, 0]))
  assert.deepEqual(cardBadge(gone, { subscribe: true }), { kind: 'sold-out', text: 'Sold out' })
  assert.deepEqual(cardBadge(blouse, { subscribe: true }), { kind: 'sale', text: '−25%' })
  assert.deepEqual(cardBadge(jacket, { subscribe: true }), { kind: 'subscribe', text: 'Subscribe available' })
  assert.deepEqual(cardBadge(jacket), { kind: 'new', text: 'New' })
  assert.equal(cardBadge(jacket, { showNew: false }), null)
  assert.equal(cardBadge(tee), null)
  // Without the theme's ask, Northfold's cards carry the marks they always did.
  assert.deepEqual(products.map((p) => cardBadge(p)?.kind ?? ''), products.map((p) => (cardPrice(p).salePercent ? 'sale' : isNewArrival(p) ? 'new' : '')))
})

test('Vitaheal: the nine products on a plan (the starter kit among them) say "Subscribe available" and open quick add; the rest add straight away', () => {
  // The cards shoppers see: the two refills only renewals send are hidden from the storefront.
  const vitaheal = vitahealProducts().filter((p) => !p.hiddenFromStorefront) as CardProduct[]
  const onPlan = (p: CardProduct) => plansForProduct(VITAHEAL_PLANS, VITAHEAL_CHANNEL_ID, p.id).length > 0
  const name = (p: CardProduct) => (p as CardProduct & { name: string }).name
  assert.deepEqual(vitaheal.filter((p) => cardBadge(p, { subscribe: onPlan(p) })?.kind === 'subscribe').map(name), vitaheal.filter(onPlan).map(name))
  assert.equal(vitaheal.filter(onPlan).length, 9)
  // The products with nothing to choose and no plan add straight away; the ones on a plan always ask.
  assert.deepEqual(vitaheal.filter((p) => addsDirectly(p, 'unknown', onPlan(p))).map(name), [
    'Nasal Strips', 'Balance Refill', 'Balance', 'Vitamin D3 + K2', 'Omega-3', 'Magnesium', 'Vitamin C + Zinc', 'Daily Multi',
  ])
  assert.ok(vitaheal.filter(onPlan).every((p) => !addsDirectly(p, 'unknown', true)))
  // Of the eight added on 2026-11-25: Plant Protein is on a plan and comes in a can or a refill bag, so its
  // card opens quick add; Vitamin D3 + K2 has nothing to choose and no plan, so its card adds it straight away.
  const plantProtein = vitaheal.find((p) => name(p) === 'Plant Protein')!
  const vitaminD = vitaheal.find((p) => name(p) === 'Vitamin D3 + K2')!
  assert.deepEqual([onPlan(plantProtein), needsChoice(plantProtein), addsDirectly(plantProtein, 'unknown', onPlan(plantProtein))], [true, true, false])
  assert.deepEqual(cardBadge(plantProtein, { subscribe: onPlan(plantProtein) }), { kind: 'subscribe', text: 'Subscribe available' })
  assert.deepEqual([onPlan(vitaminD), needsChoice(vitaminD), addsDirectly(vitaminD, 'unknown', onPlan(vitaminD))], [false, false, true])
  assert.notEqual(cardBadge(vitaminD, { subscribe: onPlan(vitaminD) })?.kind, 'subscribe')
  // Each of those eight also has a format or flavour to choose, so it is Balance, with nothing to
  // choose, that shows the plan is what opens quick add (the film puts Balance on a plan).
  // Each has a choice to make on its page, or (the starter kit) is sold only on a plan, whose plan is chosen there.
  assert.ok(vitaheal.filter(onPlan).every((p) => needsChoice(p) || (p as CardProduct & { purchaseOption?: string }).purchaseOption === 'subscription'))
  const balance = vitaheal.find((p) => name(p) === 'Balance')!
  assert.equal(needsChoice(balance), false)
  assert.equal(addsDirectly(balance, 'unknown', false), true, 'off a plan, Balance adds straight to the cart')
  assert.equal(addsDirectly(balance, 'unknown', true), false, 'on a plan, Balance opens quick add to offer it')
})

test('the "Subscribe available" badge is readable on Vitaheal\'s lime badge colour (4.5:1)', () => {
  const vars = storefrontThemeVars(VITAHEAL_THEME_STYLES)
  assert.equal(vars['--sf-badge-custom'], '#e4ff52')
  assert.ok(contrastRatio(vars['--sf-badge-custom']!, vars['--sf-on-badge-custom']!)! >= 4.5)
})

test('a choice sold out all along is "sold out"; only one that sold out during the visit "just sold out"', () => {
  assert.equal(soldOutText('Rear', 'Position'), 'Sorry, Rear is sold out. Choose another position.')
  assert.equal(soldOutText('M', 'Size', true), 'Sorry, M just sold out. Choose another size.')
  assert.equal(soldOutText('', 'Size'), 'Sorry, this is sold out. Choose another size.')
})
