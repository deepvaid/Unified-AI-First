// What a merchant changes in the store editor, and when shoppers get it: theme edits stay
// a draft until Publish (what the browser saved before drafts were private counts as
// published, since shoppers already saw it), and pages and menus are kept in the browser
// and shown by the shop, here and in another tab.
// The stores import each other with '@/', so the resolve hook is registered first.
import { afterEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'
import { setMaxListeners } from 'node:events'

register('../support/appImports.mjs', import.meta.url)

const memory = new Map<string, string>()
let window = new EventTarget()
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

const { createPinia, disposePinia, setActivePinia } = await import('pinia')
const { useSalesChannelsStore } = await import('@/stores/useSalesChannels')
const { useStoreThemesStore } = await import('@/stores/useStoreThemes')
const { useStoreContentStore } = await import('@/stores/useStoreContent')
const { useStoreNavigationStore } = await import('@/stores/useStoreNavigation')
const { useStorefrontStore } = await import('@/stores/useStorefront')
const { useStoreCampaignsStore } = await import('@/stores/useStoreCampaigns')
const { useDemoStores } = await import('@/stores/useDemoStores')
const { DEMO_STORES } = await import('@/storefront/demoStores')

const ACCOUNT = '2000290'
const NF = 'northfold-demo'
const SHOP = 'maple-lane'
const STORES = DEMO_STORES.map((blueprint) => blueprint.homeChannel.id)

const tabs: ReturnType<typeof createPinia>[] = []
afterEach(async () => {
  for (const tab of tabs.splice(0)) disposePinia(tab)
  setActivePinia(undefined)
  await new Promise((resolve) => setImmediate(resolve))
})
const settle = () => new Promise((resolve) => setTimeout(resolve, 10))

/** The app starting in a browser that holds `saved` (nothing: a first visit). */
async function startApp(saved: Record<string, string> = {}) {
  window = Object.assign(new EventTarget(), { localStorage })
  setMaxListeners(0, window)
  Object.assign(globalThis, { window })
  memory.clear()
  for (const [key, value] of Object.entries(saved)) memory.set(key, value)
  const pinia = createPinia()
  tabs.push(pinia)
  setActivePinia(pinia)
  const app = {
    channels: useSalesChannelsStore(), themes: useStoreThemesStore(), content: useStoreContentStore(), nav: useStoreNavigationStore(),
    storefront: useStorefrontStore(), campaigns: useStoreCampaignsStore(), demoStores: useDemoStores(),
  }
  await settle()
  return app
}
type App = Awaited<ReturnType<typeof startApp>>
const browser = () => Object.fromEntries(memory)
const themesKey = (id: string) => (id === 'vitaheal-demo' ? 'mp.vitaheal-demo.themes.v2' : `mp.demo-store.${id}.themes.v2`)
const makeShop = (app: App) => app.demoStores.create(ACCOUNT, { name: 'Maple Lane', type: 'web_store', storeBuilderEnabled: true, merchandiseConnected: false, theme: 'northfold' })

/** Another tab saved `value` under `key`. */
function otherTabSaved(key: string, value: string) {
  memory.set(key, value)
  window.dispatchEvent(Object.assign(new Event('storage'), { key, newValue: value }))
}

const brand = (app: App, id: string) => app.themes.themeForChannel(id)!.styles.brandColor
const shopBrand = (app: App, id: string) => app.themes.publishedThemeFor(id)!.styles.brandColor

for (const id of [...STORES, SHOP]) {
  test(`${id}: a theme edit reaches shoppers on Publish, not before; Discard takes back only the draft`, async () => {
    let app = await startApp()
    if (id === SHOP) makeShop(app)
    const theme = app.themes.themeForChannel(id)!
    const was = theme.styles.brandColor
    app.themes.updateStyles(theme.id, { brandColor: '#123456' })
    assert.equal(brand(app, id), '#123456', 'the builder shows the draft')
    assert.equal(shopBrand(app, id), was, 'shoppers do not')
    await settle()

    app = await startApp(browser())
    assert.equal(brand(app, id), '#123456', 'the draft is there after a reload')
    assert.equal(shopBrand(app, id), was, 'and still private')

    app.themes.publishTheme(theme.id)
    assert.equal(shopBrand(app, id), '#123456')
    app.themes.updateStyles(theme.id, { brandColor: '#654321' })
    app.themes.discardDraft(theme.id)
    assert.equal(brand(app, id), '#123456')
    await settle()
    assert.equal(shopBrand(await startApp(browser()), id), '#123456')
  })
}

test('a section or a block changed in the draft leaves the published theme alone', async () => {
  const app = await startApp()
  const theme = app.themes.themeForChannel(NF)!
  const before = JSON.stringify(app.themes.publishedThemeFor(NF))
  const banner = theme.templates.home.find((s) => s.blocks?.length)!
  app.themes.updateBlock(theme.id, 'home', banner.id, banner.blocks![0]!.id, { settings: { text: 'Draft words' } })
  app.themes.updateSection(theme.id, 'home', banner.id, { settings: { headline: 'Draft headline' } })
  app.themes.removeSection(theme.id, 'home', theme.templates.home.at(-1)!.id)
  assert.equal(JSON.stringify(app.themes.publishedThemeFor(NF)), before)
})

test('a theme saved before drafts were private: what shoppers saw is what is published, and nothing is lost', async () => {
  let app = await startApp()
  const theme = app.themes.themeForChannel(NF)!
  app.themes.updateStyles(theme.id, { brandColor: '#123456' })
  const copy = app.themes.duplicateTheme(theme.id)!
  app.themes.updateStyles(copy.id, { brandColor: '#abcdef' })
  await settle()
  // As the build before kept it: the same two lists, with no word on drafts.
  const { draftsPrivate, ...old } = JSON.parse(memory.get(themesKey(NF))!) as Record<string, unknown>
  assert.equal(draftsPrivate, true)
  app = await startApp({ [themesKey(NF)]: JSON.stringify(old) })
  assert.equal(shopBrand(app, NF), '#123456', 'the shop looks as it did yesterday')
  const now = app.themes.themeForChannel(NF)!
  assert.equal(now.publishedAt, now.updatedAt, 'and the builder has nothing left to publish')
  assert.equal(app.themes.getTheme(copy.id)!.styles.brandColor, '#abcdef', 'the draft copy keeps its edit')
  assert.equal(app.themes.getTheme(copy.id)!.status, 'Draft')

  // From here on a new edit is a draft again.
  app.themes.updateStyles(now.id, { brandColor: '#654321' })
  await settle()
  app = await startApp(browser())
  assert.equal(shopBrand(app, NF), '#123456')
  assert.equal(brand(app, NF), '#654321')
})

test('the shop in another tab follows a Publish, not a draft', async () => {
  const builder = await startApp()
  const theme = builder.themes.themeForChannel(NF)!
  const was = theme.styles.brandColor
  builder.themes.updateStyles(theme.id, { brandColor: '#123456' })
  await settle()
  const draft = memory.get(themesKey(NF))!
  builder.themes.publishTheme(theme.id)
  await settle()
  const published = memory.get(themesKey(NF))!

  const shop = await startApp()
  otherTabSaved(themesKey(NF), draft)
  assert.equal(shopBrand(shop, NF), was)
  otherTabSaved(themesKey(NF), published)
  assert.equal(shopBrand(shop, NF), '#123456')
})

test('publishing a copy puts it on the shop; Apply and Restore put the theme they bring there, drafts or not', async () => {
  const app = await startApp()
  const theme = app.themes.themeForChannel(NF)!
  const copy = app.themes.duplicateTheme(theme.id)!
  app.themes.updateStyles(copy.id, { brandColor: '#abcdef' })
  assert.equal(app.themes.publishedThemeFor(NF)!.id, theme.id)
  app.themes.publishTheme(copy.id)
  assert.equal(app.themes.publishedThemeFor(NF)!.id, copy.id)
  assert.equal(shopBrand(app, NF), '#abcdef')
  app.themes.updateStyles(copy.id, { brandColor: '#000000' })

  assert.equal(app.demoStores.apply(NF, 'torqline'), true)
  assert.deepEqual(app.themes.publishedThemeFor(NF)!.templates, app.demoStores.snapshotOf(NF)!.theme.templates)
  assert.equal(app.demoStores.restore(NF), true)
  assert.equal(app.themes.publishedThemeFor(NF)!.id, theme.id)
  assert.equal(shopBrand(app, NF), app.demoStores.snapshotOf(NF)!.theme.styles.brandColor)
})

// ── Pages and menus ──────────────────────────────────────────────────────────

const channelOf = (app: App, id: string) => app.channels.channels.find((c) => c.id === id)!
const chromeOf = (app: App, id: string) => app.storefront.chromeFor(channelOf(app, id))
const labels = (links: { label: string }[]) => links.map((link) => link.label)
const copyOf = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T

test('a store nobody edited draws the theme’s own header and footer, and keeps nothing', async () => {
  const app = await startApp()
  for (const id of STORES) assert.deepEqual(chromeOf(app, id), app.demoStores.snapshotOf(id)!.chrome, id)
  await settle()
  assert.deepEqual([...memory.keys()].filter((key) => /\.(menus|content)\.v/.test(key)), [])
})

test('every link of a theme’s Main menu and Footer menu is one its shop shows', async () => {
  const app = await startApp()
  for (const id of STORES) {
    const { chrome, menus } = app.demoStores.snapshotOf(id)!
    const has = (links: { label: string; href: string }[], item: { title: string; target: string }) => links.some((l) => l.label === item.title && l.href === item.target)
    for (const item of menus.find((m) => m.handle === 'main-menu')!.items) {
      assert.ok(has(chrome.nav, item) && has(chrome.mobileNav, item), `${id}: ${item.title} in the header and the phone menu`)
    }
    const footer = [...chrome.footerColumns.flatMap((column) => column.items), ...(chrome.bottomLinks ?? [])]
    for (const item of menus.find((m) => m.handle === 'footer-menu')!.items) assert.ok(has(footer, item), `${id}: ${item.title} in the footer`)
  }
})

test('a saved page is there after a reload and in the shop, and a hidden one is not', async () => {
  let app = await startApp()
  makeShop(app)
  const about = app.content.entryByHandle(SHOP, 'page', 'about')!
  app.content.saveEntry({ ...about, title: 'About Maple Lane' })
  const added = app.content.saveEntry({ ...about, id: 'page-new', title: 'Our workshop', handle: undefined })
  assert.equal(added.handle, 'our-workshop', 'a new page gets an address')
  assert.equal(app.content.saveEntry({ ...about, id: 'page-new-2', title: 'Our workshop', handle: undefined }).handle, 'our-workshop-2')
  await settle()

  app = await startApp(browser())
  assert.equal(app.content.entryByHandle(SHOP, 'page', 'about')!.title, 'About Maple Lane')
  assert.equal(app.content.entryByHandle(SHOP, 'page', 'our-workshop')!.title, 'Our workshop')
  assert.equal(app.content.entryByHandle(NF, 'page', 'about')!.title, 'About Northfold', 'the theme’s own store keeps its page')
  app.content.setEntryStatus(about.id, 'Inactive')
  await settle()
  app = await startApp(browser())
  assert.equal(app.content.entryByHandle(SHOP, 'page', 'about'), undefined)
  assert.equal(app.demoStores.restore(SHOP), true)
  assert.equal(app.content.entryByHandle(SHOP, 'page', 'about')!.title, 'About Northfold')
  assert.equal(app.content.entryByHandle(SHOP, 'page', 'our-workshop'), undefined)
  await settle()
  assert.equal(memory.has(`mp.demo-store.${SHOP}.content.v1`), false)
})

test('the shop’s header, phone menu and footer follow the saved menus, after a reload and in another tab', async () => {
  let app = await startApp()
  const before = copyOf(chromeOf(app, NF))
  const [main, footer] = app.nav.menusForChannel(NF).map(copyOf) as [ReturnType<App['nav']['menusForChannel']>[number], ReturnType<App['nav']['menusForChannel']>[number]]
  main.items[0]!.title = 'Fresh in'
  main.items.splice(2, 1) // Men goes
  main.items.push({ id: 'mi-extra', title: 'Gifts', linkType: 'collection', target: '/collections/gifts' })
  app.nav.saveMenu(main)
  footer.items.find((item) => item.title === 'Contact')!.title = 'Talk to us'
  app.nav.saveMenu(footer)
  const check = (tab: App) => {
    const chrome = chromeOf(tab, NF)
    assert.deepEqual(labels(chrome.nav), ['Fresh in', 'Women', 'Knitwear', 'Outerwear', 'Sale', 'Gifts'])
    assert.equal(chrome.nav[0]!.href, before.nav[0]!.href)
    assert.equal(chrome.nav.at(-1)!.href, '/collections/gifts')
    assert.deepEqual(labels(chrome.mobileNav).slice(0, 7), ['Fresh in', 'Women', 'Knitwear', 'Outerwear', 'Sale', 'Gifts', 'Shop all'], 'the phone menu too, its other links where they were')
    assert.deepEqual(labels(chrome.footerColumns[1]!.items), ['Size guide', 'Shipping and returns', 'Fabric and care', 'Talk to us', 'Your account'])
    assert.deepEqual(chrome.footerColumns[0], before.footerColumns[0], 'the Shop column is not the footer menu’s')
    assert.deepEqual(app.storefront.previewHeaderFor(channelOf(tab, NF)).menu, labels(chrome.nav), 'the admin’s drawing of the shop agrees')
  }
  check(app)
  await settle()
  const saved = memory.get(`mp.demo-store.${NF}.menus.v1`)!
  app = await startApp(browser())
  check(app)

  app = await startApp()
  otherTabSaved(`mp.demo-store.${NF}.menus.v1`, saved)
  check(app)

  assert.equal(app.demoStores.apply(NF, 'torqline'), true)
  assert.deepEqual(chromeOf(app, NF), app.demoStores.snapshotOf(NF)!.chrome)
  assert.equal(app.demoStores.restore(NF), true)
  assert.deepEqual(chromeOf(app, NF), before)
})

test('a renamed link keeps its panel, one that leads elsewhere does not; a menu switched off leaves the shop', async () => {
  const app = await startApp()
  const id = 'daybloom-demo'
  const menu = (handle: string) => copyOf(app.nav.menusForChannel(id).find((m) => m.handle === handle)!)
  const main = menu('main-menu')
  main.items[0]!.title = 'All products'
  main.items.at(-1)!.target = '/page/faq'
  app.nav.saveMenu(main)
  assert.ok(chromeOf(app, id).nav[0]!.menu)
  assert.equal(chromeOf(app, id).nav.at(-1)!.menu, undefined)

  const goals = menu('shop-by-goal')
  goals.items[0]!.title = 'Better sleep'
  app.nav.saveMenu(goals)
  assert.equal(chromeOf(app, id).nav[0]!.menu!.columns[0]!.links[0]!.label, 'Better sleep')
  app.nav.deleteMenu(goals.id)
  assert.ok(!chromeOf(app, id).nav[0]!.menu!.columns.some((column) => column.heading === 'Shop by goal'))

  app.nav.setMenuStatus(main.id, 'Inactive')
  assert.deepEqual(chromeOf(app, id).nav, [])
  assert.deepEqual(labels(chromeOf(app, id).mobileNav), ['Your account', 'Cart'])
})

test('a store made blank shows the menus its merchant makes', async () => {
  const app = await startApp()
  const store = app.demoStores.create(ACCOUNT, { name: 'Blank Shop', type: 'web_store', storeBuilderEnabled: true, merchandiseConnected: false, theme: null })
  assert.deepEqual(chromeOf(app, store.id).nav, [])
  const item = (title: string, linkType: 'collection-list' | 'url', target = '') => ({ id: title, title, linkType, target })
  app.nav.saveMenu({ id: 'm1', channelId: store.id, name: 'Main menu', handle: '', status: 'Active', updatedAt: '', items: [item('Shop', 'collection-list')] })
  app.nav.saveMenu({ id: 'm2', channelId: store.id, name: 'Footer menu', handle: '', status: 'Active', updatedAt: '', items: [item('Help', 'url', '/page/help')] })
  const chrome = chromeOf(app, store.id)
  assert.deepEqual(chrome.nav, [{ label: 'Shop', href: '/collections/all' }])
  assert.deepEqual(chrome.footerColumns, [{ heading: { label: 'Footer menu', href: '/' }, items: [{ label: 'Help', href: '/page/help' }] }])
})

test('pages and menus this build cannot read are left out', async () => {
  const app = await startApp({ [`mp.demo-store.${NF}.menus.v1`]: '[{"id":1}]', [`mp.demo-store.${NF}.content.v1`]: '{"entries":[{}]}' })
  assert.deepEqual(chromeOf(app, NF), app.demoStores.snapshotOf(NF)!.chrome)
  assert.equal(app.content.entryByHandle(NF, 'page', 'about')!.title, 'About Northfold')
})

// ── Orders, campaigns and what the dialogs say ───────────────────────────────

const { useMaropayStore } = await import('@/stores/useMaropay')
const { useCommerceStore } = await import('@/stores/useCommerce')
const { useCheckoutSettingsStore } = await import('@/stores/useCheckoutSettings')
const { useStoreLaunchStore } = await import('@/stores/useStoreLaunch')
const { useTradeAccountsStore } = await import('@/stores/useTradeAccounts')
const { useAddressBookStore } = await import('@/stores/useAddressBook')
const { money } = await import('@/maropay/money')

/** Buys the store's first product by card; its order. */
function buyOne(app: App, channelId: string) {
  const commerce = useCommerceStore()
  const product = commerce.products.find((p) => p.channelIds?.includes(channelId))!
  const variant = product.detail!.variantsList[0]!
  const maropay = useMaropayStore()
  const started = maropay.startCheckout({
    channelId, methodId: 'card', flow: 'success', amount: money(5000, 'USD'),
    customer: { name: 'Ava Brown', email: 'ava.brown@example.com' },
    lineItems: [{ product: product.name, productId: product.id, sku: variant.sku, qty: 1, price: '50.00' }],
  })
  assert.ok(started.ok, JSON.stringify(started))
  const paid = maropay.confirmCheckout(started.value.id)
  assert.ok(paid.ok && paid.value.createdOrder, JSON.stringify(paid))
  return paid.value.createdOrder.id
}
const orderAt = (id: number) => {
  useMaropayStore() // puts the orders of saved checkouts back, as App.vue does on start
  const order = useCommerceStore().getOrderById(id)!
  const fulfillment = useCommerceStore().fulfillments.find((f) => f.orderId === id)!
  return { channel: order.salesChannel, from: order.fulfilledFromLocation, queue: fulfillment.location }
}

test('a store order keeps its sales channel and warehouse after a reload, another theme and Delete store', async () => {
  let app = await startApp()
  makeShop(app)
  const own = buyOne(app, SHOP)
  const demo = buyOne(app, NF)
  const placed = { own: orderAt(own), demo: orderAt(demo) }
  assert.equal(placed.own.channel, 'Maple Lane')
  assert.equal(placed.demo.channel, 'Northfold (demo)')
  await settle()

  app = await startApp(browser())
  assert.deepEqual({ own: orderAt(own), demo: orderAt(demo) }, placed)
  assert.equal(app.demoStores.apply(NF, 'torqline'), true)
  await settle()
  app = await startApp(browser())
  assert.deepEqual(orderAt(demo), placed.demo)
  app.demoStores.remove(SHOP)
  await settle()
  await startApp(browser())
  assert.deepEqual(orderAt(own), placed.own)
})

test('an order placed before that was kept still names its own store', async () => {
  const app = await startApp()
  makeShop(app)
  const id = buyOne(app, SHOP)
  await settle()
  const saved = browser()
  const key = `mp.maropay.v2:${ACCOUNT}`
  const journal = JSON.parse(saved[key]!) as { sessions: { order: { placed?: unknown } | null }[] }
  for (const session of journal.sessions) if (session.order) delete session.order.placed
  await startApp({ ...saved, [key]: JSON.stringify(journal) })
  assert.equal(orderAt(id).channel, 'Maple Lane')
})

test('a copy of a store has sold nothing with its campaigns; the theme’s own store has', async () => {
  const app = await startApp()
  const seeded = app.demoStores.snapshotOf(NF)!.campaigns
  assert.deepEqual(copyOf(app.campaigns.campaignsForChannel(NF)), copyOf(seeded))
  assert.ok(seeded.some((campaign) => campaign.orders))
  makeShop(app)
  assert.equal(app.campaigns.campaignsForChannel(SHOP).length, seeded.length)
  assert.ok(app.campaigns.campaignsForChannel(SHOP).every((campaign) => campaign.orders === 0 && campaign.revenue === 0))
  app.demoStores.apply(NF, 'vitaheal')
  assert.ok(app.campaigns.campaignsForChannel(NF).every((campaign) => campaign.orders === 0))
  app.demoStores.restore(NF)
  assert.deepEqual(copyOf(app.campaigns.campaignsForChannel(NF)), copyOf(seeded))
})

test('Restore names the checkout, launch steps, business accounts and saved addresses only where it resets them', async () => {
  const app = await startApp()
  const lines = (id: string) => app.demoStores.restorePreview(id)!.lines
  const CHECKOUT = 'The checkout goes back to the usual one: your checkout builder changes are removed.'
  const LAUNCH = 'The two launch steps you marked done are unmarked.'
  const TRADE = 'Business account settings, price lists and applications go back to how they started, decisions included.'
  const ADDRESSES = 'Changes to saved addresses at the checkout are undone.'
  makeShop(app)
  assert.ok(![CHECKOUT, LAUNCH, TRADE, ADDRESSES].some((line) => lines(SHOP).includes(line)), lines(SHOP).join('\n'))

  const checkout = useCheckoutSettingsStore()
  checkout.edit(SHOP, (d) => { d.layout = 'three-step' })
  checkout.publish(SHOP)
  useStoreLaunchStore().confirm(SHOP, 'shipping')
  useStoreLaunchStore().confirm(SHOP, 'taxes')
  const owner = { kind: 'shopper' as const, name: 'Ava Brown', email: 'ava.brown@example.com', home: { line1: '200 Market Street', city: 'San Francisco', region: 'CA', postalCode: '94105', country: 'United States' } }
  const book = useAddressBookStore().deliveryBook(SHOP, owner, ['US'])
  useAddressBookStore().markUsed(SHOP, owner, ['US'], book.at(-1)!.id)
  for (const line of [CHECKOUT, LAUNCH, ADDRESSES]) assert.ok(lines(SHOP).includes(line), line)
  await settle()
  // In a tab that has opened neither the builder nor the store's page.
  const later = await startApp(browser())
  for (const line of [CHECKOUT, LAUNCH, ADDRESSES]) assert.ok(later.demoStores.restorePreview(SHOP)!.lines.includes(line), line)
  later.demoStores.restore(SHOP)
  assert.ok(![CHECKOUT, LAUNCH, ADDRESSES].some((line) => later.demoStores.restorePreview(SHOP)!.lines.includes(line)))

  assert.ok(later.demoStores.restorePreview('torqline-demo')!.lines.includes(TRADE))
  assert.ok(!later.demoStores.restorePreview(NF)!.lines.includes(TRADE))
})

test('only the sample trade buyer has the sample address book: a business approved here starts with the address it applied with', async () => {
  await startApp()
  const home = { line1: '88 Depot Road', city: 'Dayton', region: 'OH', postalCode: '45402', country: 'United States' }
  const billing = { ...home, line1: '9 Ledger Lane' }
  const books = useAddressBookStore()
  for (const id of ['torqline-demo', 'vitaheal-demo', SHOP]) {
    const owner = { email: 'dana@cedarfleet.example.com', kind: 'trade' as const, name: 'Dana Cole', company: 'Cedar Fleet Services', home, billing }
    assert.deepEqual(books.deliveryBook(id, owner, ['United States']), [{ id: 'addr-1', name: 'Dana Cole', company: 'Cedar Fleet Services', isDefault: true, ...home }])
    assert.deepEqual(books.billingAddresses(id, owner, ['United States']), [{ id: 'bill-1', name: 'Dana Cole', company: 'Cedar Fleet Services', isDefault: true, ...billing }])
  }
  const sizeFor = (id: string, email: string) => books.deliveryBook(id, { email, kind: 'trade', name: 'Buyer', company: 'Shop', home }, ['United States']).length
  assert.deepEqual([
    sizeFor('torqline-demo', 'nina.kowalski@example.com'), sizeFor(SHOP, 'Nina.Kowalski@example.com'),
    sizeFor('vitaheal-demo', 'hannah.whitfield@example.com'), sizeFor('hallonvik-demo', 'clara.holm@example.com'),
  ], [240, 120, 120, 120])
})

test('a theme edited and left says it has unpublished changes, after a reload too, until it is published', async () => {
  const theme = (app: Awaited<ReturnType<typeof startApp>>) => app.themes.themeForChannel(NF)!
  const app = await startApp()
  assert.equal(app.themes.hasUnpublishedChanges(theme(app)), false)
  const before = app.themes.publishedThemeFor(NF)!.publishedAt
  app.themes.updateStyles(theme(app).id, { cornerRadius: 2 })
  await settle()
  const later = await startApp(browser())
  assert.equal(later.themes.hasUnpublishedChanges(theme(later)), true)
  assert.equal(later.themes.publishedThemeFor(NF)!.publishedAt, before)
  later.themes.publishTheme(theme(later).id)
  await settle()
  const last = await startApp(browser())
  assert.equal(last.themes.hasUnpublishedChanges(theme(last)), false)
  assert.notEqual(last.themes.publishedThemeFor(NF)!.publishedAt, before)
})

test('payment methods reordered outside the builder: shoppers get it at once, the draft too unless it holds an order of its own', async () => {
  const app = await startApp()
  makeShop(app)
  let checkout = useCheckoutSettingsStore()
  const orders = () => [checkout.published(SHOP).payment.order, checkout.draft(SHOP).payment.order].map((order) => order.join())
  checkout.edit(SHOP, (d) => { d.payment.order = ['cod', 'card']; d.look.pageColor = '#112233' })
  checkout.publish(SHOP)
  checkout.edit(SHOP, (d) => { d.look.pageColor = '#445566' })
  checkout.reorderPayment(SHOP, () => ['card', 'cod'])
  assert.deepEqual(orders(), ['card,cod', 'card,cod'])
  assert.equal(checkout.published(SHOP).look.pageColor, '#112233', 'the rest of the draft still waits for a Publish')

  checkout.edit(SHOP, (d) => { d.payment.order = ['zip', 'card', 'cod'] })
  checkout.reorderPayment(SHOP, () => ['cod', 'card'])
  assert.deepEqual(orders(), ['cod,card', 'zip,card,cod'])
  await settle()
  await startApp(browser())
  checkout = useCheckoutSettingsStore()
  checkout.attach(SHOP)
  assert.deepEqual(orders(), ['cod,card', 'zip,card,cod'], 'kept over a reload')
})

test('Apply says what becomes of a store’s business accounts, and does it', async () => {
  const app = await startApp()
  const TQ = 'torqline-demo'
  const trade = useTradeAccountsStore()
  const off = app.demoStores.applyPreview(TQ, 'northfold')
  assert.ok(off.includes('Business accounts are switched off, with their minimum order and bank transfer. Applications and approved buyers stay.'), off.join('\n'))
  assert.ok(off.includes('This store’s price list is removed, so approved buyers pay the usual prices.'), off.join('\n'))
  const buyers = trade.applicationsFor(TQ).length
  app.demoStores.apply(TQ, 'northfold')
  assert.equal(trade.settingsFor(TQ).enabled, false)
  assert.equal(trade.applicationsFor(TQ).length, buyers)
  const on = app.demoStores.applyPreview(NF, 'torqline')
  assert.ok(on.includes('Business accounts are switched on, with Torqline’s settings.') && on.includes('Torqline’s price list is added.'), on.join('\n'))
  assert.ok(!app.demoStores.applyPreview(NF, 'lumos').some((line) => /business|price list/i.test(line)))
})
