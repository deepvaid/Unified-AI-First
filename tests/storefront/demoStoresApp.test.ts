// The demo stores as the app runs them: every Pinia store that holds part of a
// demo store, together. The pure tests (demoStoresVitaheal, demoStoresInstall)
// check what a blueprint builds; this one checks that the stores seed it, keep
// it in the browser under the same keys as before, and put it back on restore.
// The stores import each other with '@/', so the resolve hook is registered first.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { register } from 'node:module'
import { setMaxListeners } from 'node:events'

register('../support/appImports.mjs', import.meta.url)

const memory = new Map<string, string>()
// Each app started here adds its stores' storage listeners to the one window.
const window = new EventTarget()
setMaxListeners(0, window)
Object.assign(globalThis, {
  localStorage: {
    getItem: (key: string) => memory.get(key) ?? null,
    setItem: (key: string, value: string) => { memory.set(key, String(value)) },
    removeItem: (key: string) => { memory.delete(key) },
    key: (index: number) => [...memory.keys()][index] ?? null,
    get length() { return memory.size },
    clear: () => memory.clear(),
  },
  window,
})

const { createPinia, setActivePinia } = await import('pinia')
const { useSalesChannelsStore } = await import('@/stores/useSalesChannels')
const { useCommerceStore } = await import('@/stores/useCommerce')
const { useProductExtrasStore } = await import('@/stores/useProductExtras')
const { useStoreThemesStore } = await import('@/stores/useStoreThemes')
const { useStorefrontStore } = await import('@/stores/useStorefront')
const { useStoreContentStore } = await import('@/stores/useStoreContent')
const { useStoreNavigationStore } = await import('@/stores/useStoreNavigation')
const { useStoreCampaignsStore } = await import('@/stores/useStoreCampaigns')
const { useMerchandisingStore } = await import('@/stores/useMerchandising')
const { useChatbotStore } = await import('@/stores/useChatbot')
const { useSubscriptionsStore } = await import('@/stores/useSubscriptions')
const { useTradeAccountsStore } = await import('@/stores/useTradeAccounts')
const { useCampaignsStore, STORE_CAMPAIGN_TAG } = await import('@/stores/useCampaigns')
const { useDemoStores } = await import('@/stores/useDemoStores')
const { homeBlueprintOf } = await import('@/storefront/demoStores')
const { startedLabel } = await import('@/chatbot/chatbotSettings')
const { VITAHEAL_CUSTOMERS_LIST_ID } = await import('@/stores/useCdpEntities')
const { VITAHEAL_CAMPAIGN_CONTENT_ID } = await import('@/stores/useContent')
const { NORTHFOLD_CUSTOMERS_LIST_ID, useCdpEntitiesStore } = await import('@/stores/useCdpEntities')
const { NORTHFOLD_CAMPAIGN_CONTENT_ID, useContentStore } = await import('@/stores/useContent')
const { linePlan } = await import('@/subscriptions/plans')
const { productRows } = await import('@/storefront/productPage')
const { CREATED_STORES_KEY } = await import('@/storefront/createdStores')
const { frozen, readVitaheal } = await import('./fixtures/capture-vitaheal-app.mjs')

const fixture = JSON.parse(readFileSync(new URL('./fixtures/vitaheal-seed.json', import.meta.url), 'utf8'))
/**
 * What the stores held for Vitaheal before the registry, read by readVitaheal on a
 * frozen clock: `fresh` in an empty browser, `saved` in one holding
 * vitaheal-saved-head.json. How to capture it again: fixtures/capture-vitaheal-app.mjs.
 */
const beforeRegistry = JSON.parse(readFileSync(new URL('./fixtures/vitaheal-app-head.json', import.meta.url), 'utf8'))
const SAVED_HEAD = JSON.parse(readFileSync(new URL('./fixtures/vitaheal-saved-head.json', import.meta.url), 'utf8')) as Record<string, string>
const VH = 'vitaheal-demo'
const ACCOUNT = '2000290'
/**
 * The parts whose slots moved past v1. Five moved to v2 when Vitaheal went from kronor to US dollars
 * (2026-11-26), so what a browser saved in kronor is not read again. Products moved on to v3 when
 * Vitaheal's products took supplement facts, directions, warnings, questions, badges and reviews
 * (2026-12-07), so products saved without them are not read again. Plans moved to v2 and
 * subscriptions to v3 the same day (subscriptions for BKM: renewal rules, minimum orders, failed
 * renewals), so plans and subscriptions saved before are not read again. Themes moved to v2 and the
 * chatbot to v3 the same day: the home text and the knowledge base say when the 3-month supply can be
 * cancelled and that shipping is free on every order. Every store's slot moved each time: a store that
 * took Vitaheal as its theme saved the old seed under its own key.
 */
const SLOT_VERSIONS: Record<string, number> = { campaigns: 2, chatbot: 3, conversations: 2, plans: 2, subscriptions: 3, products: 4, themes: 2 }
/** The key a part is kept under: `prefix` names the store, as channelStoragePrefix does. */
const keyOf = (prefix: string, name: string): string => `${prefix}${name}.v${SLOT_VERSIONS[name] ?? 1}`
/** Every key a store keeps for Vitaheal. The names are what browsers already hold: never rename one without meaning to drop what it holds. */
const VITAHEAL_KEYS = ['campaigns', 'chatbot', 'conversations', 'emails', 'merchandise', 'merchandising', 'plans', 'products', 'subscriptions']
  .map((name) => keyOf('mp.vitaheal-demo.', name))

const plain = (value: unknown) => JSON.parse(JSON.stringify(value))
/** Lets the stores' watchers save to the browser. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 10))
const keptKeys = () => [...memory.keys()].filter((key) => key.startsWith('mp.')).sort()
/**
 * Since Vitaheal's seed version 2 (eight more products, 2026-11-25) a browser's first start
 * seeds Vitaheal again and records the version it holds (useDemoStores reseedStale): the one
 * key loading writes. A restore clears it and writes it again. Since seed 3 (US dollars, the
 * same day) a browser at seed 2 is seeded again too, since seed 4 (the fast-track work merged
 * in, 2026-12-08) one at seed 3, since seed 5 (the storytelling sections, 2026-12-11) one at seed 4,
 * and since seed 6 (rich rows under the buy box, the same day) one at seed 5.
 */
const VH_SEED = 'mp.vitaheal-demo.installed.v1'
const seedRecord = () => JSON.parse(memory.get(VH_SEED) ?? 'null') as { blueprintId: string; seedVersion: number } | null
/** As a browser holds the store once it has recorded the current seed (4 since 2026-12-08), so nothing is seeded again. */
const atCurrentSeed = (saved: Record<string, string>) => ({ ...saved, [VH_SEED]: JSON.stringify({ blueprintId: 'vitaheal', seedVersion: 6, appliedAt: '2026-12-08T09:00:00.000Z' }) })

/** The app starting in a browser that holds `saved`. */
function startApp(saved: Record<string, string> = {}) {
  memory.clear()
  for (const [key, value] of Object.entries(saved)) memory.set(key, value)
  setActivePinia(createPinia())
  return {
    channels: useSalesChannelsStore(), commerce: useCommerceStore(), extras: useProductExtrasStore(), themes: useStoreThemesStore(),
    storefront: useStorefrontStore(), content: useStoreContentStore(), nav: useStoreNavigationStore(), storeCampaigns: useStoreCampaignsStore(),
    merch: useMerchandisingStore(), chatbot: useChatbotStore(), subscriptions: useSubscriptionsStore(), emails: useCampaignsStore(),
    trade: useTradeAccountsStore(), demoStores: useDemoStores(),
  }
}
type App = ReturnType<typeof startApp>

/** Everything a demo store is made of, across every store, for every channel. */
function stateOf(app: App) {
  return { ...catalogueOf(app), ...lookOf(app) }
}

/** What Restore original store has always put back. */
function catalogueOf(app: App) {
  const vitaheal = app.channels.channels.find((channel) => channel.id === VH)
  return plain({
    // When a channel last changed stays the last change, restore included (as before the registry).
    channels: app.channels.channels.map(({ updatedAt: _, ...channel }) => channel), products: app.commerce.products,
    chrome: app.storefront.chromeFor(vitaheal),
    storeCampaigns: app.storeCampaigns.campaigns, searchRules: app.merch.searchRulesFor(VH), chatbots: app.chatbot.chatbots,
    chats: app.chatbot.conversationsFor(101), plans: app.subscriptions.plans, contracts: app.subscriptions.contracts,
    emails: app.emails.campaigns.map((email) => email.id),
  })
}

/** The theme, collections, pages and menus: a restore puts them back only when another theme was applied. */
function lookOf(app: App) {
  return plain({
    collections: app.extras.collections, themes: app.themes.themes,
    entries: app.content.entries, blogSeo: app.content.blogSeo(VH), menus: app.nav.menus,
  })
}

/** A merchant's afternoon on Vitaheal: something changed in every part. */
async function editVitaheal(app: App) {
  app.commerce.products.find((product) => product.id === 2001)!.name = 'Unwind (edited)'
  app.subscriptions.plans.find((plan) => plan.channelId === VH)!.name = 'Plan (edited)'
  app.subscriptions.contracts.find((contract) => contract.channelId === VH)!.status = 'Paused'
  const campaign = app.storeCampaigns.campaignsForChannel(VH)[0]!
  app.storeCampaigns.saveCampaign({ ...campaign, name: 'Campaign (edited)' })
  app.merch.setActiveChannel(VH)
  app.merch.createSynonym({ type: 'two_way', queries: ['knackered'], leadsTo: ['energy'] })
  app.channels.connectMerchandising(ACCOUNT, VH)
  app.chatbot.getByChannel(VH)!.config.welcomeMessage = 'Hello (edited)'
  app.chatbot.setStatus(101, 'Inactive')
  app.themes.updateSection('theme-vitaheal', 'home', 'vitaheal-home-banner', { hidden: true })
  app.nav.deleteMenu(app.nav.menus.find((menu) => menu.channelId === VH)!.id)
  app.extras.deleteCollection(25)
  await settle()
}

test('every store seeds Vitaheal as it did before the registry, and on load writes only the seed version it holds', async () => {
  const app = startApp()
  await settle()
  const channel = app.channels.channels.find((c) => c.id === VH)!
  const { blueprint, ...webStore } = channel.webStore!
  assert.deepEqual(blueprint, { original: 'vitaheal', slot: 2 })
  assert.deepEqual(plain({ ...channel, webStore }), fixture.channel)
  assert.deepEqual(plain(app.themes.themes.find((theme) => theme.id === 'theme-vitaheal')), fixture.theme)
  assert.deepEqual(plain(app.extras.collections.filter((c) => c.salesChannels.includes(VH))), fixture.collectionRecords)
  assert.deepEqual(plain(app.content.entries.filter((entry) => entry.channelId === VH)), fixture.content)
  assert.deepEqual(plain(app.content.blogSeo(VH)), fixture.blogSeo)
  assert.deepEqual(plain(app.nav.menus.filter((menu) => menu.channelId === VH)), fixture.menus)
  assert.deepEqual(plain(app.storefront.chromeFor(channel)), fixture.chrome)
  assert.deepEqual(plain(app.commerce.products.filter((p) => p.channelIds?.includes(VH)).map(({ status: _, ...product }) => product)), fixture.products)
  assert.deepEqual(plain(app.subscriptions.plans.filter((plan) => plan.channelId === VH)), fixture.plans)
  assert.equal(app.chatbot.getByChannel(VH)?.id, 101)
  assert.equal(app.chatbot.getByChannel(VH)?.config.assistantProfile, 'wellness')
  assert.deepEqual(keptKeys(), [VH_SEED])
  assert.deepEqual([seedRecord()?.blueprintId, seedRecord()?.seedVersion], ['vitaheal', 6])
  // The next start finds it up to date: nothing is seeded again, and nothing more is written.
  const saved = Object.fromEntries(memory)
  startApp(saved)
  await settle()
  assert.deepEqual(Object.fromEntries(memory), saved)
})

test('the other stores are no demo store: no theme can be applied to them and nothing of theirs is touched', async () => {
  const app = startApp()
  await settle()
  const before = stateOf(app)
  for (const id of ['neelam-store', 'retest-sales-notification', 'shopify-fashion', 'beta-sales-channel', 'max-test-store', 'pos-store']) {
    assert.equal(app.demoStores.canApply(id), false, id)
    assert.equal(app.demoStores.apply(id, 'vitaheal'), false, id)
    assert.equal(app.demoStores.restore(id), false, id)
  }
  await settle()
  assert.deepEqual(stateOf(app), before)
  assert.deepEqual(keptKeys(), [VH_SEED])
})

test('Restore original store puts back everything it started with, its theme included, and forgets what the browser kept', async () => {
  const app = startApp()
  await settle()
  const seeded = catalogueOf(app)
  const seededLook = lookOf(app)
  await editVitaheal(app)
  app.themes.duplicateTheme('theme-vitaheal')
  await settle()
  assert.notDeepEqual(catalogueOf(app), seeded)
  assert.notDeepEqual(lookOf(app), seededLook)
  assert.ok(keptKeys().includes(keyOf('mp.vitaheal-demo.', 'themes')), keptKeys().join())
  assert.equal(app.demoStores.restore(VH), true)
  await settle()
  assert.deepEqual(catalogueOf(app), seeded)
  // Since the theme library (part 4): the theme goes back too, its copies and drafts removed, with the collections, pages and menus.
  assert.deepEqual(lookOf(app), seededLook)
  // Only the seed version it holds now, written again.
  assert.deepEqual(keptKeys().filter((key) => key.startsWith('mp.vitaheal-demo.')), [VH_SEED])
  assert.equal(seedRecord()?.seedVersion, 6)
})

test('applying the theme a store started from is a restore, and records no applied theme', async () => {
  const app = startApp()
  await settle()
  const seeded = stateOf(app)
  await editVitaheal(app)
  assert.equal(app.demoStores.blueprintOf(VH)?.id, 'vitaheal')
  assert.equal(app.demoStores.apply(VH, 'vitaheal'), true)
  await settle()
  assert.deepEqual(stateOf(app), seeded)
  // The record names the theme the store started with: no theme is applied, it only says which seed it holds.
  assert.deepEqual(keptKeys(), [VH_SEED])
  assert.deepEqual([seedRecord()?.blueprintId, seedRecord()?.seedVersion], ['vitaheal', 6])
  assert.equal(app.demoStores.restoreFacts(VH)?.applied, null)
})

test('reseeding a store keeps a product it shares with another store, in the other store only', async () => {
  const app = startApp()
  await settle()
  const vitaheal = app.channels.channels.find((channel) => channel.id === VH)!
  const shared = app.commerce.createProduct({
    name: 'Shared tote', sku: 'SHARED-1', price: '10.00', inventory: 5, category: 'Bags', vendor: 'Test', variants: 1,
    type: 'product', publishStatus: 'Published', channelIds: [VH, 'other-store'],
    detail: { salesChannels: [vitaheal.name, 'Other store'] },
  } as Parameters<typeof app.commerce.createProduct>[0])
  const only = app.commerce.createProduct({
    name: 'Vitaheal only', sku: 'VH-ONLY-1', price: '10.00', inventory: 5, category: 'Bags', vendor: 'Test', variants: 1,
    type: 'product', publishStatus: 'Published', channelIds: [VH],
  } as Parameters<typeof app.commerce.createProduct>[0])
  await settle()
  assert.equal(app.demoStores.restore(VH), true)
  await settle()
  const kept = app.commerce.products.find((product) => product.id === shared.id)
  assert.deepEqual(kept?.channelIds, ['other-store'])
  assert.deepEqual(kept?.salesChannelNames, ['Other store'])
  assert.deepEqual(kept?.detail?.salesChannels, ['Other store'])
  assert.equal(app.commerce.products.some((product) => product.id === only.id), false)
  assert.equal(app.commerce.products.filter((product) => product.channelIds?.includes(VH)).length, fixture.products.length)
})

test('what the app before the registry saved in a browser is read under the same keys, not written back, and restored away', async () => {
  // Written by the code before the registry, in a browser that walked the demo script and edited every part.
  // Its five v2 keys held kronor data under v1, its products key moved on to v3, its plans key to v2 and its
  // subscriptions key to v3 (2026-12-07); the values are as that browser saved them, under the names read now.
  // Its products have no supplement fields, so their pages show no such rows.
  const head = JSON.parse(readFileSync(new URL('./fixtures/vitaheal-saved-head.json', import.meta.url), 'utf8')) as Record<string, string>
  assert.deepEqual(Object.keys(head).sort(), VITAHEAL_KEYS)
  // As a browser that has recorded the current seed holds it. At an earlier seed, the store is seeded again (vitahealReseed.test.ts).
  const saved = atCurrentSeed(head)
  const app = startApp(saved)
  await settle()
  const unwind = app.commerce.products.find((product) => product.id === 2001)!
  assert.equal(unwind.name, 'Unwind (edited)')
  assert.deepEqual(productRows(undefined, unwind, { sizeGuide: false }).map((row) => row.source), ['description'])
  assert.equal(app.subscriptions.plans.find((plan) => plan.id === 'plan-3-month')?.name, '3-month supply (edited)')
  assert.deepEqual(app.subscriptions.contracts.filter((contract) => contract.channelId === VH).map((contract) => contract.number).sort(),
    ['S-1001', 'S-1002', 'S-1003', 'S-1004', 'S-1005', 'S-1006', 'S-1007', 'S-1008', 'S-1009'])
  assert.equal(app.storeCampaigns.campaignsForChannel(VH).find((campaign) => campaign.id === 'camp-vitaheal-winter')?.name, 'Winter wellness week (edited)')
  assert.equal(app.chatbot.getByChannel(VH)?.config.welcomeMessage, 'Hej! (edited)')
  assert.deepEqual(app.chatbot.conversationsFor(101).filter((chat) => chat.id.startsWith('live-')).map((chat) => chat.id), ['live-1795102046839'])
  assert.equal(app.channels.channels.find((channel) => channel.id === VH)?.webStore?.merchandiseConnected, true)
  assert.ok(app.merch.searchRulesFor(VH).synonyms.some((synonym) => synonym.queries.includes('knackered')))
  // The announcement saved without a store is Vitaheal's. (Its id, 34, is also a sample campaign since master added three, so match the tag too.)
  assert.ok(app.emails.campaigns.some((email) => email.id === 34 && email.config?.tag === STORE_CAMPAIGN_TAG))
  assert.deepEqual(Object.fromEntries(keptKeys().map((key) => [key, memory.get(key)])), saved)

  assert.equal(app.demoStores.restore(VH), true)
  await settle()
  assert.equal(app.emails.campaigns.some((email) => email.id === 34 && email.config?.tag === STORE_CAMPAIGN_TAG), false)
  assert.equal(app.commerce.products.find((product) => product.id === 2001)?.name, 'Unwind')
  assert.deepEqual(keptKeys(), [VH_SEED])
})

test('what a browser kept before the registry is read under the same keys, and not written back', async () => {
  const first = startApp()
  await settle()
  await editVitaheal(first)
  first.chatbot.recordConversation({ id: 'live-1', chatbotId: 101, visitor: 'Visitor', startedAt: '2026-11-18T10:00:00.000Z', topic: 'Sleep', resolved: true, messages: [] })
  first.storeCampaigns.setEmailCampaign(first.storeCampaigns.campaignsForChannel(VH)[0]!.id, first.emails.createCampaign({ kind: 'email', name: 'Announcement', tag: STORE_CAMPAIGN_TAG, audienceSummary: 'Vitaheal customers' } as Parameters<typeof first.emails.createCampaign>[0]))
  await settle()
  const saved = Object.fromEntries(keptKeys().map((key) => [key, memory.get(key)!]))
  // The keys browsers already hold, since the theme library (part 4) the theme's edits, since seed 2 the seed it holds, and the menus.
  assert.deepEqual(Object.keys(saved).filter((key) => key.startsWith('mp.vitaheal-demo.')).sort(), [...VITAHEAL_KEYS, VH_SEED, keyOf('mp.vitaheal-demo.', 'themes'), 'mp.vitaheal-demo.menus.v1'].sort())

  const second = startApp(saved)
  await settle()
  assert.equal(second.commerce.products.find((product) => product.id === 2001)?.name, 'Unwind (edited)')
  assert.equal(second.storeCampaigns.campaignsForChannel(VH)[0]?.name, 'Campaign (edited)')
  assert.equal(second.chatbot.getByChannel(VH)?.config.welcomeMessage, 'Hello (edited)')
  assert.equal(second.channels.channels.find((channel) => channel.id === VH)?.webStore?.merchandiseConnected, true)
  assert.equal(second.themes.getTheme('theme-vitaheal')?.templates.home.find((section) => section.id === 'vitaheal-home-banner')?.hidden, true)
  assert.deepEqual(stateOf(second).plans, stateOf(first).plans)
  assert.deepEqual(stateOf(second).contracts, stateOf(first).contracts)
  assert.deepEqual(stateOf(second).searchRules, stateOf(first).searchRules)
  assert.deepEqual(Object.fromEntries(keptKeys().map((key) => [key, memory.get(key)])), saved)
})

test('every store holds for Vitaheal what it held before the registry, in an empty browser and in one with saved changes', async () => {
  for (const scenario of ['fresh', 'saved'] as const) {
    const now = await frozen(async () => {
      // The saved browser as one that has recorded the current seed; at an earlier one it is seeded again (vitahealReseed.test.ts).
      const app = startApp(scenario === 'saved' ? atCurrentSeed(SAVED_HEAD) : {})
      await settle()
      return readVitaheal(app)
    })
    // What the registry adds on purpose: where the store came from, and the profile of a chatbot seeded now.
    const { blueprint, ...webStore } = now.channel.webStore
    const { assistantProfile, ...config } = now.chatbot.config
    assert.deepEqual(blueprint, { original: 'vitaheal', slot: 2 }, scenario)
    if (scenario === 'fresh') assert.equal(assistantProfile, 'wellness')
    const parts = { ...now, channel: { ...now.channel, webStore }, chatbot: { ...now.chatbot, config } }
    // Since 22 December 2026 a chat held on the store says its real day, not "Today" for good (its id has the time).
    const conversations = await frozen(async () => beforeRegistry[scenario].conversations.map((chat: { id: string; startedAt: string }) =>
      (chat.id.startsWith('live-') ? { ...chat, startedAt: startedLabel(new Date(Number(chat.id.slice(5))).toISOString()) } : chat)))
    const before = { ...beforeRegistry[scenario], conversations }
    assert.deepEqual(Object.keys(parts).sort(), Object.keys(before).sort(), scenario)
    for (const part of Object.keys(before)) assert.deepEqual(parts[part], before[part], `${scenario}: ${part}`)
  }
})

test('Vitaheal announces a campaign to its own customer list, with its own email', () => {
  const admin = homeBlueprintOf(VH)!.admin
  assert.equal(admin.audienceListId, VITAHEAL_CUSTOMERS_LIST_ID)
  assert.equal(admin.announcementContentId, VITAHEAL_CAMPAIGN_CONTENT_ID)
})

test('publishing another theme takes the old one off for good: discarding its edits later leaves it a draft', () => {
  const app = startApp()
  assert.equal(app.themes.getTheme('theme-neelam-aurora')?.status, 'Published')
  assert.equal(app.themes.getTheme('theme-neelam-lumos')?.status, 'Draft')
  app.themes.publishTheme('theme-neelam-lumos')
  app.themes.discardDraft('theme-neelam-aurora')
  assert.equal(app.themes.getTheme('theme-neelam-aurora')?.status, 'Draft')
  assert.deepEqual(app.themes.themesForChannel('neelam-store').filter((theme) => theme.status === 'Published').map((theme) => theme.id), ['theme-neelam-lumos'])
})

test('a duplicated product numbers its variants in its own block from 1, and the original keeps its ids', () => {
  const app = startApp()
  const variantIds = (id: number) => app.commerce.products.find((product) => product.id === id)!.detail!.variantsList.map((variant) => variant.id)
  const original = variantIds(2001)
  assert.ok(original.length >= 2, String(original))
  const copy = app.commerce.duplicateProduct(2001)!
  assert.deepEqual(variantIds(copy.id), original.map((_, i) => copy.id * 100 + i + 1))
  assert.deepEqual(variantIds(2001), original)
  assert.notEqual(copy.detail!.variantsList, app.commerce.products.find((product) => product.id === 2001)!.detail!.variantsList)
})

// A store made from a theme (Part 4: "Start from a theme"): the stores do not seed it
// on their own, so the app brings it in with useDemoStores().attach once its channel exists.
const CREATED = 'test-garage'
/** The keys of the created store's parts (not the record of the seed it was made at). */
const CREATED_KEYS = (kept: string[]) => kept.filter((key) => key.startsWith(`mp.demo-store.${CREATED}.`) && !key.endsWith('.installed.v1'))
/** Makes the store from the Vitaheal theme, as Create sales channel does. */
const makeGarage = (app: App) => app.demoStores.create(ACCOUNT, { name: 'Test Garage', type: 'web_store', storeBuilderEnabled: true, theme: 'vitaheal' } as Parameters<typeof app.demoStores.create>[1])
/** What the browser keeps of the made store itself, and the seed each store holds: the next start brings the store in and seeds neither again. */
const madeAndSeeded = () => Object.fromEntries(keptKeys().filter((key) => key === CREATED_STORES_KEY || key.endsWith('.installed.v1')).map((key) => [key, memory.get(key)!]))

/** What a merchant changed on the created store, as the stores hold it now. */
function createdStoreOf(app: App) {
  app.merch.setActiveChannel(CREATED)
  return plain({
    product: app.commerce.products.find((product) => product.id === 1102001)?.name,
    campaign: app.storeCampaigns.campaignsForChannel(CREATED)[0]?.name,
    plan: app.subscriptions.plans.find((plan) => plan.channelId === CREATED)?.name,
    synonyms: app.merch.searchRulesFor(CREATED).synonyms.map((synonym) => synonym.queries.join()),
    welcome: app.chatbot.getByChannel(CREATED)?.config.welcomeMessage,
    status: app.chatbot.getById(109)?.status,
    contracts: app.subscriptions.contracts.filter((contract) => contract.channelId === CREATED).map((contract) => contract.number),
    chats: app.chatbot.conversationsFor(109).map((chat) => chat.id),
  })
}

// A store made from a theme records the seed it was made at (useDemoStores.create, markSeeded), so a
// blueprint past seed 1 (Vitaheal is at 4) does not seed it again over its changes on the next start.
test('a store made from a theme comes back after a reload with every change it saved; a reseed still resets it and a restore forgets it', async () => {
  const first = startApp()
  await settle()
  const vitaheal = readVitaheal(first)
  const made = first.demoStores.create(ACCOUNT, { name: 'Test Garage', type: 'web_store', storeBuilderEnabled: true, theme: 'vitaheal' } as Parameters<typeof first.demoStores.create>[1])
  assert.deepEqual([made.id, made.webStore?.blueprint], [CREATED, { original: 'vitaheal', slot: 10 }])
  await settle()
  const seeded = createdStoreOf(first)
  assert.equal(seeded.product, 'Unwind')
  assert.equal(seeded.status, 'Active')
  assert.deepEqual(seeded.contracts, [])
  assert.deepEqual(CREATED_KEYS(keptKeys()), [], 'making a store writes none of its parts')

  // A merchant's afternoon on it, and a shopper who subscribes.
  first.commerce.products.find((product) => product.id === 1102001)!.name = 'Unwind (garage)'
  first.storeCampaigns.saveCampaign({ ...first.storeCampaigns.campaignsForChannel(CREATED)[0]!, name: 'Campaign (garage)' })
  const plan = first.subscriptions.plans.find((p) => p.channelId === CREATED)!
  plan.name = 'Plan (garage)'
  first.merch.setActiveChannel(CREATED)
  first.merch.createSynonym({ type: 'two_way', queries: ['spanner'], leadsTo: ['wrench'] })
  first.chatbot.getByChannel(CREATED)!.config.welcomeMessage = 'Hello (garage)'
  first.chatbot.setStatus(109, 'Inactive')
  first.chatbot.recordConversation({ id: 'live-garage', chatbotId: 109, visitor: 'Visitor', startedAt: '2026-11-18T10:00:00.000Z', topic: 'Sleep', resolved: true, messages: [] })
  const product = first.commerce.products.find((p) => p.channelIds?.includes(CREATED) && plan.productIds.includes(p.id))!
  first.subscriptions.startFromCheckout({
    channelId: CREATED, methodId: 'card', customer: { name: 'Garage Shopper', email: 'shopper@example.com' }, amount: { currency: 'SEK' },
    order: { id: 990001, orderNumber: '#990001', date: '2026-11-18' },
    lineItems: [{ product: product.name, productId: product.id, sku: product.sku, qty: 1, price: product.price, plan: linePlan(plan) }],
  } as unknown as Parameters<typeof first.subscriptions.startFromCheckout>[0], { methodLabel: 'Visa •••• 4242' } as Parameters<typeof first.subscriptions.startFromCheckout>[1])
  await settle()
  const edited = createdStoreOf(first)
  assert.equal(edited.contracts.length, 1)
  assert.deepEqual(CREATED_KEYS(keptKeys()), ['campaigns', 'chatbot', 'conversations', 'merchandising', 'plans', 'products', 'subscriptions'].map((name) => keyOf(`mp.demo-store.${CREATED}.`, name)))
  const saved = Object.fromEntries(keptKeys().map((key) => [key, memory.get(key)!]))

  // The next start: the store is brought in from the browser again and reads every change back, writing nothing.
  const second = startApp(saved)
  await settle()
  assert.equal(second.demoStores.attach(CREATED), true)
  await settle()
  assert.deepEqual(createdStoreOf(second), edited)
  assert.deepEqual(Object.fromEntries(keptKeys().map((key) => [key, memory.get(key)])), saved)
  // Bringing it in again changes nothing.
  assert.equal(second.demoStores.attach(CREATED), true)
  await settle()
  assert.deepEqual(createdStoreOf(second), edited)
  // Vitaheal is as it was.
  assert.deepEqual(readVitaheal(second), vitaheal)

  // A reseed (an applied theme) puts the theme's parts back; the store's own history and its chatbot's on/off stay.
  for (const store of [second.channels, second.commerce, second.extras, second.themes, second.storefront, second.content, second.nav, second.storeCampaigns, second.merch, second.chatbot, second.subscriptions, second.trade]) store.reseedDemo(CREATED)
  await settle()
  assert.deepEqual(createdStoreOf(second), { ...seeded, status: 'Inactive', contracts: edited.contracts, chats: edited.chats })
  assert.deepEqual(CREATED_KEYS(keptKeys()), ['chatbot', 'conversations', 'subscriptions'].map((name) => keyOf(`mp.demo-store.${CREATED}.`, name)))

  // A restore puts it back as it started and forgets everything this browser kept for it.
  assert.equal(second.demoStores.restore(CREATED), true)
  await settle()
  assert.deepEqual(createdStoreOf(second), seeded)
  assert.deepEqual(CREATED_KEYS(keptKeys()), [])
  assert.deepEqual(readVitaheal(second), vitaheal)
})

test('products a browser saved before the supplement fields (the v2 slot) or the starter kit (v3) are not read again: the seed comes back with facts, ratings, badges and the kit', async () => {
  // A store made from the Vitaheal theme saves its products, with one edited.
  const first = startApp(atCurrentSeed({}))
  makeGarage(first)
  first.commerce.products.find((product) => product.id === 1102001)!.name = 'Unwind (garage)'
  await settle()
  // Under the slots they had before 2026-12-07: Vitaheal's as that browser saved them (no supplement fields, no kit).
  // The browser holds both stores at their current seed, so only the slots decide what is read.
  const before = {
    ...madeAndSeeded(),
    'mp.vitaheal-demo.products.v2': SAVED_HEAD[keyOf('mp.vitaheal-demo.', 'products')]!,
    'mp.vitaheal-demo.products.v3': SAVED_HEAD[keyOf('mp.vitaheal-demo.', 'products')]!,
    [`mp.demo-store.${CREATED}.products.v2`]: memory.get(keyOf(`mp.demo-store.${CREATED}.`, 'products'))!,
  }
  assert.ok(before['mp.vitaheal-demo.products.v2'].includes('Unwind (edited)'))
  assert.ok(before[`mp.demo-store.${CREATED}.products.v2`].includes('Unwind (garage)'))

  const app = startApp(before)
  assert.equal(app.demoStores.attach(CREATED), true)
  await settle()
  for (const id of [2001, 1102001]) {
    const unwind = app.commerce.products.find((product) => product.id === id)!
    assert.equal(unwind.name, 'Unwind', `${id}: the seed, not the saved edit`)
    assert.ok(unwind.detail?.supplementFacts, `${id}: supplement facts`)
    assert.ok(unwind.rating, `${id}: rating`)
    assert.ok(unwind.detail?.claimBadges?.length, `${id}: badges`)
  }
  // The starter kit and its refills, which the plans and subscribers name, are there.
  for (const id of [2017, 2018, 2019]) assert.ok(app.commerce.products.some((product) => product.id === id), `${id}: in the store`)
  // The old keys stay as they were, and nothing is written back.
  assert.deepEqual(Object.fromEntries(keptKeys().map((key) => [key, memory.get(key)])), before)
})

test('plans and subscriptions a browser saved before renewal rules (the plans v1 and subscriptions v2 slots) are not read again, nor written back', async () => {
  // A store made from the Vitaheal theme saves its plans and subscriptions, each with an edit.
  const first = startApp(atCurrentSeed({}))
  makeGarage(first)
  first.subscriptions.plans.find((plan) => plan.channelId === CREATED)!.name = 'Plan (garage)'
  await settle()
  // Both stores' plans and Vitaheal's subscriptions under the slots they had before 2026-12-07, as those browsers saved them.
  // The browser holds both stores at their current seed, so only the slots decide what is read.
  const before = {
    ...madeAndSeeded(),
    'mp.vitaheal-demo.plans.v1': SAVED_HEAD[keyOf('mp.vitaheal-demo.', 'plans')]!,
    'mp.vitaheal-demo.subscriptions.v2': SAVED_HEAD[keyOf('mp.vitaheal-demo.', 'subscriptions')]!,
    [`mp.demo-store.${CREATED}.plans.v1`]: memory.get(keyOf(`mp.demo-store.${CREATED}.`, 'plans'))!,
  }
  assert.ok(before['mp.vitaheal-demo.plans.v1'].includes('3-month supply (edited)'))
  assert.ok(before['mp.vitaheal-demo.subscriptions.v2'].includes('S-1009'))
  assert.ok(before[`mp.demo-store.${CREATED}.plans.v1`].includes('Plan (garage)'))

  const app = startApp(before)
  assert.equal(app.demoStores.attach(CREATED), true)
  await settle()
  const plans = (channelId: string) => app.subscriptions.plans.filter((plan) => plan.channelId === channelId)
  // The seed, with its renewal rules and minimum, not the saved edits.
  assert.equal(plans(VH).find((plan) => plan.id === 'plan-3-month')?.name, '3-month supply')
  assert.equal(plans(VH).find((plan) => plan.id === 'plan-3-month')?.minOrders, 3)
  assert.ok(!plans(CREATED).some((plan) => plan.name === 'Plan (garage)'))
  assert.ok(plans(CREATED).some((plan) => plan.renewals?.length))
  // The seeded subscribers, not the saved ones (that browser's checkout subscribed Linnea Berg).
  const contracts = app.subscriptions.contracts.filter((contract) => contract.channelId === VH)
  assert.ok(!contracts.some((contract) => contract.customer.name === 'Linnea Berg'))
  assert.ok(contracts.some((contract) => contract.plan.renewsAs))
  // The old keys stay as they were, and nothing is written back.
  assert.deepEqual(Object.fromEntries(keptKeys().map((key) => [key, memory.get(key)])), before)
})

test('a theme or chatbot a browser saved before the 3-month minimum (the themes v1 and chatbot v2 slots) is not read again, nor written back', async () => {
  // Vitaheal's theme and chatbot, each edited and saved, in a browser at the current seed (so only the slots decide what is read).
  const first = startApp(atCurrentSeed({}))
  first.themes.updateSection('theme-vitaheal', 'home', 'vitaheal-home-banner', { hidden: true })
  first.chatbot.getByChannel(VH)!.config.welcomeMessage = 'Hello (edited)'
  await settle()
  const before = atCurrentSeed({
    'mp.vitaheal-demo.themes.v1': memory.get(keyOf('mp.vitaheal-demo.', 'themes'))!,
    'mp.vitaheal-demo.chatbot.v2': memory.get(keyOf('mp.vitaheal-demo.', 'chatbot'))!,
  })
  assert.ok(before['mp.vitaheal-demo.themes.v1'].includes('"hidden":true'))
  assert.ok(before['mp.vitaheal-demo.chatbot.v2'].includes('Hello (edited)'))

  const app = startApp(before)
  await settle()
  // The seed, which says when the 3-month supply can be cancelled, not the saved edits.
  assert.deepEqual(plain(app.themes.themes.find((theme) => theme.id === 'theme-vitaheal')), fixture.theme)
  assert.notEqual(app.chatbot.getByChannel(VH)!.config.welcomeMessage, 'Hello (edited)')
  // The old keys stay as they were, and nothing is written back.
  assert.deepEqual(Object.fromEntries(keptKeys().map((key) => [key, memory.get(key)])), before)
})

// ── Northfold (demo): the second demo store ─────────────────────────────────

const NF = 'northfold-demo'
const NORTHFOLD_BOT = 102
const NORTHFOLD_KEYS = (kept: string[]) => kept.filter((key) => key.startsWith(`mp.demo-store.${NF}.`))

/** Northfold's part of every store, as plain JSON. */
function northfoldOf(app: App) {
  app.merch.setActiveChannel(NF)
  const { updatedAt: _, ...channel } = app.channels.channels.find((c) => c.id === NF)!
  return plain({
    channel,
    products: app.commerce.products.filter((p) => p.channelIds?.includes(NF)),
    collections: app.extras.collections.filter((c) => c.salesChannels.includes(NF)),
    themes: app.themes.themesForChannel(NF),
    chrome: app.storefront.chromeFor(app.channels.channels.find((c) => c.id === NF)!),
    content: app.content.entries.filter((entry) => entry.channelId === NF),
    menus: app.nav.menus.filter((menu) => menu.channelId === NF),
    campaigns: app.storeCampaigns.campaignsForChannel(NF),
    searchRules: app.merch.searchRulesFor(NF),
    chatbot: app.chatbot.getByChannel(NF),
    chats: app.chatbot.conversationsFor(NORTHFOLD_BOT),
    plans: app.subscriptions.plans.filter((plan) => plan.channelId === NF),
    contracts: app.subscriptions.contracts.filter((contract) => contract.channelId === NF),
    emails: app.emails.campaigns.filter((email) => email.storeChannelId === NF).map((email) => email.id),
  })
}

test('every store seeds Northfold from its blueprint, connected to Merchandise Cloud, and writes nothing of its own to the browser on load', async () => {
  const app = startApp()
  await settle()
  const nf = northfoldOf(app)
  assert.equal(nf.channel.name, 'Northfold (demo)')
  assert.deepEqual(nf.channel.webStore.blueprint, { original: 'northfold', slot: 3 })
  assert.equal(nf.channel.webStore.currency, 'USD')
  assert.equal(nf.channel.webStore.locale, undefined)
  assert.equal(nf.channel.webStore.merchandiseConnected, true)
  assert.ok(nf.channel.connectedClouds.includes('merchandise'))
  assert.equal(nf.channel.merchandising.status, 'connected')
  // The reference ids 3001-3020, in the store's order (northfoldDemo.ts PRODUCT_SEEDS).
  assert.deepEqual(nf.products.map((p: { id: number }) => p.id), [3003, 3005, 3006, 3007, 3001, 3002, 3004, 3008, 3009, 3010, 3011, 3012, 3015, 3016, 3017, 3018, 3019, 3013, 3014, 3020])
  assert.ok(nf.products.every((p: { status: string }) => p.status), 'every product has a stock status')
  assert.deepEqual(nf.collections.map((c: { id: number; title: string }) => [c.id, c.title]), [[3901, 'New in'], [3902, 'Women'], [3903, 'Men'], [3904, 'Knitwear'], [3905, 'Outerwear'], [3906, 'Sale']])
  assert.deepEqual(nf.themes.map((t: { id: string; status: string; styles: { drawing?: string } }) => [t.id, t.status, t.styles.drawing]), [['theme-northfold', 'Published', 'sections']])
  assert.equal(nf.chrome.copyright, '© 2026 Northfold (demo store)')
  assert.equal(nf.content.length, 8)
  assert.deepEqual(nf.menus.map((m: { id: string }) => m.id), ['menu-northfold-main', 'menu-northfold-footer'])
  assert.deepEqual(nf.campaigns.map((c: { offer: { code: string } }) => c.offer.code), ['LAYERS20', 'PREVIEW15', 'KNIT15'])
  assert.equal(nf.searchRules.synonyms.length, 5)
  assert.equal(nf.chatbot.id, NORTHFOLD_BOT)
  assert.equal(nf.chatbot.status, 'Active')
  assert.equal(nf.chatbot.conversations, 138)
  assert.equal(nf.chatbot.config.assistantProfile, 'apparel')
  assert.equal(nf.chatbot.config.storeUrl, 'https://2000290-13.uat.maropost.store')
  assert.equal(nf.chats.length, 3)
  assert.deepEqual(nf.plans, [])
  assert.deepEqual(nf.contracts, [])
  // Only Vitaheal's seed version (the first start since seed 2); Northfold, at seed 1, writes nothing.
  assert.deepEqual(keptKeys(), [VH_SEED])
  // Vitaheal is as it was.
  assert.equal(app.chatbot.getByChannel(VH)?.id, 101)
  assert.equal(app.channels.channels.find((c) => c.id === VH)?.webStore?.merchandiseConnected, false)
})

test('Northfold announces a campaign to its own customer list, with its own email', () => {
  startApp()
  const admin = homeBlueprintOf(NF)!.admin
  assert.equal(admin.audienceListId, NORTHFOLD_CUSTOMERS_LIST_ID)
  assert.equal(admin.announcementContentId, NORTHFOLD_CAMPAIGN_CONTENT_ID)
  assert.equal(admin.timezone, 'America/New_York')
  const list = useCdpEntitiesStore().lists.find((l) => l.id === NORTHFOLD_CUSTOMERS_LIST_ID)
  assert.equal(list?.name, 'Northfold customers')
  assert.equal(list?.fromEmail, 'hello@northfold.example')
  assert.equal(useContentStore().items.find((item) => item.id === NORTHFOLD_CAMPAIGN_CONTENT_ID)?.name, 'Northfold: campaign announcement')
})

test('Restore original store puts Northfold back as seeded, connected again, forgets every key it kept, and leaves Vitaheal alone', async () => {
  const app = startApp()
  await settle()
  const seeded = northfoldOf(app)
  const vitaheal = readVitaheal(app)

  // A merchant's afternoon on Northfold: something changed in every part it keeps.
  app.commerce.products.find((p) => p.id === 3015)!.name = 'Linen Overshirt (edited)'
  const campaign = app.storeCampaigns.campaignsForChannel(NF)[0]!
  app.storeCampaigns.saveCampaign({ ...campaign, name: 'Fall layers (edited)' })
  app.merch.setActiveChannel(NF)
  app.merch.createSynonym({ type: 'two_way', queries: ['cardi'], leadsTo: ['cardigan'] })
  app.channels.disconnectMerchandising(ACCOUNT, NF)
  app.chatbot.getByChannel(NF)!.config.welcomeMessage = 'Hello (edited)'
  app.chatbot.setStatus(NORTHFOLD_BOT, 'Inactive')
  app.chatbot.recordConversation({ id: 'live-nf', chatbotId: NORTHFOLD_BOT, visitor: 'Visitor', startedAt: '2026-11-19T10:00:00.000Z', topic: 'Sizing', resolved: true, messages: [] })
  app.storeCampaigns.setEmailCampaign(campaign.id, app.emails.createCampaign({ kind: 'email', name: 'Fall layers: announcement', tag: STORE_CAMPAIGN_TAG, audienceSummary: 'Northfold customers' } as Parameters<typeof app.emails.createCampaign>[0]))
  await settle()
  const edited = northfoldOf(app)
  assert.equal(edited.channel.webStore.merchandiseConnected, false)
  assert.equal(edited.emails.length, 1)
  assert.deepEqual(NORTHFOLD_KEYS(keptKeys()), ['campaigns', 'chatbot', 'conversations', 'merchandise', 'merchandising', 'products'].map((name) => keyOf(`mp.demo-store.${NF}.`, name)))
  assert.ok(keptKeys().includes('mp.vitaheal-demo.emails.v1'), 'the announcement is kept with every store\'s')

  // The next start reads every change back.
  const saved = Object.fromEntries(keptKeys().map((key) => [key, memory.get(key)!]))
  const second = startApp(saved)
  await settle()
  const reloaded = northfoldOf(second)
  assert.equal(reloaded.products.find((p: { id: number }) => p.id === 3015).name, 'Linen Overshirt (edited)')
  assert.equal(reloaded.channel.webStore.merchandiseConnected, false)
  assert.equal(reloaded.chatbot.status, 'Inactive')
  assert.deepEqual(Object.fromEntries(keptKeys().map((key) => [key, memory.get(key)])), saved, 'reading it back writes nothing')

  assert.equal(second.demoStores.restore(NF), true)
  await settle()
  assert.deepEqual(northfoldOf(second), seeded)
  assert.deepEqual(NORTHFOLD_KEYS(keptKeys()), [])
  assert.deepEqual(keptKeys(), [VH_SEED], 'Northfold\'s announcement went with it, and nothing else was kept but Vitaheal\'s seed version')
  assert.deepEqual(readVitaheal(second), vitaheal)
})
