import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import {
  VITAHEAL_BLOG_SEO, VITAHEAL_CHANNEL, VITAHEAL_CHANNEL_ID, VITAHEAL_CHATBOT, VITAHEAL_CHROME, VITAHEAL_COLLECTIONS, VITAHEAL_CONTENT, VITAHEAL_MENUS, VITAHEAL_PHOTOS,
  VITAHEAL_CLAIM_BADGES, VITAHEAL_PLANS, VITAHEAL_THEME_STYLES, VITAHEAL_THEME_TEMPLATES, vitahealProducts,
} from '../../src/storefront/vitahealDemo.ts'
import { productRows } from '../../src/storefront/productPage.ts'
import { onBrandColor, purchaseOptionsSettings, themeFonts } from '../../src/storefront/themeSections.ts'
import type { ThemeSection } from '../../src/storefront/themeSections.ts'
import { formatStorePrice } from '../../src/storefront/price.ts'
import { fromDecimal, money } from '../../src/maropay/money.ts'
import { contrastRatio } from '../../src/utils/brandContrast.ts'
import { defaultOptionId, plansForProduct, purchaseOptions } from '../../src/subscriptions/plans.ts'
import { catalogFor, hasPriceRange } from '../../src/storefront/catalog.ts'
import { CHANGE_NOTES } from '../../src/changeNotes/notes.ts'

// The seed against the reference tables in docs/store-builder/bkm-build-prompt.md, section 6.
// Those tables are in kronor; since 2026-11-25 the store sells in US dollars, each n9 kr price
// as the US price point $n.99 (399 kr is $39.99), so the prices here are the tables' converted.

const products = vitahealProducts()
const byName = (name: string) => products.find((p) => p.name === name)!
const variantPrices = (name: string) => Object.fromEntries(byName(name).detail!.variantsList.map((v) => [v.title, Number(v.price)]))
const handle = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

test('the catalogue is the eight reference products at their US dollar prices, the eight added after the second review, then the starter kit and two refills', () => {
  assert.equal(products.length, 19)
  assert.deepEqual(products.slice(0, 8).map((p) => p.name), [
    'Unwind', 'Clear Focus', 'Daily NAD+', 'Nasal Strips', 'Vitaheal Electrolytes', 'Collagen+', 'Balance Refill', 'Balance',
  ])
  // Subscriptions for BKM (2026-12-07): a kit sold only on a plan, and the two refills renewals send, after the sixteen.
  assert.deepEqual(products.slice(16).map((p) => [p.id, p.name, p.price, p.purchaseOption, p.hiddenFromStorefront]), [
    [2017, 'Unwind Starter Kit', '99.99', 'subscription', undefined],
    [2018, 'Unwind Refill', '39.99', undefined, true],
    [2019, 'Clear Focus Refill', '38.99', undefined, true],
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
  // Shoppers see seventeen: the two refills are hidden from the storefront.
  assert.equal(catalogFor(products, VITAHEAL_CHANNEL_ID).length, 17)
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

test('collections match the reference, with Immunity last: eight on subscription, and the starter kit', () => {
  const counts = Object.fromEntries(VITAHEAL_COLLECTIONS.map((c) => [c.title, c.productCount]))
  assert.deepEqual(Object.keys(counts), ['Subscription', 'Sport', 'Longevity', 'Sleep', 'Hydrate', 'Immunity'])
  // Each count is the products that carry the collection.
  for (const c of VITAHEAL_COLLECTIONS) assert.equal(c.productCount, products.filter((p) => p.collections.includes(c.title)).length, c.title)
  assert.deepEqual(counts, { Subscription: 9, Sport: 6, Longevity: 6, Sleep: 4, Hydrate: 1, Immunity: 3 })
  for (const c of VITAHEAL_COLLECTIONS) assert.ok(c.productCount > 0, `${c.title} has products`)
})

test('the store is a published web store priced in US dollars', () => {
  assert.equal(VITAHEAL_CHANNEL.type, 'web_store')
  assert.equal(VITAHEAL_CHANNEL.webStore?.currency, 'USD')
  assert.equal(VITAHEAL_CHANNEL.webStore?.locale, undefined, 'dollars read "$39.99", with no locale of their own')
  assert.equal(VITAHEAL_CHANNEL.webStore?.storeBuilderEnabled, true)
})

// ── The Lumos look (second feedback round, 2026-11-25) ───────────────────────

test('the theme is Vitaheal’s navy and badges on the Lumos look: Inter in uppercase, square-ish buttons, soft white cards', () => {
  assert.deepEqual(
    { ...VITAHEAL_THEME_STYLES, brandColor: VITAHEAL_THEME_STYLES.brandColor.toLowerCase() },
    {
      brandColor: '#0a2240', accentColor: '#0a2240', background: '#ffffff', textColor: '#1b1f27',
      headingFont: 'Inter', bodyFont: 'Inter', cornerRadius: 4, buttonStyle: 'solid',
      saleBadgeColor: '#6d52ff', customBadgeColor: '#e4ff52', soldOutBadgeColor: '#000000', drawing: 'sections',
      buttonColor: '#0a2240', surfaceColor: '#f8fafc', mutedColor: '#5f6672', dividerColor: '#e5e8ee', headingCase: 'Uppercase',
      headingWeight: 500, cardColor: '#ffffff', cardRadius: 8, cardShadow: 'Soft', buttonBorderColor: '#0a2240',
      buttonHoverColor: '#16335c', buttonCase: 'Uppercase', tintColor: '#f1f4f9', measure: 1328, gutter: 56,
      heroTitleSize: 64, sectionTitleSize: 32, controlBorderColor: '#8c919b',
    },
  )
  assert.ok(themeFonts.includes(VITAHEAL_THEME_STYLES.headingFont))
})

test('the theme’s colour pairs pass WCAG 2.1 AA for text, and a field’s edge is 3:1', () => {
  const s = VITAHEAL_THEME_STYLES
  const ratio = (a: string, b: string) => contrastRatio(a, b)!
  const pairs: [string, string, string][] = [
    ['text on the page', s.textColor, s.background],
    ['text on the surface', s.textColor, s.surfaceColor!],
    ['text on the tint', s.textColor, s.tintColor!],
    ['text on a card', s.textColor, s.cardColor!],
    ['muted text on the page', s.mutedColor!, s.background],
    ['muted text on the surface', s.mutedColor!, s.surfaceColor!],
    ['muted text on the tint', s.mutedColor!, s.tintColor!],
    ['button text on the navy', onBrandColor(s.buttonColor!)!, s.buttonColor!],
    ['button text on its hover', onBrandColor(s.buttonHoverColor!)!, s.buttonHoverColor!],
    ['the navy as text on the page', s.accentColor, s.background],
    ['the navy as text on the tint', s.accentColor, s.tintColor!],
    ['sale badge', onBrandColor(s.saleBadgeColor)!, s.saleBadgeColor],
    ['sale price on a card', s.saleBadgeColor, s.cardColor!],
    ['the lime badge (Subscribe available)', onBrandColor(s.customBadgeColor)!, s.customBadgeColor],
    ['sold-out badge', onBrandColor(s.soldOutBadgeColor)!, s.soldOutBadgeColor],
  ]
  for (const [name, fg, bg] of pairs) assert.ok(ratio(fg, bg) >= 4.5, `${name}: ${ratio(fg, bg).toFixed(2)}:1`)
  // Form fields (checkout, cart, search, newsletter) sit on the page, a card or the surface: their edge is 3:1 (1.4.11).
  for (const bg of [s.background, s.cardColor!, s.surfaceColor!]) assert.ok(ratio(s.controlBorderColor!, bg) >= 3, `field edge on ${bg}: ${ratio(s.controlBorderColor!, bg).toFixed(2)}:1`)
  // The hairlines stay the paler divider, which is not a field's edge.
  assert.notEqual(s.controlBorderColor, s.dividerColor)
  assert.equal(onBrandColor(s.buttonColor!), '#ffffff')
  assert.equal(onBrandColor(s.customBadgeColor), '#121011', 'dark ink on the lime badge')
})

test('on the sections drawing, checkout and the account read US dollars and the account link', () => {
  assert.equal(VITAHEAL_THEME_STYLES.drawing, 'sections')
  assert.deepEqual([VITAHEAL_CHANNEL.webStore?.currency, VITAHEAL_CHANNEL.webStore?.locale, VITAHEAL_CHANNEL.webStore?.demo], ['USD', undefined, true])
  // No store locale: dollars and cents, on the pages and where an amount is charged.
  assert.equal(formatStorePrice(money(3999, 'USD'), VITAHEAL_CHANNEL.webStore?.locale), '$39.99')
  assert.equal(formatStorePrice(money(5877, 'USD'), VITAHEAL_CHANNEL.webStore?.locale), '$58.77')
  assert.equal(VITAHEAL_CHROME.accountHref, '/account')
})

test('the content is the pages, policies and posts the store needs', () => {
  const handles = (kind: string) => VITAHEAL_CONTENT.filter((e) => e.kind === kind).map((e) => e.handle)
  assert.deepEqual(handles('page'), ['about', 'contact', 'ambassadors', 'money-back-guarantee', 'cookies', 'quality', 'faq'])
  assert.deepEqual(handles('policy'), ['refund-policy', 'privacy-policy', 'terms-of-service', 'subscription-terms'])
  assert.equal(handles('blog').length, 3)
  for (const e of VITAHEAL_CONTENT) {
    assert.equal(e.channelId, VITAHEAL_CHANNEL_ID)
    assert.equal(e.status, 'Active')
    assert.ok(e.body.length > 80 && e.seoDescription, `${e.title} has a body and a description`)
  }
})

test('every photo the store names is a file in public/, so nothing is loaded from another site', () => {
  const photos = [...Object.values(VITAHEAL_PHOTOS), ...products.flatMap((p) => p.imageUrls!)]
  // The home page's eight photos (the Immunity tile added), and two for each product (the kit and the refills show their product line's own).
  assert.equal(photos.length, 8 + 19 * 2)
  for (const photo of photos) {
    assert.match(photo, /^\/storefront\/vitaheal\/[a-z0-9-]+\.jpg$/)
    assert.ok(existsSync(new URL(`../../public${photo}`, import.meta.url)), `${photo} exists`)
  }
})

test('the store carries a fictional brand: nothing in the seed names the real one', () => {
  const seed = JSON.stringify([
    VITAHEAL_CHANNEL, VITAHEAL_CHROME, VITAHEAL_COLLECTIONS, VITAHEAL_CONTENT, VITAHEAL_MENUS, VITAHEAL_BLOG_SEO, VITAHEAL_THEME_TEMPLATES,
    products.map((p) => ({ ...p, imageUrls: p.imageUrls!.map(decodeURIComponent) })),
    // Nor does the What's new page, which any prospect may be shown.
    CHANGE_NOTES.map((n) => [n.title, n.body]),
  ])
  const realNames = /bkm|tranquil|ultra focused|life nad|glow\+|harmonized|elderflower|swedish berries/i
  assert.equal(seed.match(realNames)?.[0], undefined)
})

test('the store promises no subscription email: the prototype sends none, so the pages and reviews do not speak of one', () => {
  const copy = JSON.stringify([VITAHEAL_CONTENT, products, VITAHEAL_THEME_TEMPLATES])
  assert.equal(copy.match(/email you before|reminder email|we email you/i)?.[0], undefined)
})

test('the header offers no tool whose page does not exist yet: the account, and search as a field once the store can search', () => {
  assert.deepEqual(VITAHEAL_CHROME.headerTools, ['account'])
  assert.equal(VITAHEAL_CHROME.accountHref, '/account')
  // The field shows only while the store is connected to Merchandise Cloud, and it starts unconnected.
  assert.equal(VITAHEAL_CHROME.headerSearch, 'field')
  assert.equal(VITAHEAL_CHANNEL.webStore?.merchandiseConnected, false)
  assert.equal(VITAHEAL_CHROME.searchPlaceholder, 'Search supplements')
})

test('the footer: the tagline, three link columns, the newsletter in a column of its own and the legal links in the bottom row', () => {
  const c = VITAHEAL_CHROME
  assert.equal(c.tagline, 'Made in Sweden, for every day')
  assert.match(VITAHEAL_CONTENT.find((e) => e.handle === 'about')!.body, /<h2>Made in Sweden, for every day<\/h2>/, 'the About page’s own words')
  assert.equal(c.newsletterColumn, true)
  assert.ok(c.newsletter?.consent?.length, 'the sign-up keeps its consent line')
  assert.deepEqual(c.footerColumns.map((col) => [col.heading.label, col.items.map((l) => l.label)]), [
    ['Shop', ['All products', 'Sleep', 'Sport', 'Longevity', 'Hydrate', 'Immunity', 'Subscription']],
    ['About Vitaheal', ['Our story', 'Ambassadors', 'Contact']],
    ['Help', ['My subscription', 'FAQ', 'Quality and testing', 'Money-back guarantee', 'Refund policy', 'Subscription terms']],
  ])
  assert.deepEqual(c.bottomLinks, [
    { label: 'Privacy policy', href: '/policies/privacy-policy' },
    { label: 'Terms of service', href: '/policies/terms-of-service' },
    { label: 'Cookies', href: '/page/cookies' },
  ])
  // The store editor's footer menu keeps the same pages, in the same order: the About and Help columns, then the legal links.
  assert.deepEqual(VITAHEAL_MENUS.find((m) => m.handle === 'footer-menu')!.items.map((i) => i.title), [
    'Our story', 'Ambassadors', 'Contact', 'My subscription', 'FAQ', 'Quality and testing', 'Money-back guarantee', 'Refund policy', 'Subscription terms',
    'Privacy policy', 'Terms of service', 'Cookies',
  ])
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
    ...(VITAHEAL_CHROME.bottomLinks ?? []),
    ...VITAHEAL_CHROME.nav.flatMap((item) => item.menu ? [...item.menu.columns.flatMap((col) => col.links), ...(item.menu.feature ? [item.menu.feature.link] : [])] : []),
    ...(VITAHEAL_CHROME.newsletter?.consent ?? []).filter((part) => typeof part !== 'string'),
  ].map((link) => link.href)
  const menus = VITAHEAL_MENUS.flatMap((m) => m.items.map((i) => i.target))
  const inCopy = VITAHEAL_CONTENT.flatMap((e) => [...e.body.matchAll(/href="([^"]+)"/g)].map((m) => m[1]!))
  const sections = Object.values(VITAHEAL_THEME_TEMPLATES).flat()
  const inTheme = [...sections.map((s) => s.settings), ...sections.flatMap((s) => s.blocks ?? []).map((b) => b.settings)]
    .flatMap((settings) => [settings.link, settings.buttonLink, settings.termsLink])
    .filter((href): href is string => typeof href === 'string' && href !== '' && !href.startsWith('/products/'))
  // A badge links to its section of a page: the page must exist (its anchor is checked below).
  for (const href of [...chrome, ...menus, ...inCopy, ...inTheme, ...badges]) assert.ok(known.has(href), `${href} is a real storefront path`)
})
  const badges = (VITAHEAL_CHROME.claimBadges ?? []).map((badge) => badge.href.replace(/#.*$/, ''))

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

// ── The health-store features (feedback round, 2026-11-24) ───────────────────

test('the header’s Shop and About open a panel of links; Subscription goes straight to its collection', () => {
  const nav = VITAHEAL_CHROME.nav
  assert.deepEqual(nav.map((item) => [item.label, item.href, !!item.menu]), [
    ['Shop', '/collections/all', true], ['Subscription', '/collections/subscription', false], ['About', '/page/about', true],
  ])
  const shop = nav[0]!.menu!
  assert.deepEqual(shop.columns.map((c) => [c.heading, c.links.map((l) => l.label)]), [
    ['Shop by goal', ['Sleep', 'Sport', 'Longevity', 'Hydrate', 'Immunity']],
    ['More ways to shop', ['All products', 'Subscribe and save']],
  ])
  assert.equal(shop.feature?.link.href, '/collections/subscription')
  assert.match(shop.feature!.heading, /20% to 30%/)
  assert.deepEqual(nav[2]!.menu!.columns.map((c) => c.heading), ['About Vitaheal', 'Help'])
  // On a phone the same links open in place, then the account and the cart.
  assert.deepEqual(VITAHEAL_CHROME.mobileNav.slice(0, nav.length), nav)
  assert.deepEqual(VITAHEAL_CHROME.mobileNav.slice(nav.length).map((item) => item.href), ['/account', '/cart-page'])
  // The store editor's main menu lists the header's three links.
  assert.deepEqual(VITAHEAL_MENUS.find((m) => m.handle === 'main-menu')!.items.map((i) => i.title), ['Shop', 'Subscription', 'About'])
})

test('every product carries its facts, a supplement\'s panel or a table, and every collection a line under its title', () => {
  for (const p of vitahealProducts()) assert.ok(p.detail!.supplementFacts || p.detail!.specs?.length, `${p.name} has its facts`)
  // A product without a panel (Nasal Strips, which is not a supplement) shows its facts as a table.
  for (const p of vitahealProducts().filter((x) => !x.detail!.supplementFacts)) {
    const facts = p.detail!.specs!
    assert.ok(facts.length >= 6, `${p.name} has its facts`)
    assert.ok(facts.some((f) => f.label === 'Free from'), `${p.name} says what it is free from`)
    assert.ok(facts.some((f) => /^How to (take|use) it$/.test(f.label)), `${p.name} says how to take it`)
    assert.deepEqual(facts.at(-1), { label: 'Made in', value: 'Sweden' })
  }
  for (const c of VITAHEAL_COLLECTIONS) assert.ok(c.description.length > 20, `${c.title} says what it is for`)
})

const sectionOf = (id: string): ThemeSection => Object.values(VITAHEAL_THEME_TEMPLATES).flat().find((s) => s.id === id)!

test('the home page: the hero with its badge and three figures, the promises scrolling, the goals carousel, the range, two stories, the promise as pillars, the campaign, the figures and three quotes', () => {
  const home = VITAHEAL_THEME_TEMPLATES.home
  assert.deepEqual(home.map((s) => s.kind), [
    'announcement-bar', 'header', 'image-banner', 'marquee', 'collection-grid', 'featured-products', 'image-with-text',
    'benefit-pillars', 'campaign-banner', 'image-with-text', 'stats-strip', 'testimonials', 'footer',
  ])
  // The sign-up is the footer's newsletter column on every page, not a home section.
  assert.equal(home.some((s) => s.kind === 'newsletter' || s.kind === 'rich-text'), false)

  const hero = sectionOf('vitaheal-home-banner')
  const settings = (s: ThemeSection, keys: string[]) => keys.map((key) => s.settings[key])
  assert.deepEqual(settings(hero, ['badge', 'headline', 'height', 'image']), [
    'Made in Sweden', 'Supplements that do one job well', 'Large', '/storefront/vitaheal/hero.jpg',
  ])
  // Words on the left, in the page's colours on a wash (white words over the photo's bright mist
  // did not reach 3:1); the photo is cropped so the runner sits past the wash.
  assert.equal(hero.settings.contentPosition, 'Center left')
  assert.equal(hero.settings.accentWords, 'one job well')
  assert.deepEqual(hero.blocks!.map((b) => (b.kind === 'stat' ? [b.kind, b.settings.value, b.settings.label] : [b.kind, b.settings.label, b.settings.link])), [
    ['button', 'Shop all products', '/collections/all'],
    ['button', 'Subscribe and save', '/collections/subscription'],
    ['stat', '20–30%', 'Saved on a plan'],
    ['stat', 'Free', 'Shipping on every order'],
    ['stat', '30 days', 'Money back on Unwind'],
  ])
  // The figures are the store's own facts, as its plans and pages state them: no rating, no count of customers.
  assert.deepEqual(VITAHEAL_PLANS.map((p) => p.discountPct).sort(), [20, 30])
  assert.match(String(sectionOf('vitaheal-home-announcement').settings.text), /^Free shipping on every order/)
  assert.match(VITAHEAL_CONTENT.find((e) => e.handle === 'money-back-guarantee')!.body, /30 days to try Unwind/)

  const goals = sectionOf('vitaheal-home-collections')
  assert.deepEqual(settings(goals, ['title', 'accentWords', 'layout', 'tileStyle', 'background', 'tileRatio', 'columns']), [
    'Shop by goal', 'goal', 'Carousel', 'Label over photo', 'Tint', 'Landscape', 3,
  ])
  assert.deepEqual(goals.blocks!.map((b) => [b.settings.label, b.settings.link]), [
    // Immunity, new for winter, is third: in view on a desktop, where the carousel shows three.
    ['Sleep', '/collections/sleep'], ['Sport', '/collections/sport'], ['Immunity', '/collections/immunity'],
    ['Longevity', '/collections/longevity'], ['Hydrate', '/collections/hydrate'],
  ])
  assert.equal(goals.blocks!.find((b) => b.id === 'vitaheal-collection-immunity')!.settings.image, VITAHEAL_PHOTOS.tileImmunity)
  assert.deepEqual(settings(sectionOf('vitaheal-home-featured'), ['eyebrow', 'title', 'collection', 'productCount', 'layout']), [
    'Blended and packed in Sweden', 'Our range', 'all', 12, 'Carousel',
  ])
  assert.deepEqual(home.filter((s) => s.kind === 'image-with-text').map((s) => [s.settings.buttonLabel, s.settings.imageSide]), [['Shop Unwind', 'Left'], ['Shop Clear Focus', 'Right']])

  // The promise as three numbered pillars (2026-12-11; four icon cards before): free shipping and the
  // guarantee scroll past in the strip under the banner, which says the store's five promises.
  const promises = sectionOf('vitaheal-home-promises')
  assert.deepEqual(settings(promises, ['eyebrow', 'title', 'background']), ['Why Vitaheal', 'The Vitaheal promise', 'Page'])
  assert.equal(promises.settings.source, undefined, 'the pillars are its own features, not a product’s')
  assert.deepEqual(promises.blocks!.map((b) => b.settings.title), ['Tested, batch by batch', 'Short labels', 'Subscribe and save'])
  assert.deepEqual(sectionOf('vitaheal-home-marquee').blocks!.map((b) => b.settings.text), [
    'Blended and packed in Sweden', 'Every batch third-party tested', 'Free shipping on every order', 'Skip or pause anytime',
    '30-day money-back guarantee on Unwind',
  ])
  // The running campaign under its own name (no title of the section's), with a button to the range.
  assert.deepEqual(settings(sectionOf('vitaheal-home-campaign'), ['eyebrow', 'title', 'buttonLabel', 'buttonLink', 'background']), [
    'Limited time', '', 'Shop the offer', '/collections/all', 'Solid',
  ])
  assert.deepEqual(sectionOf('vitaheal-home-stats').blocks!.map((b) => b.settings.value), ['100%', '16', '30 days'])
  // Three quotes, each a review a product page shows, word for word, with the product it is about.
  const quotes = sectionOf('vitaheal-home-reviews').blocks!
  assert.deepEqual(quotes.map((b) => [b.settings.author, b.settings.detail]), [['Rachel M.', 'Unwind'], ['Tom H.', 'Clear Focus'], ['Ben A.', 'Vitaheal Electrolytes']])
  for (const quote of quotes) {
    const reviews = byName(String(quote.settings.detail)).reviews!
    assert.ok(reviews.some((r) => r.author === quote.settings.author && r.text === quote.settings.text && r.rating === quote.settings.rating), `${quote.settings.author}'s words are their review's`)
  }
})

test('every template has the Lumos header and footer, and every section and block id starts with "vitaheal-"', () => {
  for (const [template, sections] of Object.entries(VITAHEAL_THEME_TEMPLATES)) {
    const header = sections.find((s) => s.kind === 'header')!
    const footer = sections.find((s) => s.kind === 'footer')!
    assert.deepEqual([header.id, header.settings.menuStyle, header.settings.sticky, header.settings.colorScheme], [`vitaheal-${template}-header`, 'Inline', true, 'Light'])
    assert.deepEqual([footer.id, footer.settings.showSocial, footer.settings.columns, footer.settings.colorScheme], [`vitaheal-${template}-footer`, false, 3, 'Light'])
    // A copy in another store takes its prefix (demoStores/vitaheal.ts reprefixes "vitaheal-").
    for (const id of [...sections.map((s) => s.id), ...sections.flatMap((s) => s.blocks ?? []).map((b) => b.id)]) assert.match(id, /^vitaheal-/)
  }
  assert.deepEqual(Object.keys(VITAHEAL_THEME_TEMPLATES), ['home', 'product', 'collection', 'cart'])
})

test('the product page: the plans, then the description open and the label\'s rows; it opens on the lowest-priced choice', () => {
  const t = VITAHEAL_THEME_TEMPLATES
  // Under the buy box, the storytelling sections (2026-12-11, after the Flawless › Heal preset), then the row of others.
  assert.deepEqual(t.product.map((s) => s.kind), [
    'header', 'product-detail', 'marquee', 'product-story', 'benefit-pillars', 'ingredient-cards', 'comparison-table',
    'stats-strip', 'testimonials', 'faq', 'featured-products', 'footer',
  ])
  const detail = sectionOf('vitaheal-product-detail')
  assert.deepEqual(detail.settings, {
    galleryLayout: 'Thumbnails', imageRatio: 'Square', sizeGuide: false, fitment: false, showReviews: true,
    preselectVariant: true, quantity: true, stockLine: true, stickyBar: true, rowStyle: 'Rich',
  })
  assert.deepEqual(detail.blocks!.map((b) => [b.kind, b.settings.title ?? '', b.settings.source ?? '', b.settings.open ?? '']), [
    ['purchase-options', '', '', ''],
    ['collapsible-row', 'Description', 'description', true],
    ['collapsible-row', '', 'facts', false],
    ['collapsible-row', '', 'ingredients', false],
    ['collapsible-row', '', 'quality', false],
    ['collapsible-row', '', 'directions', false],
    ['collapsible-row', 'How subscriptions work', 'custom', false],
    ['collapsible-row', '', 'warnings', false],
    ['collapsible-row', '', 'faq', false],
    ['collapsible-row', 'Shipping and returns', 'delivery-returns', false],
  ])
  assert.equal(detail.blocks![1]!.id, 'vitaheal-row-description')
  const unwind = vitahealProducts()[0]!
  const rows = productRows(detail.blocks, unwind, { sizeGuide: false, hasPlans: true, badges: VITAHEAL_CLAIM_BADGES })
  assert.deepEqual(rows.map((r) => r.title), ['Description', 'Supplement facts', 'Other ingredients', 'Quality and testing', 'How to use', 'How subscriptions work', 'Warnings', 'FAQ', 'Shipping and returns'])
  // Quality and testing: Unwind's four badges, each with what it means, as the quality page says it.
  assert.deepEqual(rows[3]!.badges.map((b) => [b.label, !!b.note]), [['Vegan', true], ['Third-party tested', true], ['Made in Sweden', true], ['No added sugar', true]])
  assert.equal(productRows(detail.blocks, unwind, { sizeGuide: false, hasPlans: true }).some((r) => r.source === 'quality'), false, 'without the store\'s badges the row is left out')
  assert.ok(rows[1]!.supplementFacts)
  // Nasal Strips is not a supplement: its facts are a table, "Product facts".
  const strips = productRows(detail.blocks, byName('Nasal Strips'), { sizeGuide: false, hasPlans: false })
  assert.deepEqual(strips.find((r) => r.source === 'facts')?.title, 'Product facts')
  assert.deepEqual(strips.find((r) => r.source === 'facts')?.specs, byName('Nasal Strips').detail!.specs)
  assert.deepEqual([sectionOf('vitaheal-product-related').settings.title], ['You may also like'])

  // The collection page: boxed cards with quick add, four to a row, a price filter and sort. The cart is as it was.
  assert.deepEqual(sectionOf('vitaheal-collection-grid').settings, {
    title: '', columns: 4, filters: true, facets: 'price', sort: true, quickAdd: true, cardStyle: 'Boxed',
  })
  assert.deepEqual(t.collection.map((s) => s.kind), ['header', 'collection-grid', 'footer'])
  assert.deepEqual(t.cart.map((s) => s.kind), ['header', 'cart-summary', 'footer'])
  assert.deepEqual(sectionOf('vitaheal-cart-summary').settings, { showNotes: false, upsells: true })
})

test('“How subscriptions work” shows only on a product sold on a plan: on Unwind and Creatine, not on Nasal Strips or Omega-3, and on Balance once a plan offers it', () => {
  const detail = sectionOf('vitaheal-product-detail')
  assert.deepEqual(detail.blocks!.filter((b) => b.settings.plansOnly === true).map((b) => b.id), ['vitaheal-row-subscription'])
  const titles = (name: string, plans: typeof VITAHEAL_PLANS = VITAHEAL_PLANS) => {
    const product = byName(name)
    const hasPlans = plansForProduct(plans, VITAHEAL_CHANNEL_ID, product.id).length > 0
    return productRows(detail.blocks, product, { sizeGuide: false, hasPlans }).map((r) => r.title)
  }
  const onPlan = products.filter((p) => plansForProduct(VITAHEAL_PLANS, VITAHEAL_CHANNEL_ID, p.id).length > 0).map((p) => p.name)
  assert.deepEqual(onPlan, ['Unwind', 'Clear Focus', 'Daily NAD+', 'Vitaheal Electrolytes', 'Collagen+', 'Plant Protein', 'Daily Greens', 'Creatine', 'Unwind Starter Kit'])
  for (const name of onPlan) assert.ok(titles(name).includes('How subscriptions work'), name)
  for (const name of ['Nasal Strips', 'Balance', 'Balance Refill', 'Vitamin D3 + K2', 'Omega-3', 'Magnesium', 'Vitamin C + Zinc', 'Daily Multi']) {
    assert.ok(!titles(name).includes('How subscriptions work'), name)
  }
  // The merchant puts Balance on the monthly plan: the row comes with it. Paused, the plan offers it nothing again.
  const balance = byName('Balance').id
  const withBalance = VITAHEAL_PLANS.map((p) => (p.id === 'plan-monthly' ? { ...p, productIds: [...p.productIds, balance] } : p))
  assert.ok(titles('Balance', withBalance).includes('How subscriptions work'))
  const paused = withBalance.map((p) => (p.id === 'plan-monthly' ? { ...p, status: 'Paused' as const } : p))
  assert.equal(titles('Balance', paused).includes('How subscriptions work'), false)
})

test('the plans, their prices and the default are as they were: the 3-month supply is still chosen first', () => {
  assert.deepEqual(VITAHEAL_PLANS.map((p) => [p.name, p.discountPct, p.unitsPerDelivery, p.isDefault, p.options]), [
    ['3-month supply', 30, 3, true, undefined], ['Monthly subscription', 20, 1, false, undefined],
  ])
  const options = purchaseOptions(fromDecimal('27.99', 'USD')!, plansForProduct(VITAHEAL_PLANS, VITAHEAL_CHANNEL_ID, 2005))
  const block = purchaseOptionsSettings({ templates: VITAHEAL_THEME_TEMPLATES })!
  assert.equal(block.subscriptionFirst, false)
  assert.equal(defaultOptionId(options, block.subscriptionFirst), 'plan-3-month')
  // Every page that states the saving states the plans' own.
  const terms = VITAHEAL_CONTENT.find((e) => e.kind === 'policy' && e.handle === 'subscription-terms')!.body
  assert.match(terms, /monthly subscription saves 20% and a 3-month supply saves 30%/)
})
