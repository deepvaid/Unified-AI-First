import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { VITAHEAL_BLUEPRINT } from '../../src/storefront/demoStores/vitaheal.ts'
import { contextFor, historyFor, INSTALL_ID_FLOOR } from '../../src/storefront/demoStores/install.ts'
import { VITAHEAL_THEME_TEMPLATES } from '../../src/storefront/vitahealDemo.ts'
import { productHandle } from '../../src/storefront/handles.ts'
import type { SalesChannel } from '../../src/stores/useSalesChannels.ts'
import type { StoreSnapshot } from '../../src/storefront/demoStores/types.ts'

// fixtures/vitaheal-seed.json is the Vitaheal seed as the stores built it before the
// registry existed (vitahealDemo.ts, the theme record from useStoreThemes and the
// collections from useProductExtras), for the fixed date in its `today`. The
// blueprint on its home channel must be exactly that, so nothing a visitor or a
// merchant sees changed. Recapture it only for a deliberate seed change.
//
// Recaptured once, on 2026-11-24 (feedback round): Vitaheal was given the health-store
// features on purpose. Its products gained their facts (`detail.specs`), its header a
// mega menu, its pages the subscription terms, its theme a promises strip and the
// product page's rows and Purchase options block, and its collections a description.
// Plans, campaigns, search rules, the chatbot, the channel and the styles are as captured.
//
// Recaptured a second time, on 2026-11-25 (second feedback round): Vitaheal moved to the
// Lumos look on the sections drawing. Only `themeStyles`, `theme` and `chrome` changed, and
// `admin` for the theme's name ('Vitaheal 2.0'); `menus` was recaptured and came out the
// same. A one-off script built the blueprint at the fixture's `today` and checked that
// every other key (products, plans, campaigns, merchandising, chatbot, content,
// subscriptions and the rest) was byte-identical before it wrote anything.
//
// Recaptured a third time, on 2026-11-25 (eight more products, seed version 2), by a one-off
// script that listed every changed path first. Only these moved: `products` gained 2009-2016
// after the first eight (unchanged); `collections` and `collectionRecords` gained Immunity
// (id 28) and the new products' counts; `theme` gained the Immunity tile in "Shop by goal" and
// "Our range" went from 8 to 12; `chrome` gained Immunity in the Shop menu (desktop and phone)
// and the footer's Shop column; both `plans` gained 2009, 2010 and 2014; `merchandising` gained
// the synonym `vh-syn-immune`. Every other key was byte-identical.
//
// Recaptured a fourth time, the same day, after the review of the new range: in `products`,
// the new products' copy (the refill bag line, the health wording, Daily Multi, Plant Protein's
// protein label) and Creatine's pack (30 servings, as the other powders on the plans); in
// `theme`, Immunity moved third in "Shop by goal" (in view on a desktop) and the product page's
// subscription row reads "This product can be bought on a subscription". Nothing else moved.
//
// Recaptured a fifth time, on 2026-11-25 (seed version 3: a Swedish brand's US store), by a
// one-off script that checked every changed leaf path against a list of the paths the move to
// US dollars may change and patched only those. `channel` sells in USD with no locale and says
// so in its description; `admin` reads '$184.5K'; in `products`, every price, cost and
// compare-at price is in dollars (419 kr is $41.99) and Vitamin D3 + K2 no longer names the
// Swedish sun, nor does Immunity's description in `collectionRecords`; in `theme`, free shipping
// starts at $50 and delivery is in business days, ET; `content`'s policies, the `chatbot`'s
// knowledge and the seeded `conversations` are American; the `campaigns`' revenue was divided
// by ten; the eight `subscriptions` are US people at US addresses, priced in USD. `today`,
// `photoDir`, `collections`, `themeStyles`, `chrome`, `menus`, `blogSeo`, `plans` and
// `merchandising` were byte-identical.
//
// Recaptured on 2026-12-08, when the fast-track branch (whose own history follows) was merged
// with the feedback rounds above: the blueprint is master's sixteen products on the Lumos look,
// plus each product's supplement label where it has one, stars, reviews and claim badges, the
// Unwind starter kit and its two refills (ids 2017-2019), the renewal rule and the three-order
// minimum on the 3-month supply, business accounts, and copy that no longer promises cancelling at
// any time on the 3-month supply, emails, or free shipping only over $50. The fast-track history:
//
// Captured again on 2026-11-30 from commit 34e716b4, where Vitaheal moved from kronor to US dollars:
// the parts a store holds were read from that commit's own stores and agree with the blueprint here.
// On 2026-12-07 (the health and supplements theme) `products`, `chrome`, `menus` and `content` were
// taken again from this blueprint: each product gained its supplement facts, ingredients, directions,
// warnings, questions, badges, rating and reviews, the chrome the claim badges and the FDA line, and
// the store the Quality and testing and FAQ pages, linked from the footer's Help column. Nothing
// else in those parts changed, and every other part still agrees with the copy from 34e716b4.
// The same day the store stopped promising free shipping over $50, a threshold the checkout never
// had (it charges no shipping): the home announcement in `theme.templates`, the FAQ page in
// `content` and the chatbot's delivery entry in `chatbot` now say shipping is free on every order.
// Those three strings were changed by hand to the blueprint's; nothing else in those parts moved.
// So that the plans agree with that ("subscription deliveries included"), the Monthly subscription
// ships free as well: `plans` and `subscriptions` were taken again from this blueprint, and the
// monthly subscribers' plan line now has freeShipping true. Two reviews in `products` stopped
// contradicting the store (one said only the 3-month supply ships free, one that a shopper can move
// a delivery date, which only the merchant can); nothing else in those parts moved.
// Later on 2026-12-07 (subscriptions for BKM) `products`, `plans`, `subscriptions`, `content`,
// `chatbot`, `theme.templates`, `collections` and `collectionRecords` were taken again from this
// blueprint: the store gained the Unwind starter kit (sold only on the 3-month supply) and two refills
// hidden from the storefront; the 3-month supply renews the kit and Clear Focus as refills and asks
// for three orders before a shopper can cancel, so every "cancel any time" line in the pages, the
// home text and the chatbot now names that; the subscribers gained the kit, a renewal held for stock
// and their failed tries (contracts.ts recordFailure). The Sleep and Subscription counts went up by
// the kit. Nothing else in those parts moved, and every other part still agrees with the copy above.
// After review the same day the store stopped promising an email before each renewal, which the
// prototype never sends: that sentence left the FAQ page and the Terms of service in `content`, and
// two reviews in `products` that spoke of a reminder email now speak of the account page. Those four
// strings were changed by hand to the blueprint's; nothing else moved.
// On 2026-12-08 the home page's Unwind story stopped promising deep sleep: its heading and body in
// `theme.templates` were changed by hand to the blueprint's; nothing else moved.
// Recaptured a fourth time, on 2026-12-11 (seed version 5, the storytelling sections after the
// Flawless › Heal preset), by a one-off script that built the blueprint at the fixture's `today` and
// checked first that the products differed only in their new `detail.story` and `detail.benefits`, and
// the theme only in `templates.product`: the product page gained a scrolling strip, the product's story,
// benefit pillars, ingredient cards, a comparison table, figures, its reviews and the store's FAQ, and
// the buy box a bar at the foot of the window (`stickyBar`). Only those two parts were written.
// The same day (part 2) `theme.templates.home` alone was taken again the same way, after checking the
// products, chrome, menus, content, plans, campaigns, merchandising, styles and the other templates
// were unchanged: the home page gained the scrolling strip, the promise as benefit pillars (the icon
// row went), the campaign countdown, the figures and three quotes.
// Later that day (seed version 6) `chrome` and `theme.templates.product` were taken again the same way,
// after checking that nothing else moved and that `chrome` differed only in each claim badge's new
// `note`: the product page's rows are drawn rich (`rowStyle`) and gained a Quality and testing row.
//
// Patched on 2026-12-22: each seeded subscription's `plan` keeps the discount it was bought at
// (`discountPct`), which a product swapped in later is priced at. Nothing else moved.

const fixture = JSON.parse(readFileSync(new URL('./fixtures/vitaheal-seed.json', import.meta.url), 'utf8'))
/** As stored: JSON drops undefined fields, as the fixture did. */
const json = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T

const blueprint = VITAHEAL_BLUEPRINT
const homeCtx = contextFor(blueprint, blueprint.homeChannel, fixture.today)
const home = json(blueprint.build(homeCtx))

test('on its home channel the build is the Vitaheal seed, field by field', () => {
  assert.equal(homeCtx.home, true)
  assert.deepEqual(home.products, fixture.products)
  assert.deepEqual(home.chrome, fixture.chrome)
  assert.deepEqual(home.menus, fixture.menus)
  assert.deepEqual(home.content, fixture.content)
  assert.deepEqual(home.blogSeo, fixture.blogSeo)
  assert.deepEqual(home.plans, fixture.plans)
  assert.deepEqual(home.campaigns, fixture.campaigns)
  assert.deepEqual(home.merchandising, fixture.merchandising)
  assert.deepEqual(home.chatbot, { config: fixture.chatbot, assistantProfile: 'wellness' })
  assert.deepEqual(home.sizeCharts, [])
})

test('the theme is the record useStoreThemes seeded, with the same section ids and links', () => {
  const t = home.theme
  const record = { id: t.id, channelId: homeCtx.channelId, name: t.name, status: 'Published', publishedAt: t.publishedAt, updatedAt: t.publishedAt, styles: t.styles, templates: t.templates }
  assert.deepEqual(record, fixture.theme)
  assert.deepEqual(t.styles, fixture.themeStyles)
  assert.deepEqual(json(VITAHEAL_THEME_TEMPLATES), fixture.theme.templates)
  assert.equal(t.version, '2.0')
})

test('the collections keep their admin ids (23-28), titles, counts and date', () => {
  assert.deepEqual(home.collections.map((c) => c.id), [23, 24, 25, 26, 27, 28])
  assert.deepEqual(home.collections.map(({ title, productCount }) => ({ title, productCount })), fixture.collections)
  assert.deepEqual(
    home.collections.map((c) => [c.id, c.title, c.productCount, c.updatedAt]),
    fixture.collectionRecords.map((c: { id: number; title: string; productCount: number; updatedAt: string }) => [c.id, c.title, c.productCount, c.updatedAt]),
  )
})

test('the home channel is the seeded one plus where it came from, and its market is its own', () => {
  const { blueprint: ref, ...webStore } = blueprint.homeChannel.webStore!
  assert.deepEqual(ref, { original: 'vitaheal', slot: 2 })
  assert.deepEqual(json({ ...blueprint.homeChannel, webStore }), fixture.channel)
  // Since seed 3, US dollars with no locale: prices read "$39.99".
  assert.deepEqual(home.market, { currency: 'USD' })
  assert.deepEqual(json({ currency: fixture.channel.webStore.currency, locale: fixture.channel.webStore.locale }), home.market)
  // The US checkout, and the order keeps the address typed there.
  assert.equal(home.checkout.shopper.country, 'United States')
  assert.equal(home.checkout.keepsAddress, true)
  // Its pages say shipping is free on every order, so its checkout has no paid express delivery.
  assert.equal(home.checkout.expressDelivery, false)
  assert.equal(blueprint.photoDir, fixture.photoDir)
  const { revenue, themeName, business } = blueprint.admin
  assert.deepEqual(json({ revenue, themeName, business }), fixture.admin)
})

test('its history is the seeded subscribers and chats, for its home channel only', () => {
  const history = json(historyFor(homeCtx.channelId, fixture.today)!)
  assert.deepEqual(history.subscriptions, fixture.subscriptions)
  assert.deepEqual(history.conversations, fixture.conversations)
  assert.equal(historyFor('neelam-store', fixture.today), undefined)
})

// ── Installed on another store ───────────────────────────────────────────────

const other: SalesChannel = {
  id: 'test-garage', accountId: '2000290', name: 'Test Garage', type: 'web_store', provider: 'maropost_store_builder',
  status: 'connected', health: 'healthy', connectedClouds: ['commerce', 'store_builder'],
  createdAt: '2026-11-19T09:00:00Z', updatedAt: '2026-11-19T09:00:00Z', lastActivityAt: '2026-11-19T09:00:00Z',
  webStore: { domain: 'test-garage.example', storeBuilderEnabled: true, published: true, merchandiseConnected: false, blueprint: { original: null, slot: 5 } },
}
const ctx = contextFor(blueprint, other, fixture.today)
const copy: StoreSnapshot = json(blueprint.build(ctx))
const text = JSON.stringify(copy)

test('a copy takes the store\'s own id block: products 52001-52019, variants *100, collections 52901-', () => {
  assert.equal(ctx.home, false)
  assert.deepEqual(copy.products.map((p) => p.id), Array.from({ length: 19 }, (_, i) => 52001 + i))
  for (const p of copy.products) {
    assert.ok(p.id >= INSTALL_ID_FLOOR)
    p.detail!.variantsList.forEach((v, i) => assert.equal(v.id, p.id * 100 + i + 1))
  }
  assert.deepEqual(copy.collections.map((c) => c.id), [52901, 52902, 52903, 52904, 52905, 52906])
})

test('a copy belongs to the store it is installed in: channel, name, domain and string ids', () => {
  assert.equal(text.includes('vitaheal-demo'), false, 'no row names the Vitaheal channel')
  assert.equal(text.includes(blueprint.homeChannel.webStore!.domain), false, 'no link leads to the Vitaheal store')
  assert.equal(text.includes('Vitaheal (demo)'), false, 'no product names the Vitaheal channel')
  for (const p of copy.products) {
    assert.deepEqual(p.channelIds, ['test-garage'])
    assert.deepEqual(p.salesChannelNames, ['Test Garage'])
    assert.deepEqual(p.detail!.salesChannels, ['Test Garage'])
  }
  const rows = [...copy.menus, ...copy.content, ...copy.campaigns, ...copy.plans, ...Object.values(copy.merchandising).flat()]
  for (const row of rows) {
    assert.equal(row.channelId, 'test-garage')
    assert.ok(row.id.includes('test-garage--vitaheal'), `${row.id} carries the install's prefix`)
  }
  assert.equal(copy.theme.id, 'theme-test-garage--vitaheal')
  const sections = Object.values(copy.theme.templates).flat()
  for (const id of [...sections.map((s) => s.id), ...sections.flatMap((s) => s.blocks ?? []).map((b) => b.id)]) {
    assert.ok(id.startsWith('test-garage--vitaheal-'), id)
  }
  assert.ok(copy.merchandising.redirects.every((r) => r.leadsTo.startsWith('https://test-garage.example/')))
})

test('every product link, search pin and plan in a copy points at a product of the copy', () => {
  const ids = new Set(copy.products.map((p) => p.id))
  const handles = new Set(copy.products.map((p) => productHandle(p)))
  const links = [...text.matchAll(/\/products\/([a-z0-9-]+-\d+)/g)].map((m) => m[1]!)
  assert.ok(links.length >= 2, 'the theme links two products')
  for (const handle of links) assert.ok(handles.has(handle), `/products/${handle} is a product of the copy`)
  for (const pin of copy.merchandising.searchPins) for (const id of pin.pinnedProductIds) assert.ok(ids.has(Number(id)), `pin ${id}`)
  for (const plan of copy.plans) for (const id of plan.productIds) assert.ok(ids.has(id), `plan product ${id}`)
  // A renewal rule renews as the copy's own refill, in the copy's own variant; a kit is made of the copy's products.
  const variants = new Set(copy.products.flatMap((p) => p.detail!.variantsList.map((v) => v.id)))
  const rules = copy.plans.flatMap((plan) => plan.renewals ?? [])
  assert.equal(rules.length, 2)
  for (const rule of rules) {
    assert.ok(ids.has(rule.sourceProductId), `rule for ${rule.sourceProductId}`)
    assert.ok(ids.has(rule.renewsAs.productId), `renews as ${rule.renewsAs.productId}`)
    if (rule.renewsAs.variantId !== undefined) {
      assert.ok(variants.has(rule.renewsAs.variantId), `variant ${rule.renewsAs.variantId}`)
      assert.ok(copy.products.find((p) => p.id === rule.renewsAs.productId)!.detail!.variantsList.some((v) => v.id === rule.renewsAs.variantId))
    }
  }
  assert.deepEqual(rules.map((rule) => rule.renewsAs.variantId), [52018 * 100 + 1, undefined])
  for (const part of copy.products.flatMap((p) => p.components ?? [])) assert.ok(ids.has(part.productId), `kit part ${part.productId}`)
})

test('apart from ids, channel and links, a copy is the same store', () => {
  assert.deepEqual(copy.products.map((p) => [p.name, p.sku, p.price]), home.products.map((p) => [p.name, p.sku, p.price]))
  assert.deepEqual(copy.theme.styles, home.theme.styles)
  assert.deepEqual(copy.chrome, home.chrome)
  assert.deepEqual(copy.market, home.market)
  assert.deepEqual(copy.chatbot, home.chatbot)
  assert.equal(copy.plans.length, 2)
})
