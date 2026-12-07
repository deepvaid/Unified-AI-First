import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import {
  VITAHEAL_BLOG_SEO, VITAHEAL_CHANNEL, VITAHEAL_CHANNEL_ID, VITAHEAL_CHATBOT, VITAHEAL_CHROME, VITAHEAL_COLLECTIONS, VITAHEAL_CONTENT, VITAHEAL_MENUS, VITAHEAL_PHOTOS,
  VITAHEAL_THEME_STYLES, VITAHEAL_THEME_TEMPLATES, vitahealProducts,
} from '../../src/storefront/vitahealDemo.ts'
import { catalogFor, hasPriceRange } from '../../src/storefront/catalog.ts'
import { CHANGE_NOTES } from '../../src/changeNotes/notes.ts'

// The seed against the reference tables in docs/store-builder/bkm-build-prompt.md, section 6.

const products = vitahealProducts()
const byName = (name: string) => products.find((p) => p.name === name)!
const variantPrices = (name: string) => Object.fromEntries(byName(name).detail!.variantsList.map((v) => [v.title, Number(v.price)]))
const handle = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

test('the catalogue is the eight reference products at their US price points, then the starter kit and two refills', () => {
  assert.equal(products.length, 11)
  // Subscriptions for BKM (2026-12-07): a kit sold only on a plan, and the two refills renewals send.
  assert.deepEqual(products.slice(8).map((p) => [p.name, p.price, p.purchaseOption, p.hiddenFromStorefront]), [
    ['Unwind Starter Kit', '99.99', 'subscription', undefined],
    ['Unwind Refill', '39.99', undefined, true],
    ['Clear Focus Refill', '38.99', undefined, true],
  ])
  // The kit is one can and two refill bags, which cost more bought one by one.
  assert.deepEqual(byName('Unwind Starter Kit').components!.map((c) => [c.name, c.qty, c.price]), [['Unwind Can', 1, '41.99'], ['Unwind Refill', 2, '39.99']])
  assert.deepEqual(variantPrices('Vitaheal Electrolytes'), { 'Lemon & Ginger': 27.99, 'Wild Berries': 27.99, 'Starter Pack (both flavours)': 49.99 })
  assert.deepEqual(variantPrices('Unwind'), { Can: 41.99, Bag: 39.99 })
  assert.deepEqual(variantPrices('Clear Focus'), { Original: 40.99, Refill: 38.99 })
  assert.deepEqual(variantPrices('Collagen+'), { Original: 42.99, Refill: 40.99 })
  assert.deepEqual(variantPrices('Daily NAD+'), { Original: 66.99, Refill: 64.99 })
  for (const single of ['Balance', 'Balance Refill']) assert.deepEqual(Object.values(variantPrices(single)), [41.99])
  assert.deepEqual(Object.values(variantPrices('Nasal Strips')), [19.99])
})

test('the Starter Pack is the only variant with a compare-at price', () => {
  const withCompareAt = products.flatMap((p) => p.detail!.variantsList).filter((v) => v.compareAtPrice)
  assert.deepEqual(withCompareAt.map((v) => [v.title, v.compareAtPrice]), [['Starter Pack (both flavours)', '55.98']])
})

test('every variant has a unique SKU and a weight', () => {
  const variants = products.flatMap((p) => p.detail!.variantsList)
  assert.equal(new Set(variants.map((v) => v.sku)).size, variants.length)
  for (const v of variants) {
    assert.ok(v.sku, `${v.title} has a SKU`)
    assert.ok(Number(v.weight) > 0, `${v.sku} has a weight`)
  }
})

test('a card shows the lowest price, with "From" only where variants differ', () => {
  assert.equal(byName('Unwind').price, '39.99')
  assert.equal(hasPriceRange(byName('Unwind')), true)
  assert.equal(byName('Nasal Strips').price, '19.99')
  assert.equal(hasPriceRange(byName('Nasal Strips')), false)
})

test('products belong to this store only, are published, in stock and have two pictures', () => {
  // Shoppers see nine: the two refills are hidden from the storefront.
  assert.equal(catalogFor(products, VITAHEAL_CHANNEL_ID).length, 9)
  assert.equal(catalogFor(products, 'neelam-store').length, 0)
  for (const p of products) {
    assert.deepEqual(p.channelIds, [VITAHEAL_CHANNEL_ID])
    // Clear Focus Refill is out of stock on purpose: the seeded renewal held for stock waits on it.
    if (p.name === 'Clear Focus Refill') assert.equal(p.inventory, 0)
    else assert.ok(p.inventory > 0, `${p.name} is in stock`)
    assert.equal(p.imageUrls?.length, 2)
    assert.notEqual(p.imageUrls![0], p.imageUrls![1])
    assert.equal(p.inventory, p.detail!.variantsList.reduce((n, v) => n + Object.values(v.stock).reduce((a, b) => a + b, 0), 0))
  }
})

test('collections match the reference: five on subscription, and the starter kit', () => {
  const counts = Object.fromEntries(VITAHEAL_COLLECTIONS.map((c) => [c.title, c.productCount]))
  assert.deepEqual(Object.keys(counts), ['Subscription', 'Sport', 'Longevity', 'Sleep', 'Hydrate'])
  assert.equal(counts.Subscription, 6)
  for (const c of VITAHEAL_COLLECTIONS) assert.ok(c.productCount > 0, `${c.title} has products`)
})

test('the store is a published web store priced in US dollars', () => {
  assert.equal(VITAHEAL_CHANNEL.type, 'web_store')
  assert.equal(VITAHEAL_CHANNEL.webStore?.currency, 'USD')
  assert.equal(VITAHEAL_CHANNEL.webStore?.locale, undefined, 'dollars read "$39.99", with no locale of their own')
  assert.equal(VITAHEAL_CHANNEL.webStore?.storeBuilderEnabled, true)
})

test('the theme is the reference one: Figtree, navy on white, 8px solid buttons, its badge colours', () => {
  assert.deepEqual(
    { ...VITAHEAL_THEME_STYLES, brandColor: VITAHEAL_THEME_STYLES.brandColor.toLowerCase() },
    {
      brandColor: '#0a2240', accentColor: '#0a2240', background: '#ffffff', textColor: '#000000',
      headingFont: 'Figtree', bodyFont: 'Figtree', cornerRadius: 8, buttonStyle: 'solid',
      saleBadgeColor: '#6d52ff', customBadgeColor: '#e4ff52', soldOutBadgeColor: '#000000',
    },
  )
})

test('the content is the pages, policies and posts the store needs', () => {
  const handles = (kind: string) => VITAHEAL_CONTENT.filter((e) => e.kind === kind).map((e) => e.handle)
  assert.deepEqual(handles('page'), ['about', 'contact', 'ambassadors', 'money-back-guarantee', 'cookies', 'quality', 'faq'])
  assert.deepEqual(handles('policy'), ['refund-policy', 'privacy-policy', 'terms-of-service'])
  assert.equal(handles('blog').length, 3)
  for (const e of VITAHEAL_CONTENT) {
    assert.equal(e.channelId, VITAHEAL_CHANNEL_ID)
    assert.equal(e.status, 'Active')
    assert.ok(e.body.length > 80 && e.seoDescription, `${e.title} has a body and a description`)
  }
})

test('every photo the store names is a file in public/, so nothing is loaded from another site', () => {
  const photos = [...Object.values(VITAHEAL_PHOTOS), ...products.flatMap((p) => p.imageUrls!)]
  // The kit and the refills show their product line's own two photos.
  assert.equal(photos.length, 7 + 11 * 2)
  for (const photo of photos) {
    assert.match(photo, /^\/storefront\/vitaheal\/[a-z0-9-]+\.jpg$/)
    assert.ok(existsSync(new URL(`../../public${photo}`, import.meta.url)), `${photo} exists`)
  }
})

test('the store carries a fictional brand: nothing in the seed names the real one', () => {
  const seed = JSON.stringify([
    VITAHEAL_CHANNEL, VITAHEAL_CHROME, VITAHEAL_COLLECTIONS, VITAHEAL_CONTENT, VITAHEAL_MENUS, VITAHEAL_BLOG_SEO,
    products.map((p) => ({ ...p, imageUrls: p.imageUrls!.map(decodeURIComponent) })),
    // Nor does the What's new page, which any prospect may be shown.
    CHANGE_NOTES.map((n) => [n.title, n.body]),
  ])
  const realNames = /bkm|tranquil|ultra focused|life nad|glow\+|harmonized|elderflower|swedish berries/i
  assert.equal(seed.match(realNames)?.[0], undefined)
})

test('the store promises no subscription email: the prototype sends none, so the pages and reviews do not speak of one', () => {
  const copy = JSON.stringify([VITAHEAL_CONTENT, products])
  assert.equal(copy.match(/email you before|reminder email/i)?.[0], undefined)
})

test('the header offers no tool whose page does not exist yet: only the account, at its own page', () => {
  assert.deepEqual(VITAHEAL_CHROME.headerTools, ['account'])
  assert.equal(VITAHEAL_CHROME.accountHref, '/account')
})

test('every header, footer, menu and in-copy link leads somewhere', () => {
  const known = new Set<string>([
    '/', '/cart-page', '/account', '/collections/all',
    ...VITAHEAL_COLLECTIONS.map((c) => `/collections/${handle(c.title)}`),
    ...VITAHEAL_CONTENT.filter((e) => e.kind === 'page').map((e) => `/page/${e.handle}`),
    ...VITAHEAL_CONTENT.filter((e) => e.kind === 'policy').map((e) => `/policies/${e.handle}`),
  ])
  const chrome = [
    ...VITAHEAL_CHROME.nav, ...VITAHEAL_CHROME.mobileNav,
    ...VITAHEAL_CHROME.footerColumns.flatMap((c) => [c.heading, ...c.items]),
    ...(VITAHEAL_CHROME.newsletter?.consent ?? []).filter((part) => typeof part !== 'string'),
  ].map((link) => link.href)
  const menus = VITAHEAL_MENUS.flatMap((m) => m.items.map((i) => i.target))
  const inCopy = VITAHEAL_CONTENT.flatMap((e) => [...e.body.matchAll(/href="([^"]+)"/g)].map((m) => m[1]!))
  // A badge links to its section of a page: the page must exist (its anchor is checked below).
  const badges = (VITAHEAL_CHROME.claimBadges ?? []).map((badge) => badge.href.replace(/#.*$/, ''))
  for (const href of [...chrome, ...menus, ...inCopy, ...badges]) assert.ok(known.has(href), `${href} is a real storefront path`)
})

// ── The health and supplements theme (2026-12-07) ────────────────────────────

const quality = VITAHEAL_CONTENT.find((e) => e.handle === 'quality')!
/** Real certifiers' names and marks, which a fictional brand's badges and copy must not carry. */
const CERTIFIERS = /\b(nsf|informed[- ](sport|choice)|usp|bscg|gmp|non-gmo project|vegan society|certified vegan|labdoor|clean label project)\b/i
/** Words a review must not use: reviews talk about taste, routine and delivery, never what a product does for anyone's health. */
const HEALTH_CLAIMS = /\b(cur(e|es|ed|ing)|heal(s|ed|ing)?|treat(s|ed|ment)?|prevent\w*|diagnos\w*|boost\w*|immun\w*|insomnia|anxiety|disease|symptom\w*|fixed my|helps? (me|my|with)|works?|worked|deeper|better sleep|sleep better|energy|focus\w*|pain|clearer|glow\w*)\b/i

test('the store lists four generic claim badges, each with a section on the Quality and testing page', () => {
  const badges = VITAHEAL_CHROME.claimBadges ?? []
  assert.deepEqual(badges.map((b) => b.label), ['Vegan', 'Third-party tested', 'Made in Sweden', 'No added sugar'])
  for (const badge of badges) {
    assert.equal(badge.href, `/page/quality#${badge.id}`)
    assert.ok(quality.body.includes(`id="${badge.id}"`), `the quality page has a section for ${badge.label}`)
  }
  // In the badges' order, one section each.
  const sections = [...quality.body.matchAll(/<h3 id="([^"]+)">/g)].map((m) => m[1])
  assert.deepEqual(sections, badges.map((b) => b.id))
  const copy = JSON.stringify([VITAHEAL_CHROME, VITAHEAL_CONTENT, products])
  assert.equal(copy.match(CERTIFIERS)?.[0], undefined, 'no real certifier is named')
})

test('the footer’s Help column links the FAQ and the Quality and testing page, and the store prints the FDA line', () => {
  const help = VITAHEAL_CHROME.footerColumns.find((c) => c.heading.label === 'Help')!.items.map((i) => i.href)
  assert.ok(help.includes('/page/faq') && help.includes('/page/quality'))
  assert.equal(VITAHEAL_CHROME.disclaimer, 'These statements have not been evaluated by the Food and Drug Administration. This product is not intended to diagnose, treat, cure, or prevent any disease.')
  const faq = VITAHEAL_CONTENT.find((e) => e.handle === 'faq')!.body
  for (const topic of ['Shipping', 'Subscriptions', 'Returns', 'Ingredients']) assert.ok(faq.includes(`<h3>${topic}</h3>`), `the FAQ covers ${topic}`)
})

test('every product carries what a supplement’s page shows; Nasal Strips, which is not a supplement, has no facts', () => {
  const badgeIds = new Set((VITAHEAL_CHROME.claimBadges ?? []).map((b) => b.id))
  for (const p of products) {
    const d = p.detail!
    const supplement = p.name !== 'Nasal Strips'
    assert.equal(!!d.supplementFacts, supplement, `${p.name}: facts`)
    assert.equal(!!d.ingredients, supplement, `${p.name}: other ingredients`)
    if (d.supplementFacts) {
      assert.ok(d.supplementFacts.servingSize && d.supplementFacts.servingsPerContainer && d.supplementFacts.footnote, `${p.name}: serving and footnote`)
      assert.ok(d.supplementFacts.rows.length >= 3, `${p.name}: facts rows`)
      for (const row of d.supplementFacts.rows) assert.ok(row.ingredient && row.amount, `${p.name}: ${row.ingredient}`)
      // A dagger in the panel is explained by the footnote.
      if (d.supplementFacts.rows.some((row) => row.dailyValue === '†')) assert.match(d.supplementFacts.footnote, /† Daily Value not established\./)
    }
    assert.ok(d.directions, `${p.name}: directions`)
    assert.match(d.warnings ?? '', /Keep (this product )?out of reach of children\./, `${p.name}: warnings`)
    if (supplement) assert.match(d.warnings!, /pregnant, nursing, taking medication/, `${p.name}: who asks a doctor first`)
    assert.ok((d.faq ?? []).length >= 2, `${p.name}: questions`)
    assert.ok((d.claimBadges ?? []).length > 0 && d.claimBadges!.every((id) => badgeIds.has(id)), `${p.name}: badges are the store's`)
  }
  // Collagen+ is made from bovine collagen: never marked vegan.
  assert.ok(!byName('Collagen+').detail!.claimBadges!.includes('vegan'))
  // A product whose facts list iron carries the iron warning a US label must (Balance and its refill today).
  const withIron = products.filter((p) => p.detail!.supplementFacts?.rows.some((row) => /\biron\b/i.test(row.ingredient)))
  assert.ok(withIron.length > 0)
  for (const p of withIron) assert.match(p.detail!.warnings!, /Accidental overdose of iron-containing products/, `${p.name}: iron warning`)
})

/**
 * Words that make the store's own copy a health claim. Looser than the reviews' list, which also
 * keeps reviews off effects: the store's copy names Clear Focus and asks how a subscription works.
 * The FDA line and the warnings must say "diagnose, treat, cure, or prevent", so they are not scanned.
 */
const STORE_CLAIMS = /\b(cur(e|es|ed|ing)|heal(s|ed|ing)?|treat(s|ed|ment)?|prevent\w*|diagnos\w*|boost\w*|immun\w*|improv\w*|support\w*|relie\w*|insomnia|anxiety|disease|symptom\w*|helps? (you|me|my|with)|deeper|better sleep|sleep better)\b/i

test('the store’s own supplement copy makes no health claim: questions, directions, the Quality and testing page and the FAQ', () => {
  const copy = [
    ...products.flatMap((p) => [
      ...(p.detail!.faq ?? []).map((f) => [`${p.name}: ${f.question}`, `${f.question} ${f.answer}`]),
      [`${p.name}: directions`, p.detail!.directions ?? ''],
    ]),
    ...['quality', 'faq'].map((handle) => [`/page/${handle}`, VITAHEAL_CONTENT.find((e) => e.handle === handle)!.body]),
  ]
  for (const [where, text] of copy) assert.equal(text!.match(STORE_CLAIMS)?.[0], undefined, `${where}: "${text}"`)
})

test('every product has a rating and three reviews about taste, routine and delivery, never health', () => {
  for (const p of products) {
    assert.ok(p.rating && p.rating.average >= 1 && p.rating.average <= 5 && Math.round(p.rating.average * 10) === p.rating.average * 10, `${p.name}: rating`)
    assert.equal(p.reviews?.length, 3, `${p.name}: three reviews`)
    assert.ok(p.rating.count >= p.reviews!.length, `${p.name}: count`)
    const dates = p.reviews!.map((r) => r.date)
    assert.deepEqual(dates, [...dates].sort().reverse(), `${p.name}: newest first`)
    for (const review of p.reviews!) {
      assert.match(review.author, /^[A-Z][a-z]+ [A-Z]\.$/, `${p.name}: "${review.author}" is a first name and an initial`)
      assert.ok(Number.isInteger(review.rating) && review.rating >= 1 && review.rating <= 5)
      assert.match(review.date, /^\d{4}-\d{2}-\d{2}$/)
      const words = `${review.title} ${review.text}`
      assert.equal(words.match(HEALTH_CLAIMS)?.[0], undefined, `${p.name}: "${words}"`)
    }
  }
})

test('the copy says what the checkout charges for shipping: nothing, on every order, with no threshold', () => {
  const copy = JSON.stringify([VITAHEAL_CONTENT, VITAHEAL_CHATBOT, VITAHEAL_CHROME, VITAHEAL_THEME_TEMPLATES, products])
  assert.equal(copy.match(/(free shipping|shipping is free|ships? free)[^."]*\b(over|above|from)\s*\$\d+/i)?.[0], undefined, 'no free-shipping threshold')
  const announcement = VITAHEAL_THEME_TEMPLATES.home.find((s) => s.kind === 'announcement-bar')!
  assert.match(String(announcement.settings.text), /^Free shipping on every order/)
})
