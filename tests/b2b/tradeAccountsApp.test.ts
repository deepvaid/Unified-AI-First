// Business accounts as the app runs them: the Pinia store that keeps each store's
// settings and applications, the price lists a store keeps beside them, and what
// Apply and Restore do with all three. Two browser tabs are two apps started on
// the same storage: a change one saves reaches the other as a `storage` event.
// The stores import each other with '@/', so the resolve hook is registered first.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'
import { setMaxListeners } from 'node:events'

register('../support/appImports.mjs', import.meta.url)

const memory = new Map<string, string>()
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

const { createPinia, setActivePinia, disposePinia, getActivePinia } = await import('pinia')
const { useSalesChannelsStore } = await import('@/stores/useSalesChannels')
const { useProductExtrasStore } = await import('@/stores/useProductExtras')
const { useContactsStore } = await import('@/stores/useContacts')
const { useOnboardingStore } = await import('@/stores/useOnboarding')
const { useCommerceStore } = await import('@/stores/useCommerce')
const { useNotifications } = await import('@/stores/useNotifications')
const { useUserProfile } = await import('@/stores/useUserProfile')
const { useTradeAccountsStore } = await import('@/stores/useTradeAccounts')
const { useDemoStores } = await import('@/stores/useDemoStores')
const { DEMO_STORES } = await import('@/storefront/demoStores')
const { channelStoragePrefix } = await import('@/storefront/demoStorage')
/**
 * Every demo store recorded at its current seed, as a browser that has run this version holds
 * them: nothing is seeded again just after load (useDemoStores reseedStale), so what a test does
 * straight away is kept.
 */
const SEEDS: Record<string, string> = Object.fromEntries(DEMO_STORES.map((b) => [
  `${channelStoragePrefix(b.homeChannel.id)}installed.v1`,
  JSON.stringify({ blueprintId: b.id, seedVersion: b.seedVersion, appliedAt: '2026-12-08T09:00:00.000Z' }),
]))
const { tradeDiscountFor } = await import('@/b2b/pricing')
const { DEFAULT_TRADE_SETTINGS } = await import('@/b2b/settings')
const { VITAHEAL_TRADE_BUYER_EMAIL, VITAHEAL_TRADE_SETTINGS } = await import('@/storefront/vitahealDemo')
const { localDateKey } = await import('@/maropay/model')
type ApplicationInput = import('@/b2b/applications').ApplicationInput

const { useTradeReplay } = await import('@/stores/useTradeReplay')
const { useStorefrontShopperStore } = await import('@/stores/useStorefrontShopper')
const VH = 'vitaheal-demo'
const NF = 'northfold-demo'
const SETTINGS_KEY = 'mp.vitaheal-demo.trade-settings.v1'
const APPLICATIONS_KEY = 'mp.vitaheal-demo.trade-applications.v2'
const PRICE_LISTS_KEY = 'mp.vitaheal-demo.price-lists.v1'
const today = () => localDateKey(Date.now())

const plain = (value: unknown) => JSON.parse(JSON.stringify(value))
const settle = () => new Promise((resolve) => setTimeout(resolve, 10))
/** What the stores keep, beside the seed version a demo store records on load (useDemoStores, since Vitaheal's seed 2). */
const keptKeys = () => [...memory.keys()].filter((key) => key.startsWith('mp.') && !key.endsWith('.installed.v1')).sort()
const savedBrowser = () => Object.fromEntries(keptKeys().map((key) => [key, memory.get(key)!]))

/** A tab opening in a browser that holds `saved`. */
function startApp(saved: Record<string, string> = {}) {
  memory.clear()
  for (const [key, value] of Object.entries({ ...SEEDS, ...saved })) memory.set(key, value)
  setActivePinia(createPinia())
  return {
    channels: useSalesChannelsStore(), extras: useProductExtrasStore(), contacts: useContactsStore(), notifications: useNotifications(),
    trade: useTradeAccountsStore(), demoStores: useDemoStores(),
  }
}
type App = ReturnType<typeof startApp>

/** Another tab saved `value` under `key`: this is how the tabs that are open hear of it. */
function fromAnotherTab(key: string, value: string | null) {
  if (value === null) memory.delete(key)
  else memory.set(key, value)
  window.dispatchEvent(Object.assign(new Event('storage'), { key, newValue: value }))
}

function form(email = 'lena.fischer@example.com', legalName = 'Summit Yoga Studio LLC'): ApplicationInput {
  return {
    applicant: { email, firstName: 'Lena', lastName: 'Fischer', phone: '+1 406 555 0190' },
    business: { legalName, tradingName: '', type: 'company', industry: 'Yoga studio', website: '', taxId: '81-5550190' },
    address: { line1: '14 Main Street', city: 'Bozeman', region: 'MT', postalCode: '59715', country: 'United States' },
    // Vitaheal asks every applicant for a resale certificate.
    documents: [{ id: 'doc-summit', kind: 'resale-certificate', name: 'summit-yoga-resale.pdf', size: 204_800, type: 'application/pdf', addedAt: '2026-12-01T10:00:00.000Z' }],
    termsAccepted: true,
    marketingConsent: false,
  }
}

const tradeNotes = (app: App) => app.notifications.items.filter((n) => n.id.startsWith('trade-app-'))
const priceListsOf = (app: App, channelId: string) => {
  const channel = app.channels.channels.find((c) => c.id === channelId)!
  return app.extras.pricingConfigurations.filter((p) => (p.channelId ? p.channelId === channelId : p.salesChannel === channel.name))
}
/** A price list as the price list form sends it: without its id, its product count, or the store it was seeded for. */
function asInput(list: App['extras']['pricingConfigurations'][number]) {
  const { id: _, productCount: _count, channelId: _channel, ...input } = list
  return input
}
const discountOf = (app: App, channelId: string, group = 'Wholesale') =>
  tradeDiscountFor(app.extras.pricingConfigurations, app.channels.channels.find((c) => c.id === channelId)!, group, today())

test('on load Vitaheal has business accounts on, six applications and its price list; nothing is written and nothing is announced', async () => {
  const app = startApp()
  await settle()
  assert.deepEqual(plain(app.trade.settingsFor(VH)), plain(VITAHEAL_TRADE_SETTINGS))
  assert.deepEqual(app.trade.applicationsFor(VH).map((a) => a.status), ['Pending', 'Pending', 'Pending', 'Pending', 'Approved', 'Rejected'])
  // Vitaheal's four, the three the candy wholesaler Hallonvik is seeded with, and the parts store Torqline's three.
  assert.equal(app.trade.pendingCount, 10)
  assert.equal(app.trade.buyerFor(VH, VITAHEAL_TRADE_BUYER_EMAIL)?.customerGroup, 'Wholesale')
  assert.equal(app.trade.buyerFor(VH, 'ava.brown@example.com'), undefined)
  // The other stores: off, with no applications.
  for (const id of [NF, 'lumos-demo', 'aurora-demo', 'neelam-store', 'retest-sales-notification']) {
    assert.deepEqual(plain(app.trade.settingsFor(id)), plain(DEFAULT_TRADE_SETTINGS), id)
    assert.deepEqual(app.trade.applicationsFor(id), [], id)
    assert.equal(discountOf(app, id), 0, id)
  }
  // The price lists the page always showed are still there, with Vitaheal's after them.
  assert.deepEqual(app.extras.pricingConfigurations.map((p) => [p.id, p.salesChannel]), [[1, 'Online Store'], [2, 'Online Store'], [4, 'Online Store'], [3, 'POS'], [2001, 'Vitaheal (demo)'], [4001, 'Torqline Auto Parts (demo)']])
  assert.equal(discountOf(app, VH), 30)
  assert.equal(discountOf(app, VH, 'VIP'), 0)
  assert.deepEqual(tradeNotes(app), [], 'seeded applications are old news')
  assert.deepEqual(keptKeys(), [])
})

for (const channel of [VH, 'torqline-demo', 'hallonvik-demo']) {
  test(channel + ' takes one verified application and ignores invalid codes and duplicate sends', async t => {
    t.after(() => disposePinia(getActivePinia()!))
    const shop = startApp()
    const before = shop.trade.pendingCount
    for (const code of ['', '12345', '12345a', '1234567']) {
      assert.equal(shop.trade.submitVerified(channel, form(), code).ok, false)
    }
    await settle()
    assert.equal(shop.trade.pendingCount, before)
    assert.deepEqual(keptKeys(), [])
    assert.equal(tradeNotes(shop).length, 0)
    const result = shop.trade.submitVerified(channel, form(), '000123')
    assert.ok(result.ok, JSON.stringify(result))
    assert.equal(shop.trade.submitVerified(channel, form(), '000123').ok, false)
    await settle()
    assert.equal(shop.trade.pendingCount, before + 1)
    assert.equal(tradeNotes(shop).length, 1)
  })
}

test('the sample account stays the seeded buyer after another business is approved, until it is revoked', (t) => {
  t.after(() => disposePinia(getActivePinia()!))
  const { trade } = startApp()
  const sent = trade.submitVerified(VH, form(), '000123')
  assert.ok(sent.ok)
  assert.ok(trade.approve(sent.application.id, { group: 'Wholesale' }))
  assert.equal(trade.sampleBuyerFor(VH)?.applicant.email, VITAHEAL_TRADE_BUYER_EMAIL)
  assert.ok(trade.revoke(trade.buyerFor(VH, VITAHEAL_TRADE_BUYER_EMAIL)!.id))
  assert.equal(trade.sampleBuyerFor(VH)?.id, sent.application.id)
  assert.equal(trade.sampleBuyerFor(NF), undefined)
})

test('review replay isolates decisions, contacts and session from the company and persisted queue', async t => {
  t.after(() => disposePinia(getActivePinia()!))
  const shop = startApp()
  const replay = useTradeReplay()
  const shopper = useStorefrontShopperStore()
  const id = 'torqline-demo'
  shopper.signIn(id, 'existing@example.com')
  const original = plain(shop.trade.applications)
  const records = plain(shop.trade.records)
  const tagged = plain(shop.contacts.contacts)
  const count = shop.trade.pendingCount
  replay.show('apply')
  assert.equal(shopper.emailFor(id), null)
  assert.equal(shop.trade.applicationById('ta-4004'), undefined)
  const input = { ...form(), applicant: { ...replay.draft!.applicant } }
  assert.ok(shop.trade.submitVerified(id, input, '012345').ok)
  replay.show('queue')
  assert.equal(shop.trade.applicationById('ta-4004')?.business.legalName, input.business.legalName)
  assert.ok(shop.trade.addNote('ta-4004', 'Certificate checked.'))
  replay.show('decision')
  assert.ok(shop.trade.approve('ta-4004', { group: 'Wholesale' }))
  replay.show('approval')
  assert.equal(shop.trade.applicationById('ta-4004')?.internalNotes[0]?.text, 'Certificate checked.')
  replay.show('reject')
  assert.ok(shop.trade.reject('ta-4005', { reason: 'Could not verify the business', shareReason: false }))
  replay.show('rejected')
  assert.equal(shopper.emailFor(id), 'greg.lawson@example.com')
  await settle()
  replay.show()
  await settle()
  assert.equal(shopper.emailFor(id), 'existing@example.com')
  assert.deepEqual(plain(shop.trade.applications), original)
  assert.deepEqual(plain(shop.trade.records), records)
  assert.deepEqual(plain(shop.contacts.contacts), tagged)
  assert.equal(shop.trade.pendingCount, count)
  assert.equal(tradeNotes(shop).length, 0)
  assert.equal(keptKeys().filter(key => key.includes('.trade-')).length, 0)
})

test('an application sent on the storefront is saved for the store; the same email cannot send a second one while it is open', async () => {
  const shop = startApp()
  const incomplete = shop.trade.submit(VH, { ...form(), termsAccepted: false, applicant: { ...form().applicant, phone: '' } })
  assert.equal(incomplete.ok, false)
  assert.deepEqual(!incomplete.ok && Object.keys(incomplete.errors).sort(), ['phone', 'terms'], 'Vitaheal asks for a phone number')

  const sent = shop.trade.submit(VH, form())
  assert.ok(sent.ok)
  assert.equal(sent.application.status, 'Pending')
  assert.equal(sent.application.termsVersion, '2026-12')
  assert.match(sent.application.id, /^ta-[a-z0-9]+-\d+$/)
  assert.equal(shop.trade.applicationsFor(VH)[0]?.id, sent.application.id)
  assert.equal(shop.trade.pendingCount, 11)
  await settle()
  assert.deepEqual(keptKeys(), [APPLICATIONS_KEY])
  // The tab it was sent in is told too (an admin testing the form in its own tab).
  assert.deepEqual(tradeNotes(shop).map((n) => n.id), [`trade-app-${sent.application.id}`])

  const again = shop.trade.submit(VH, form('LENA.FISCHER@example.com'))
  assert.deepEqual(again, { ok: false, message: 'This email address already has an application in review.', errors: {} })
  // A store with business accounts off takes none.
  const elsewhere = shop.trade.submit(NF, form())
  assert.equal(!elsewhere.ok && elsewhere.message, 'This store isn’t taking business account applications.')
  assert.equal(shop.trade.applicationsFor(VH).length, 7)

  // The applicant withdraws, then may apply again.
  assert.equal(shop.trade.withdraw(sent.application.id), true)
  assert.equal(shop.trade.submit(VH, form()).ok, true)
})

test('the admin tab hears of an application sent in the storefront tab, and its bell links to it', async () => {
  // The storefront tab sends one and saves it.
  const shop = startApp()
  const sent = shop.trade.submit(VH, form())
  assert.ok(sent.ok)
  await settle()
  const saved = memory.get(APPLICATIONS_KEY)!

  // The admin tab was open all along, in the same browser.
  const admin = startApp()
  await settle()
  assert.deepEqual(tradeNotes(admin), [])
  fromAnotherTab(APPLICATIONS_KEY, saved)
  await settle()
  assert.equal(admin.trade.applicationById(sent.application.id)?.status, 'Pending')
  assert.equal(admin.trade.pendingCount, 11)
  assert.deepEqual(plain(tradeNotes(admin).map(({ id, title, to, read }) => ({ id, title, to, read }))), [{
    id: `trade-app-${sent.application.id}`,
    title: 'New business account application from Summit Yoga Studio LLC on Vitaheal (demo)',
    to: { name: 'WholesaleApplicationDetail', params: { accountId: '2000290', id: sent.application.id } },
    read: false,
  }])
  // Hearing the same news again raises nothing new, and nothing is saved back.
  fromAnotherTab(APPLICATIONS_KEY, saved)
  await settle()
  assert.equal(tradeNotes(admin).length, 1)
  assert.equal(memory.get(APPLICATIONS_KEY), saved)

  // An admin tab opened later reads it from the browser and is told as well.
  const later = startApp({ [APPLICATIONS_KEY]: saved })
  await settle()
  assert.deepEqual(tradeNotes(later).map((n) => n.id), [`trade-app-${sent.application.id}`])
  assert.deepEqual(keptKeys(), [APPLICATIONS_KEY])
})

test('a store that switched the notification off raises none', async () => {
  const admin = startApp()
  admin.trade.saveSettings(VH, { ...admin.trade.settingsFor(VH), notify: false })
  assert.equal(admin.trade.submit(VH, form()).ok, true)
  await settle()
  assert.deepEqual(tradeNotes(admin), [])
  assert.deepEqual(keptKeys(), [APPLICATIONS_KEY, SETTINGS_KEY])
})

test('the merchant\'s actions carry the name of who is signed in, and reach the storefront tab', async () => {
  const admin = startApp()
  const name = useUserProfile().displayName
  const [gym, pharmacy] = admin.trade.applicationsFor(VH).map((a) => a.id) as [string, string]

  assert.equal(admin.trade.assign(gym, 'Maja Lindqvist'), true)
  assert.equal(admin.trade.addNote(gym, 'Called the front desk.'), true)
  assert.equal(admin.trade.reject(pharmacy, { reason: 'Outside the area we deliver to', shareReason: true }), true)
  assert.equal(admin.trade.reject(pharmacy, { reason: 'Again', shareReason: true }), false, 'already decided')
  assert.equal(admin.trade.reopen(pharmacy), true)
  assert.equal(admin.trade.approve('ta-none', { group: 'Wholesale' }), false)
  const gymNow = admin.trade.applicationById(gym)!
  assert.deepEqual(gymNow.timeline.slice(0, 2).map((e) => [e.by, e.actor]), [[name, 'merchant'], [name, 'merchant']])
  assert.deepEqual([gymNow.status, gymNow.reviewer, gymNow.internalNotes[0]?.by], ['Pending', 'Maja Lindqvist', name])
  assert.equal(admin.trade.pendingCount, 10, 'the reopened pharmacy is back with the rest')
  await settle()
  const saved = memory.get(APPLICATIONS_KEY)!

  // The applicant's tab: it has the same application, and withdrawing it is saved for the admin.
  const store = startApp({ [APPLICATIONS_KEY]: saved })
  const mine = store.trade.applicationsOf(VH, 'MARCUS.REED@example.com')
  assert.deepEqual(mine.map((a) => [a.id, a.status]), [[gym, 'Pending']])
  assert.equal(store.trade.withdraw(gym), true)
  await settle()
  assert.notEqual(memory.get(APPLICATIONS_KEY), saved)
  // A seeded application that comes back to the queue is not announced as new.
  assert.deepEqual(tradeNotes(store), [])
})

test('approving tags the buyer\'s contact Wholesale with the company, making the contact if there is none; revoking takes the tag off', async () => {
  const admin = startApp()
  const [gym, pharmacy] = admin.trade.applicationsFor(VH).map((a) => a.id) as [string, string]
  const contactOf = (email: string) => admin.contacts.contacts.find((c) => c.email.toLowerCase() === email)

  // No contact yet: one is made.
  assert.equal(contactOf('marcus.reed@example.com'), undefined)
  assert.equal(admin.trade.approve(gym, { group: 'Wholesale' }), true)
  const made = contactOf('marcus.reed@example.com')!
  assert.deepEqual([made.firstName, made.lastName, made.company, made.tags, made.phone], ['Marcus', 'Reed', 'Riverbend Strength', ['Wholesale'], '+1 512 555 0142'])
  assert.equal(admin.trade.buyerFor(VH, 'marcus.reed@example.com')?.id, gym)

  // A contact that exists keeps what it had and gains the tag and the company.
  const existing = admin.contacts.addContact({ firstName: 'Priya', lastName: 'Nair', email: 'Priya.Nair@example.com', tags: ['Newsletter'] })
  assert.equal(admin.trade.approve(pharmacy, { group: 'VIP' }), true)
  assert.deepEqual([contactOf('priya.nair@example.com')!.id, contactOf('priya.nair@example.com')!.tags, contactOf('priya.nair@example.com')!.company],
    [existing.id, ['Newsletter', 'Wholesale'], 'Harlow Pharmacy'])
  assert.equal(admin.trade.buyerFor(VH, 'priya.nair@example.com')?.customerGroup, 'VIP')
  assert.equal(admin.contacts.contacts.filter((c) => c.email.toLowerCase() === 'priya.nair@example.com').length, 1)

  // Revoked: no longer a buyer, the tag is gone, the contact and the application stay.
  assert.equal(admin.trade.revoke(pharmacy, 'Account not used for a business'), true)
  assert.equal(admin.trade.buyerFor(VH, 'priya.nair@example.com'), undefined)
  assert.deepEqual(contactOf('priya.nair@example.com')!.tags, ['Newsletter'])
  assert.equal(admin.trade.applicationById(pharmacy)?.revoked?.reason, 'Account not used for a business')
  assert.equal(admin.trade.revoke(pharmacy), false)
})

test('contacts follow the saved applications: the seeded buyer has one on load, an approval is still tagged after a reload, and no onboarding step is ticked', async () => {
  const contactOf = (app: App, email: string) => app.contacts.contacts.find((c) => c.email.toLowerCase() === email)
  const facts = (app: App, email: string) => { const c = contactOf(app, email); return c && [c.firstName, c.lastName, c.company, c.tags] }

  // Contacts are not kept in the browser, so the buyer the store is seeded with gets hers as the app starts.
  const admin = startApp()
  assert.deepEqual(facts(admin, VITAHEAL_TRADE_BUYER_EMAIL), ['Hannah', 'Whitfield', 'Front Range Sports Medicine', ['Wholesale']])
  assert.equal(facts(admin, 'marcus.reed@example.com'), undefined, 'a pending applicant has none')
  const [gym] = admin.trade.applicationsFor(VH).map((a) => a.id) as [string]
  admin.trade.approve(gym, { group: 'Wholesale' })
  await settle()
  // Making a buyer's contact is not the merchant adding contacts, which is what ticks the onboarding step.
  assert.equal(useOnboardingStore().statuses['add-contacts'], undefined)
  admin.contacts.addContact({ firstName: 'Ada', lastName: 'Byrne', email: 'ada.byrne@example.com' })
  assert.equal(useOnboardingStore().statuses['add-contacts'], 'verified')
  const saved = { [APPLICATIONS_KEY]: memory.get(APPLICATIONS_KEY)! }

  // After a reload the contacts start over, and both buyers have theirs again.
  const later = startApp(saved)
  await settle()
  assert.deepEqual(facts(later, 'marcus.reed@example.com'), ['Marcus', 'Reed', 'Riverbend Strength', ['Wholesale']])
  assert.deepEqual(facts(later, VITAHEAL_TRADE_BUYER_EMAIL)?.[3], ['Wholesale'])
  // Two at Vitaheal, two at Hallonvik and four across Northside.
  assert.equal(later.contacts.contacts.filter((c) => c.tags.includes('Wholesale')).length, 8)

  // Another tab revokes one: this tab hears of it and the tag comes off; the contact stays.
  const other = startApp(saved)
  other.trade.revoke(gym)
  await settle()
  const revoked = memory.get(APPLICATIONS_KEY)!
  const open = startApp(saved)
  await settle()
  fromAnotherTab(APPLICATIONS_KEY, revoked)
  await settle()
  assert.deepEqual(facts(open, 'marcus.reed@example.com'), ['Marcus', 'Reed', 'Riverbend Strength', []])
  // A revoked buyer is given no tag on the next start either.
  const afterwards = startApp({ [APPLICATIONS_KEY]: revoked })
  await settle()
  assert.equal(facts(afterwards, 'marcus.reed@example.com'), undefined)

  // Restoring the store takes back an approval made since: its tag goes too.
  const restored = startApp(saved)
  await settle()
  assert.equal(restored.demoStores.restore(VH), true)
  await settle()
  assert.deepEqual(facts(restored, 'marcus.reed@example.com')?.[3], [])
  assert.deepEqual(facts(restored, VITAHEAL_TRADE_BUYER_EMAIL)?.[3], ['Wholesale'])
})

test('a draft order raised on a demo store becomes that store\'s order, tagged Wholesale when it is for an approved trade buyer', async () => {
  const app = startApp()
  const commerce = useCommerceStore()
  const convert = (email: string, salesChannel: string) => {
    const draft = commerce.createDraftOrder({
      customer: 'Hannah Whitfield', email, phone: '', salesChannel, shippingAddress: null, billingAddress: null, shippingMethod: 'Standard',
      lineItems: [{ id: 1, name: 'Electrolytes', sku: 'VH-ELEC', price: 19.59, qty: 20, custom: false }], discount: { type: 'None', value: 0 }, notes: '',
    })
    const order = commerce.convertDraftToOrder(draft.id)!
    return [order.salesChannel, order.channelType, order.channelId, order.tags]
  }
  // Staff keyed an order the buyer emailed in: it is the store's, and the buyer's whatever the capitals.
  assert.deepEqual(convert('Hannah.Whitfield@example.com', 'Vitaheal (demo)'), ['Vitaheal (demo)', 'web_store', VH, ['Wholesale']])
  // Anyone else's order on the store is the store's too, without the tag.
  assert.deepEqual(convert('marcus.reed@example.com', 'Vitaheal (demo)'), ['Vitaheal (demo)', 'web_store', VH, []])
  // A trade buyer on one store is not one on another, and the shared channels resolve as they did.
  assert.deepEqual(convert(VITAHEAL_TRADE_BUYER_EMAIL, 'Northfold (demo)'), ['Northfold (demo)', 'web_store', NF, []])
  assert.deepEqual(convert(VITAHEAL_TRADE_BUYER_EMAIL, 'Online Store'), ['Online Store', 'web_store', 'retest-sales-notification', []])
  assert.deepEqual(convert(VITAHEAL_TRADE_BUYER_EMAIL, 'Amazon'), ['Amazon', 'marketplace', 'marketplace-amazon', []])
  assert.deepEqual(convert(VITAHEAL_TRADE_BUYER_EMAIL, 'Instagram Shop'), ['Instagram Shop', 'marketplace', null, []])
  // Once access is revoked, a new draft for them is an ordinary order.
  app.trade.revoke(app.trade.buyerFor(VH, VITAHEAL_TRADE_BUYER_EMAIL)!.id)
  assert.deepEqual(convert(VITAHEAL_TRADE_BUYER_EMAIL, 'Vitaheal (demo)'), ['Vitaheal (demo)', 'web_store', VH, []])
  const ownOrders = () => commerce.orders.filter(o => o.channelId === VH && o.customer.email.toLowerCase() === VITAHEAL_TRADE_BUYER_EMAIL)
  assert.equal(ownOrders().filter(o => o.companyId).length, 1)
  assert.ok(app.demoStores.restore(VH))
  assert.equal(ownOrders().filter(o => o.companyId).length, 0)
  assert.ok(ownOrders().some(o => !o.companyId))
})

test('an approval in the admin tab makes the shopper a trade buyer in the storefront tab, at the price list\'s discount', async () => {
  const shop = startApp()
  assert.equal(shop.trade.buyerFor(VH, 'marcus.reed@example.com'), undefined)

  const admin = startApp()
  admin.trade.approve(admin.trade.applicationsFor(VH)[0]!.id, { group: 'Wholesale' })
  await settle()
  const saved = memory.get(APPLICATIONS_KEY)!
  // Back in the storefront tab (a new app stands in for it), which hears of the approval.
  const store = startApp()
  assert.equal(store.trade.buyerFor(VH, 'marcus.reed@example.com'), undefined)
  fromAnotherTab(APPLICATIONS_KEY, saved)
  await settle()
  const buyer = store.trade.buyerFor(VH, 'marcus.reed@example.com')
  assert.equal(buyer?.customerGroup, 'Wholesale')
  assert.equal(discountOf(store, VH, buyer!.customerGroup), 30)
  void shop
})

test('a store\'s price lists are kept in the browser, so the storefront tab prices from the list the merchant just edited', async () => {
  const admin = startApp()
  const list = priceListsOf(admin, VH)[0]!
  admin.extras.updatePricingConfiguration(list.id, { ...asInput(list), percentage: 35 })
  // A list made on the price list form for this store is the store's too; one for another channel is not kept.
  admin.extras.addPricingConfiguration({ ...asInput(list), title: 'VIP pricing', audienceValue: 'VIP', percentage: 10 })
  admin.extras.addPricingConfiguration({ ...asInput(list), title: 'Counter', salesChannel: 'POS', percentage: 5 })
  await settle()
  assert.deepEqual(keptKeys(), [PRICE_LISTS_KEY])
  assert.deepEqual(JSON.parse(memory.get(PRICE_LISTS_KEY)!).map((p: { title: string }) => p.title), ['VIP pricing', 'Wholesale pricing'])
  const saved = savedBrowser()

  const store = startApp(saved)
  await settle()
  assert.equal(discountOf(store, VH), 35)
  assert.equal(discountOf(store, VH, 'VIP'), 10)
  assert.deepEqual(store.extras.pricingConfigurations.map((p) => p.salesChannel), ['Online Store', 'Online Store', 'Online Store', 'POS', 'Vitaheal (demo)', 'Vitaheal (demo)', 'Torqline Auto Parts (demo)'])
  assert.deepEqual(savedBrowser(), saved, 'reading it back writes nothing')

  // The merchant ends the list while the storefront is open: its tab follows.
  admin.extras.updatePricingConfiguration(list.id, { ...asInput(list), status: 'Draft' })
  await settle()
  fromAnotherTab(PRICE_LISTS_KEY, memory.get(PRICE_LISTS_KEY)!)
  await settle()
  assert.equal(discountOf(store, VH), 0)

  // Moved to another sales channel, it stops being the store's list.
  const moved = startApp()
  const seeded = priceListsOf(moved, VH)[0]!
  moved.extras.updatePricingConfiguration(seeded.id, { ...asInput(seeded), salesChannel: 'Online Store' })
  assert.deepEqual(priceListsOf(moved, VH), [])
  assert.equal(discountOf(moved, VH), 0)
  assert.equal(moved.extras.pricingConfigurations.find((p) => p.id === seeded.id)?.channelId, undefined)
})

test('Restore original store puts the settings, applications and price lists back as seeded and forgets what the browser kept', async () => {
  const app = startApp()
  await settle()
  const seeded = plain({ settings: app.trade.settingsFor(VH), applications: app.trade.applicationsFor(VH), priceLists: priceListsOf(app, VH) })

  app.trade.saveSettings(VH, { ...app.trade.settingsFor(VH), minOrder: 500, bankTransfer: false })
  app.trade.approve(app.trade.applicationsFor(VH)[0]!.id, { group: 'Wholesale' })
  assert.equal(app.trade.submit(VH, form()).ok, true)
  const list = priceListsOf(app, VH)[0]!
  app.extras.deletePricingConfiguration(list.id)
  await settle()
  assert.deepEqual(keptKeys(), [PRICE_LISTS_KEY, APPLICATIONS_KEY, SETTINGS_KEY])
  assert.equal(discountOf(app, VH), 0)

  // The next start reads all three back.
  const again = startApp(savedBrowser())
  await settle()
  assert.equal(again.trade.settingsFor(VH).minOrder, 500)
  assert.equal(again.trade.applicationsFor(VH).length, 7)
  assert.deepEqual(priceListsOf(again, VH), [])

  assert.equal(again.demoStores.restore(VH), true)
  await settle()
  assert.deepEqual(plain({ settings: again.trade.settingsFor(VH), applications: again.trade.applicationsFor(VH), priceLists: priceListsOf(again, VH) }), seeded)
  assert.equal(discountOf(again, VH), 30)
  assert.deepEqual(keptKeys(), [])

  // Another tab that was open follows the restore: its cleared slots take it back to the seed.
  const other = startApp()
  other.trade.saveSettings(VH, { ...other.trade.settingsFor(VH), minOrder: 900 })
  other.extras.deletePricingConfiguration(priceListsOf(other, VH)[0]!.id)
  await settle()
  for (const key of [SETTINGS_KEY, PRICE_LISTS_KEY]) fromAnotherTab(key, null)
  await settle()
  assert.equal(other.trade.settingsFor(VH).minOrder, 250)
  assert.equal(discountOf(other, VH), 30)
})

test('applying Vitaheal to another store switches its business accounts on with a price list of its own; applications are not copied, and a restore switches it off', async () => {
  const app = startApp()
  assert.equal(app.trade.settingsFor(NF).enabled, false)
  assert.equal(app.demoStores.apply(NF, 'vitaheal'), true)
  await settle()
  assert.deepEqual(plain(app.trade.settingsFor(NF)), plain(VITAHEAL_TRADE_SETTINGS))
  assert.deepEqual(app.trade.applicationsFor(NF), [])
  assert.deepEqual(priceListsOf(app, NF).map((p) => [p.salesChannel, p.channelId, p.percentage]), [['Northfold (demo)', NF, 30]])
  assert.equal(discountOf(app, NF), 30)
  // Vitaheal's own list is another list, and still its own.
  assert.equal(discountOf(app, VH), 30)
  assert.notEqual(priceListsOf(app, NF)[0]!.id, priceListsOf(app, VH)[0]!.id)

  // A business applies there; applying another theme keeps the application and takes the settings and prices away.
  assert.equal(app.trade.submit(NF, form()).ok, true)
  assert.equal(app.demoStores.apply(NF, 'lumos'), true)
  await settle()
  assert.equal(app.trade.settingsFor(NF).enabled, false)
  assert.equal(app.trade.applicationsFor(NF).length, 1)
  assert.deepEqual(priceListsOf(app, NF), [])

  assert.equal(app.demoStores.restore(NF), true)
  await settle()
  assert.equal(app.trade.settingsFor(NF).enabled, false)
  assert.deepEqual(app.trade.applicationsFor(NF), [])
  assert.deepEqual(priceListsOf(app, NF), [])
  assert.ok(!keptKeys().some((key) => key.includes(`${NF}.`)), keptKeys().join())
  assert.equal(app.trade.applicationsFor(VH).length, 6)
})

test('a store that cannot take a theme is left alone', async () => {
  const app = startApp()
  for (const id of ['neelam-store', 'retest-sales-notification', 'pos-store']) {
    app.trade.attachDemo(id)
    app.trade.reseedDemo(id)
    app.trade.restoreDemoHistory(id)
    app.extras.reseedDemo(id)
    assert.equal(app.trade.settingsFor(id).enabled, false, id)
  }
  await settle()
  assert.equal(app.extras.pricingConfigurations.length, 6)
  assert.deepEqual(keptKeys(), [])
})

// ── Companies, documents and the application number ──────────────────────────

test('an approval starts a company; the second clinic is matched to the seeded one and joins it as a buyer, and both survive a reload', async () => {
  const admin = startApp()
  // One company per seeded approval: Vitaheal's clinic, Torqline's tire shop and Hallonvik's candy shop.
  assert.deepEqual(admin.trade.companies.filter(c => !c.parentId).map((c) => c.channelId).sort(), ['hallonvik-demo', 'torqline-demo', 'torqline-demo', VH])
  const clinic = admin.trade.companies.find((c) => c.channelId === VH)!
  assert.deepEqual([clinic.id, clinic.name, clinic.customerGroup], ['co-ta-1004', 'Front Range Sports Medicine', 'Wholesale'])

  // The gym has no company to match; approving it starts one.
  const gym = admin.trade.applicationById('ta-1001')!
  assert.equal(admin.trade.companyMatching(gym), undefined)
  assert.equal(admin.trade.approve('ta-1001', { group: 'VIP' }), true)
  assert.deepEqual(admin.trade.companyOf(admin.trade.applicationById('ta-1001')!)?.name, 'Riverbend Strength')
  assert.equal(admin.trade.companies.filter(c => !c.parentId).length, 5)

  // The second clinic has the seeded company's tax ID.
  const second = admin.trade.applicationById('ta-1006')!
  assert.deepEqual([admin.trade.companyMatching(second)?.company.id, admin.trade.companyMatching(second)?.on], ['co-ta-1004', 'taxId'])
  assert.equal(admin.trade.approve('ta-1006', { group: 'VIP', joinCompanyId: 'co-nowhere' }), false, 'a company that is not there')
  // Joining takes the company's customer group, whatever was asked for.
  assert.equal(admin.trade.approve('ta-1006', { group: 'VIP', joinCompanyId: 'co-ta-1004' }), true)
  const joined = admin.trade.applicationById('ta-1006')!
  assert.deepEqual([joined.status, joined.companyId, joined.customerGroup], ['Approved', 'co-ta-1004', 'Wholesale'])
  assert.equal(joined.timeline[0]?.text, 'Approved as a buyer of Front Range Sports Medicine. Customer group: Wholesale')
  assert.equal(admin.trade.companies.filter(c => !c.parentId).length, 5, 'no second company for the clinic')
  assert.equal(admin.trade.buyerFor(VH, second.applicant.email)?.id, 'ta-1006')
  // The new buyer's contact is made on approval, under the company's name.
  await settle()
  const contact = admin.contacts.contacts.find((c) => c.email.toLowerCase() === second.applicant.email)
  assert.deepEqual([contact?.company, contact?.tags], ['Front Range Sports Medicine', ['Wholesale']])

  const later = startApp({ [APPLICATIONS_KEY]: memory.get(APPLICATIONS_KEY)! })
  assert.equal(later.trade.companies.filter(c => !c.parentId).length, 5)
  assert.equal(later.trade.companyOf(later.trade.applicationById('ta-1006')!)?.id, 'co-ta-1004')
})

test('an application sent on the storefront gets the store\'s next number and keeps what its documents were', async () => {
  const shop = startApp()
  const sent = shop.trade.submit(VH, form())
  assert.ok(sent.ok)
  assert.equal(sent.application.number, 1007, 'after the six seeded ones')
  assert.deepEqual(sent.application.documents?.map((d) => [d.kind, d.name, d.size]), [['resale-certificate', 'summit-yoga-resale.pdf', 204_800]])
  // Without the certificate Vitaheal does not take it.
  const bare = shop.trade.submit(VH, { ...form('noah.lee@example.com', 'Lee Wellness LLC'), documents: [] })
  assert.deepEqual(!bare.ok && bare.errors, { 'resale-certificate': 'Attach your resale or tax-exemption certificate.' })
  // Torqline asks for it but does not insist.
  assert.ok(shop.trade.submit('torqline-demo', { ...form(), documents: [] }).ok)

  // A seeded document opens the app's sample file; one sent from another tab has no file to open.
  assert.equal(shop.trade.documentUrl(shop.trade.applicationById('ta-1004')!.documents![0]!), '/storefront/trade-docs/sample-resale-certificate.pdf')
  assert.equal(shop.trade.documentUrl(sent.application.documents![0]!), undefined)
})

test('Northside keeps a single admin after handoff, vacancy and reload', async () => {
  const { trade } = startApp()
  const id = 'torqline-demo'
  const [parent, shop] = trade.companiesOn(id)
  assert.equal(trade.members(parent!, true).length, 4)
  assert.equal(trade.creditFor(parent!).available.amount, 926890)
  assert.equal(trade.creditFor(shop!).available.amount, 500000)
  assert.equal(trade.addUser(shop!, 'Sam Gray', ' Sam@example.com '), undefined)
  const sam = trade.buyerFor(id, 'sam@example.com')!
  assert.match(trade.addUser(parent!, 'Sam', 'SAM@example.com')!, /already/)
  assert.ok(trade.removeUser(trade.adminFor(parent!)!, sam.id))
  await settle()
  const other = startApp(savedBrowser()).trade
  assert.equal(other.adminFor(parent!)?.id, sam.id)
  assert.ok(!other.removeUser(sam, null, sam))
  assert.ok(other.removeUser(sam))
  assert.equal(other.adminFor(shop!), undefined)
  assert.ok(other.appoint(parent!, other.members(shop!)[0]!.id))
  assert.equal(other.adminFor(parent!)?.companyId, shop!.id)
})

test('merchant can revoke now and appoint later, then reapprove the original founder into a shop', async () => {
  const { trade } = startApp()
  const founder = trade.buyerFor(VH, VITAHEAL_TRADE_BUYER_EMAIL)!
  const company = founder.company
  assert.ok(trade.revoke(founder.id))
  assert.ok(trade.reopen(founder.id))
  assert.equal(trade.companyById(company.id)?.name, company.name)
  assert.equal(trade.adminFor(company), undefined)
  assert.equal(trade.addUser(company, 'Sam Webb', 'sam.webb@example.com'), undefined)
  const sam = trade.buyerFor(VH, 'sam.webb@example.com')!
  assert.equal(sam.isCompanyAdmin, false)
  assert.ok(trade.appoint(company, sam.id))
  const shop = trade.addShop(company, 'Downtown', company.address, company.taxId)!
  assert.equal(trade.addShop(shop, 'Nested', company.address, company.taxId), undefined)
  assert.ok(trade.approve(founder.id, { group: 'Wholesale', joinCompanyId: shop.id }))
  assert.equal(trade.buyerFor(VH, founder.email)?.companyId, shop.id)
  assert.equal(trade.adminFor(shop)?.id, sam.id)
  const torqline = trade.companiesOn('torqline-demo')[0]!
  assert.equal(trade.addUser(torqline, 'Sam Webb', sam.email), undefined)
  assert.equal(trade.buyerFor('torqline-demo', sam.email)?.companyId, torqline.id)
  assert.equal(trade.buyerFor(VH, sam.email)?.companyId, company.id)
  await settle()
  const loaded = startApp(savedBrowser()).trade
  assert.equal(loaded.adminFor(company)?.id, sam.id)
  assert.equal(loaded.buyerFor(VH, founder.email)?.companyId, shop.id)
  assert.equal(loaded.companyById(company.id)?.applicationId, founder.id)
})

test('a pending application cannot duplicate a buyer added before approval', () => {
  const { trade } = startApp()
  const company = trade.companiesOn(VH)[0]!
  const pending = trade.applicationsFor(VH).find(app => app.status === 'Pending')!
  assert.equal(trade.addUser(company, 'New buyer', pending.applicant.email.toUpperCase()), undefined)
  assert.equal(trade.approve(pending.id, { group: 'Wholesale' }), false)
  assert.equal(trade.applicationById(pending.id)?.status, 'Pending')
  assert.equal(trade.buyerFor(VH, pending.applicant.email)?.companyId, company.id)
})

test('a browser that saved applications with messages keeps them: the messages go, the decisions and the buyers stay', async () => {
  // What this browser saved before 22 December 2026: one application waiting on an answer, one approved with a message.
  const seeded = plain(startApp().trade.applicationsFor(VH))
  const old = seeded.map((a) => ({
    ...a,
    infoRequests: a.id === 'ta-1003' ? [{ question: 'Do you sell online?', askedBy: 'Maja Lindqvist', askedAt: a.submittedAt }] : [],
    ...(a.id === 'ta-1003' ? { status: 'Info requested' } : {}),
    ...(a.id === 'ta-1004' ? { approvalMessage: 'Welcome to Vitaheal trade.' } : {}),
    ...(a.id === 'ta-1001' ? { status: 'Withdrawn' } : {}),
  }))
  const app = startApp({ [APPLICATIONS_KEY]: JSON.stringify(old) })
  await settle()
  assert.deepEqual(app.trade.applicationsFor(VH).map((a) => [a.id, a.status]),
    [['ta-1001', 'Withdrawn'], ['ta-1002', 'Pending'], ['ta-1006', 'Pending'], ['ta-1003', 'Pending'], ['ta-1004', 'Approved'], ['ta-1005', 'Rejected']])
  assert.equal(app.trade.buyerFor(VH, VITAHEAL_TRADE_BUYER_EMAIL)?.customerGroup, 'Wholesale')
  assert.doesNotMatch(JSON.stringify(app.trade.applicationsFor(VH)), /infoRequests|approvalMessage|Do you sell online|Welcome to/)
})

test('a business turned down on a demo store can apply again the same day', () => {
  const shop = startApp()
  const sent = shop.trade.submit(VH, form())
  assert.ok(sent.ok)
  assert.equal(shop.trade.reject(sent.application.id, { reason: 'Incomplete application', note: 'The certificate has expired.', shareReason: true }), true)
  assert.equal(shop.trade.submit(VH, form()).ok, true)
})
