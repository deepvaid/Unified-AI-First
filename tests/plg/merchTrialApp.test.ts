// A free trial's Merchandising as the app runs it: the store it comes with, the sample products, what
// stops at a limit by every way there is to add one, what the shop serves, and what a next trial finds.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'

register('../support/appImports.mjs', import.meta.url)

const memory = new Map<string, string>()
const localStorage = {
  getItem: (key: string) => memory.get(key) ?? null,
  setItem: (key: string, value: string) => { memory.set(key, String(value)) },
  removeItem: (key: string) => { memory.delete(key) },
  key: (index: number) => [...memory.keys()][index] ?? null,
  get length() { return memory.size },
  clear: () => memory.clear(),
}
const startWindow = () => Object.assign(globalThis, { localStorage, window: Object.assign(new EventTarget(), { localStorage }) })
startWindow()

const { effectScope, nextTick } = await import('vue')
const { createPinia, setActivePinia, disposePinia, getActivePinia } = await import('pinia')
const { useAccountsStore } = await import('@/stores/useAccounts')
const { usePlgStore } = await import('@/stores/usePlg')
const { useCommerceStore } = await import('@/stores/useCommerce')
const { useContactsStore } = await import('@/stores/useContacts')
const { useDemoStores } = await import('@/stores/useDemoStores')
const { useMerchandisingStore } = await import('@/stores/useMerchandising')
const { useOnboardingStore } = await import('@/stores/useOnboarding')
const { useSalesChannelsStore } = await import('@/stores/useSalesChannels')
const { useTrialLabStore } = await import('@/stores/useTrialLab')
const { useAccountRecords } = await import('@/composables/useAccountRecords')
const { useProductStores } = await import('@/composables/useProductStores')
const { canSearch } = await import('@/storefront/storeSearch')

/** The app after a refresh, with what the browser kept. */
async function startApp() {
  const previous = getActivePinia()
  if (previous) disposePinia(previous)
  startWindow()
  setActivePinia(createPinia())
  const app = {
    accounts: useAccountsStore(), plg: usePlgStore(), channels: useSalesChannelsStore(), commerce: useCommerceStore(),
    demo: useDemoStores(), merch: useMerchandisingStore(), onboarding: useOnboardingStore(), contacts: useContactsStore(),
  }
  await nextTick()
  return app
}

/** Signed up, as `useEnterWorkspace` leaves it. */
async function signUp(company = 'Birch Supply') {
  const app = await startApp()
  const id = app.plg.createTrialAccount({ firstName: '', lastName: '', email: 'sam@example.com', companyName: company, ownerName: null })
  app.accounts.switchTo(id)
  app.onboarding.reset()
  const store = app.demo.createTrialStore(id, company)
  app.merch.setActiveChannel(store.id)
  await nextTick()
  return { ...app, id, store }
}
/** A row's id is the moment it was made, so two made by a person never share one. */
const aMoment = () => new Promise((done) => setTimeout(done, 2))
const channelOf = (app: Awaited<ReturnType<typeof startApp>>, id: string) => app.channels.channels.find((c) => c.id === id)!

test('a trial comes with one empty store, connected, with nothing of the demo company in the account', async () => {
  memory.clear()
  const app = await signUp()
  assert.deepEqual(app.channels.channelsForAccount(app.id).map((c) => c.name), ['Birch Supply'])
  assert.equal(channelOf(app, app.store.id).webStore?.merchandiseConnected, true)
  assert.equal(canSearch(channelOf(app, app.store.id), app.commerce.products), false, 'no products, no search')
  assert.equal(app.merch.planFor(app.store.id), 'trial')
  const mine = effectScope().run(() => useAccountRecords(app.id))!
  assert.deepEqual([mine.products.value.length, mine.orders.value.length, mine.contacts.value.length], [0, 0, 0])
  app.contacts.addContact({ firstName: 'Ana', email: 'ana@example.com' })
  assert.deepEqual(mine.contacts.value.map((c) => c.email), ['ana@example.com'])
  // A demo store's shopper, made by an order while this account is open, is not this account's.
  app.contacts.recordStoreOrder({ id: 9_000_001, date: '2026-12-20', total: '40.00', city: 'Oslo', customer: { name: 'Kim Berg', email: 'kim@example.com' } }, false)
  assert.equal(mine.contacts.value.length, 1)
  const demo = effectScope().run(() => useAccountRecords('2000290'))!
  assert.equal(demo.contacts.value.some((c) => c.email === 'ana@example.com'), false, 'and nothing of it in the demo company')
  assert.ok(demo.orders.value.length > 30_000)
})

test('the empty store can be given its first product, and a product put in no store goes to it', async () => {
  memory.clear()
  const app = await signUp()
  const stores = effectScope().run(() => useProductStores(app.id))!
  assert.deepEqual(stores.stores.value.map((s) => s.id), [app.store.id])
  assert.deepEqual(stores.channelIds([]), [app.store.id])
  const demo = effectScope().run(() => useProductStores('2000290'))!
  assert.deepEqual(demo.channelIds([]), [], 'the demo company keeps its shared catalogue')
})

test('sample products fill the store and turn search on, and leave the merchant’s own rules', async () => {
  memory.clear()
  const app = await signUp()
  app.merch.createSynonym({ type: 'two_way', queries: ['parka', 'coat'], leadsTo: [] })
  assert.equal(app.demo.emptyStoreOf(app.id)?.id, app.store.id)
  assert.equal(app.demo.useSampleProducts(app.store.id), true)
  assert.equal(app.demo.emptyStoreOf(app.id), undefined)
  assert.equal(app.commerce.products.filter((p) => p.channelIds?.includes(app.store.id)).length, 20)
  assert.equal(canSearch(channelOf(app, app.store.id), app.commerce.products), true)
  assert.equal(app.onboarding.completed['first-product'], true)
  const rules = () => [app.merch.synonymList.length, app.merch.searchPinList.length, app.merch.redirectList.length, app.merch.engineList.length]
  assert.deepEqual(rules(), [1, 0, 0, 0], 'none of the theme’s rules')
  await nextTick()
  const later = await startApp()
  later.accounts.switchTo(app.id)
  later.merch.setActiveChannel(app.store.id)
  assert.equal(later.commerce.products.filter((p) => p.channelIds?.includes(app.store.id)).length, 20)
  assert.deepEqual([later.merch.synonymList.length, later.merch.searchPinList.length, later.merch.engineList.length], [1, 0, 0], 'nor after a refresh')
})

test('no way of adding one gets past a trial’s limits', async () => {
  memory.clear()
  const { merch, demo, store } = await signUp()
  demo.useSampleProducts(store.id)
  const twelve = Array.from({ length: 12 }, (_, i) => i)
  const synonym = (i: number) => merch.createSynonym({ type: 'one_way', queries: [`q${i}`], leadsTo: ['x'] })
  assert.equal(twelve.map(synonym).filter(Boolean).length, 10)
  assert.equal(merch.duplicateSynonym(merch.synonymList[0]!.id), undefined)
  assert.equal(merch.roomLeft('synonyms'), 0)
  assert.equal(twelve.map((i) => merch.createSearchPin({ query: `p${i}`, pinnedProductIds: [] })).filter(Boolean).length, 10)
  assert.equal(twelve.map((i) => merch.createSearchRule({ name: `r${i}`, terms: ['a'], conditions: [] })).filter(Boolean).length, 10)
  assert.equal(twelve.map(() => merch.createRedirect({ queries: ['a'], leadsTo: '/x' })).filter(Boolean).length, 10)
  assert.equal(merch.duplicateRedirect(merch.redirectList[0]!.id), undefined)
  assert.equal(twelve.map(() => merch.createPinningRule('c')).filter(Boolean).length, 10)
  assert.equal(twelve.map(() => merch.createMerchRule()).filter(Boolean).length, 10)
  const card = (scope: 'search' | 'collections') => merch.createPromoCard({ scope, title: 't', terms: [], cards: [] })
  assert.equal(twelve.map(() => card('search')).filter(Boolean).length, 5)
  assert.equal(twelve.map(() => card('collections')).filter(Boolean).length, 5)
})

test('a hidden product counts while it is hidden, however it was switched on', async () => {
  memory.clear()
  const { merch, demo, store } = await signUp()
  demo.useSampleProducts(store.id)
  const added: unknown[] = []
  for (const product of merch.merchProductList.slice(0, 12)) {
    added.push(merch.addBlacklistedProduct(product.id))
    await aMoment()
  }
  assert.equal(added.filter(Boolean).length, 10)
  const row = merch.blacklistedProductList[0]!
  merch.toggleBlacklistedProduct(row.id)
  assert.ok(merch.addBlacklistedProduct(merch.merchProductList[15]!.id), 'one off makes room for one')
  merch.toggleBlacklistedProduct(row.id)
  assert.equal(merch.blacklistedProductList.filter((p) => p.active).length, 10)
  assert.equal(merch.blacklistedProductList.find((p) => p.id === row.id)!.active, false)
})

test('a trial has one engine of each type it includes, and cannot turn one into another', async () => {
  memory.clear()
  const { merch } = await signUp()
  const engine = (type: Parameters<typeof merch.engineRoom>[0]) => merch.createEngine({ name: type, page: 'product', type, minProducts: 4, maxProducts: 8, fallbacks: [], notes: '', conditions: [] })
  const newest = engine('newest_products')!
  assert.ok(newest)
  assert.equal(engine('newest_products'), undefined)
  assert.equal(merch.duplicateEngine(newest.id), undefined)
  assert.equal(engine('frequently_purchased_together'), undefined, 'not in the trial')
  await aMoment()
  assert.ok(engine('visual_recommendations'))
  merch.saveEngine({ ...newest, type: 'visual_recommendations' })
  assert.equal(merch.getEngine(newest.id)!.type, 'newest_products')
  merch.saveEngine({ ...newest, name: 'Renamed' })
  assert.equal(merch.getEngine(newest.id)!.name, 'Renamed')
})

test('a trial runs one campaign, with five rules and two promo cards', async () => {
  memory.clear()
  const { merch } = await signUp()
  const campaign = merch.createCampaign({ name: 'Sale', start: '2026-12-24', end: '2026-12-30' })!
  assert.equal(merch.createCampaign({ name: 'Another', start: '2026-12-24', end: '2026-12-30' }), undefined)
  assert.equal(merch.duplicateCampaign(campaign.id), undefined)
  const rule = (id: string, kind: 'pinning' | 'merchandising' | 'promo') => merch.saveCampaignRule(campaign.id, { id, kind, name: id, collectionIds: [], start: campaign.start, end: campaign.end, active: true })
  for (let i = 0; i < 4; i++) rule(`pin${i}`, 'pinning')
  for (let i = 0; i < 4; i++) rule(`rule${i}`, 'merchandising')
  for (let i = 0; i < 4; i++) rule(`promo${i}`, 'promo')
  const kinds = merch.getCampaign(campaign.id)!.rules.map((r) => r.kind)
  assert.deepEqual([kinds.filter((k) => k !== 'promo').length, kinds.filter((k) => k === 'promo').length], [5, 2])
  rule('pin0', 'pinning')
  assert.equal(merch.getCampaign(campaign.id)!.rules.length, 7, 'editing a rule needs no room')
})

test('used-up sessions pause the store’s rules, not its search; the count is kept', async () => {
  memory.clear()
  const app = await signUp()
  app.demo.useSampleProducts(app.store.id)
  app.merch.createSearchPin({ query: 'jacket', pinnedProductIds: ['1'] })
  app.merch.createEngine({ name: 'New', page: 'product', type: 'newest_products', minProducts: 4, maxProducts: 8, fallbacks: [], notes: '', conditions: [] })
  assert.equal(app.merch.searchRulesFor(app.store.id).pins.length, 1)
  assert.ok(app.merch.productEngineFor(app.store.id))
  app.merch.countSession(app.store.id)
  app.merch.countSession('northfold-demo')
  assert.equal(app.merch.sessionsUsed(app.store.id), 1)
  assert.equal(app.merch.sessionsUsed('northfold-demo'), 0, 'a demo store is not metered')
  await nextTick()
  const key = [...memory.keys()].find((k) => k.includes('merch-sessions'))!
  memory.set(key, memory.get(key)!.replace(/\b1\b(?!.*\b1\b)/, '50000'))
  const later = await startApp()
  assert.equal(later.merch.sessionsUsed(app.store.id), 50_000)
  assert.equal(later.merch.pausedFor(app.store.id), true)
  assert.deepEqual(later.merch.searchRulesFor(app.store.id), { synonyms: [], redirects: [], pins: [], hiddenProductIds: [] })
  assert.equal(later.merch.productEngineFor(app.store.id), undefined)
  assert.equal(canSearch(channelOf(later, app.store.id), later.commerce.products), true)
})

test('when the trial ends the store is on Basic: what it made is kept, and only Basic is served', async () => {
  memory.clear()
  const app = await signUp()
  app.demo.useSampleProducts(app.store.id)
  app.merch.createSynonym({ type: 'two_way', queries: ['parka', 'coat'], leadsTo: [] })
  app.plg.states[app.id]!.trialEndsAt = new Date(Date.now() - 1000).toISOString()
  assert.equal(app.merch.planFor(app.store.id), 'basic')
  assert.deepEqual(app.merch.searchRulesFor(app.store.id).synonyms, [])
  assert.equal(app.merch.synonymList.length, 1)
  assert.equal(app.merch.keptOf('synonyms', app.store.id), '1 synonym')
  assert.equal(app.merch.keptOf('redirects', app.store.id), undefined)
  app.plg.states[app.id]!.mode = 'paid'
  app.plg.states[app.id]!.merchandising = { [app.store.id]: { tier: 'build', cycle: 'monthly', startedAt: new Date().toISOString() } }
  assert.equal(app.merch.searchRulesFor(app.store.id).synonyms.length, 1, 'and runs again on a package that has it')
})

test('the demo company’s stores have everything, whatever its plan is shown as', async () => {
  memory.clear()
  const app = await startApp()
  for (const preset of ['trial-d3', 'trial-expired', 'paid-build'] as const) {
    app.plg.applyDemoPreset(preset)
    assert.equal(app.merch.planFor('northfold-demo'), 'enterprise', preset)
  }
  assert.equal(app.merch.searchRulesFor('northfold-demo').pins.length, 2)
  app.merch.setActiveChannel('northfold-demo')
  for (let i = 0; i < 12; i++) assert.ok(app.merch.createSearchPin({ query: `p${i}`, pinnedProductIds: [] }))
})

test('a trial from before trials came with a store has one the next time the app opens, once', async () => {
  memory.clear()
  const app = await startApp()
  const id = app.plg.createTrialAccount({ firstName: 'Sam', lastName: 'Birch', email: 'sam@example.com', companyName: 'Birch Supply' })
  await nextTick()
  const later = await startApp()
  await nextTick()
  assert.deepEqual(later.channels.channelsForAccount(id).map((c) => c.name), ['Birch Supply'])
  const again = await startApp()
  await nextTick()
  assert.equal(again.channels.channelsForAccount(id).length, 1)
})

test('ending a trial takes its store away, so the next one, given the same number, starts empty', async () => {
  memory.clear()
  const app = await signUp()
  app.demo.useSampleProducts(app.store.id)
  const lab = useTrialLabStore()
  lab.ensureRun('f')
  lab.linkAccount('f', app.id)
  lab.endSession({ removeAccount: true })
  assert.deepEqual(app.channels.channelsForAccount(app.id), [])
  assert.equal(app.commerce.products.some((p) => p.channelIds?.includes(app.store.id)), false)
  assert.equal([...memory.keys()].some((key) => key.includes(app.store.id)), false, 'nothing left in the browser')
  assert.equal(lab.run('f'), undefined, 'the next sign-up starts at the form')
  const next = await signUp('Oak & Co')
  assert.equal(next.id, app.id)
  assert.deepEqual(next.channels.channelsForAccount(next.id).map((c) => c.name), ['Oak & Co'])
})
