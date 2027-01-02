// A brief as a whole store: every idea gives one whose words can be read, whose links lead
// somewhere, and which says and sells only what the merchant gave.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { contrastRatio } from '../../src/utils/brandContrast.ts'
import { brandFor } from '../../src/storeMaker/brand.ts'
import { brandStyles, buildMade, madeBlueprint, shareStock, shopLine } from '../../src/storeMaker/blueprint.ts'
import { describePlainly, setItem, startCatalog, suggestSet, type CatalogItem } from '../../src/storeMaker/catalog.ts'
import { readIdea } from '../../src/storeMaker/idea.ts'
import { KINDS, LOOKS } from '../../src/storeMaker/looks.ts'
import type { MadeStore } from '../../src/storeMaker/madeStores.ts'
import type { InstallContext } from '../../src/storefront/demoStores/types.ts'
import { PLACES, beIn } from '../support/places.ts'
import { IDEAS } from './ideas.ts'

const ctx: InstallContext = {
  channelId: 'shop', channelName: 'Shop', domain: 'shop.maropost.store', today: '2026-12-24', home: false, prefix: 'shop-m',
  ids: { product: (n) => 1_109_000 + n, variant: (productId, n) => productId * 100 + n, collection: (n) => 1_109_900 + n },
}

function madeFrom(idea: string, change: (items: CatalogItem[]) => CatalogItem[] = (items) => items): MadeStore {
  const read = readIdea(idea)
  const product = read.product ?? 'soy candles'
  const { names, buyers } = KINDS[read.kind]
  const brand = brandFor({ ...read, product, name: read.name ?? names[0]!, audience: read.audience ?? buyers[0]!, wish: '', photoColors: [] } as Parameters<typeof brandFor>[0])
  const started = startCatalog(product, read.kind, (n) => `p${n}`).map((item, index) => ({ ...item, price: 12 + index * 9.5, stock: 7 + index, description: describePlainly(item, brand.name) }))
  return { id: 'made-test_1', version: 1, madeAt: '2026-12-24T10:00:00.000Z', brand, kind: read.kind, product, catalog: change(started), currency: 'USD', photos: [] }
}

test('twenty ideas, twenty stores: readable, complete, and nothing left blank', () => {
  for (const idea of IDEAS) {
    const made = madeFrom(idea)
    const store = buildMade(made, ctx)
    const styles = store.theme.styles
    for (const [text, ground, least] of [
      [styles.textColor, styles.background, 4.5], [styles.textColor, styles.surfaceColor!, 4.5], [styles.mutedColor!, styles.background, 4.5], [styles.mutedColor!, styles.surfaceColor!, 4.5],
      [styles.accentColor, styles.background, 4.5], [styles.accentColor, styles.surfaceColor!, 4.5], [styles.saleBadgeColor!, '#ffffff', 4.5], [styles.saleBadgeColor!, styles.background, 4.5], [styles.controlBorderColor!, styles.background, 3],
    ] as const) assert.ok(contrastRatio(text, ground)! >= least, `${idea}: ${text} on ${ground} is ${contrastRatio(text, ground)}`)
    assert.equal(store.products.length, made.catalog.length, idea)
    for (const [index, product] of store.products.entries()) {
      assert.equal(Number(product.price), made.catalog[index]!.price, 'the price the merchant gave')
      assert.equal(product.inventory, made.catalog[index]!.stock)
      assert.ok(product.imageUrls?.length && product.detail?.description, `${idea}: ${product.name} has a picture and words`)
    }
    assert.ok(!/undefined|\bnull\b|NaN|\[object/.test(JSON.stringify(store).replace('"wordmarkIcon":null', '')), idea)
    assert.equal(store.campaigns.length + store.plans.length + store.sizeCharts.length, 0)
  }
})

for (const there of PLACES) {
  test(`${there.place}: the business prices of a store made now start today`, (t) => {
    beIn(t, there)
    const made: MadeStore = { ...madeFrom(IDEAS[0]!), madeAt: there.at, features: { trade: { discount: 20, minOrder: 200, approvedOnly: false } } }
    const { priceLists, settings } = buildMade(made, ctx).trade!
    assert.deepEqual([priceLists[0]!.startDate, settings.terms.version], [there.today, there.today.slice(0, 7)])
  })
}

test('every look stays readable as a storefront', () => {
  const brand = madeFrom(IDEAS[1]!).brand
  for (const { palette, corner } of LOOKS) {
    const styles = brandStyles({ ...brand, palette, corner })
    assert.ok(contrastRatio(styles.mutedColor!, styles.surfaceColor!)! >= 4.5, palette.main)
    assert.ok(contrastRatio(styles.accentColor, styles.surfaceColor!)! >= 4.5, palette.main)
    assert.ok(contrastRatio(styles.controlBorderColor!, styles.background)! >= 3, palette.main)
  }
})

test('every link in the store leads to something it has', () => {
  const made = madeFrom(IDEAS[1]!, (items) => { const set = setItem(suggestSet(items)!, 'set'); return [...items, { ...set, description: 'Two together.' }] })
  const store = buildMade(made, ctx)
  const known = new Set([
    '/account', '/collections/all', ...store.collections.map((collection) => `/collections/${collection.title.toLowerCase()}`),
    ...store.content.map((entry) => (entry.kind === 'policy' ? `/policies/${entry.handle}` : `/page/${entry.handle}`)),
    ...store.products.map((product) => `/products/${product.detail!.url}-${product.id}`),
  ])
  const links = [...JSON.stringify([store.chrome, store.menus, store.theme.templates, store.content]).matchAll(/"(?:href|link|buttonLink|target)":"([^"]*)"|href=\\"([^"\\]*)\\"/g)].map((match) => match[1] ?? match[2]!).filter(Boolean)
  assert.ok(links.length > 15)
  for (const link of links) assert.ok(known.has(link), link)
})

test('a set is sold as its parts, a choice as variants, and what is not counted is not', () => {
  const made = madeFrom(IDEAS[1]!, ([mug, bowl, vase]) => {
    const items = [{ ...mug!, option: { name: 'Glaze', values: ['Sand', 'Moss', 'Sky'] }, stock: 40 }, bowl!, { ...vase!, stock: null }]
    return [...items, setItem({ name: 'Mug and Bowl Set', parts: [mug!.id, bowl!.id], apart: 33.5, price: 30 }, 'set')]
  })
  const [mug, , vase, set] = buildMade(made, ctx).products
  assert.deepEqual(mug!.detail!.variantsList.map((variant) => [variant.title, Object.values(variant.stock)[0]]), [['Sand', 14], ['Moss', 13], ['Sky', 13]])
  assert.equal(vase!.detail!.variantsList[0]!.manageInventory, false)
  assert.equal(set!.type, 'kit')
  assert.deepEqual(set!.components!.map((part) => part.productId), [ctx.ids.product(1), ctx.ids.product(2)])
  assert.deepEqual([set!.price, set!.compareAtPrice, set!.inventory], ['30.00', '33.50', 8])
  assert.deepEqual(shareStock(40, 3), [14, 13, 13])
})

test('a set is shown by its parts’ photos when both have one, and drawn when not', () => {
  const photo = (id: string) => ({ id, name: id, url: `data:image/jpeg;base64,${id}AA`, colors: [] })
  const set = (photos: string[]) => {
    const made = madeFrom(IDEAS[1]!, ([mug, bowl]) => [{ ...mug!, photoIds: photos.slice(0, 1) }, { ...bowl!, photoIds: photos.slice(1) }, setItem({ name: 'Set', parts: [mug!.id, bowl!.id], apart: 33.5, price: 30 }, 'set')])
    return decodeURIComponent(buildMade({ ...made, photos: photos.map(photo) }, ctx).products[2]!.imageUrls![0]!)
  }
  assert.match(set(['mug', 'bowl']), /<image href="data:image\/jpeg;base64,mugAA".*<image href="data:image\/jpeg;base64,bowlAA"/)
  assert.doesNotMatch(set(['mug']), /<image/)
})

test('a product without a price is not sold, and a name cannot bring markup into a page', () => {
  const made = madeFrom(IDEAS[1]!, (items) => [{ ...items[0]!, name: 'Mug <img src=x onerror=alert(1)>' }, { ...items[1]!, price: null }])
  const store = buildMade({ ...made, brand: { ...made.brand, name: 'A & <b>B</b>' } }, ctx)
  assert.equal(store.products.length, 1)
  assert.ok(store.content.every((entry) => !/<(?:img|b)\b/.test(entry.body)))
})

test('the line under the headline does not say the goods twice', () => {
  const made = madeFrom(IDEAS[1]!)
  assert.match(shopLine({ ...made, brand: { ...made.brand, tagline: 'For slow mornings' } }), /mugs.*, for /i)
  assert.match(shopLine({ ...made, brand: { ...made.brand, tagline: 'Mugs for slow mornings' } }), /^For /)
})

test('it is a blueprint of its own: no demo store’s revenue, and no assistant that does not know the shop', () => {
  const blueprint = madeBlueprint(madeFrom(IDEAS[1]!))
  assert.equal(blueprint.admin.revenue, '$0')
  assert.equal(blueprint.build(ctx).chatbot.off, true)
  assert.equal(blueprint.history, undefined)
})
