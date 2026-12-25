// The Merchandising tour as the app runs it: a sample trial of its own, what the store has at each step,
// going back, and nothing of it left when it ends.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'

register('../support/appImports.mjs', import.meta.url)

const memory = new Map<string, string>()
const storage = (data: Map<string, string>) => ({
  getItem: (key: string) => data.get(key) ?? null,
  setItem: (key: string, value: string) => { data.set(key, String(value)) },
  removeItem: (key: string) => { data.delete(key) },
  key: (index: number) => [...data.keys()][index] ?? null,
  get length() { return data.size },
  clear: () => data.clear(),
})
const localStorage = storage(memory)
Object.assign(globalThis, { localStorage, sessionStorage: storage(new Map()), window: Object.assign(new EventTarget(), { localStorage }) })

const { createPinia, setActivePinia } = await import('pinia')
const { nextTick } = await import('vue')
const { MERCHANDISING_TOUR } = await import('@/tour/tour')
const { useAccountsStore } = await import('@/stores/useAccounts')
const { useDemoTourNav, useDemoTourStore } = await import('@/stores/useDemoTour')
const { useMerchandisingStore } = await import('@/stores/useMerchandising')
const { usePlgStore } = await import('@/stores/usePlg')
const { useProfitStore } = await import('@/stores/useProfit')
const { useSalesChannelsStore } = await import('@/stores/useSalesChannels')
const { storefrontProducts } = await import('@/views/Storefront/storefrontCatalog')
const { useCommerceStore } = await import('@/stores/useCommerce')
const { searchStore } = await import('@/storefront/search')
const { useDemoStores } = await import('@/stores/useDemoStores')
const { createMemoryHistory, createRouter } = await import('vue-router')

type Route = { name: string; params: Record<string, string>; query?: Record<string, string> }

test('the tour signs a sample company up, takes it from trial to paid, and leaves nothing behind', async () => {
  setActivePinia(createPinia())
  const accounts = useAccountsStore()
  const plg = usePlgStore()
  const merch = useMerchandisingStore()
  const channels = useSalesChannelsStore()
  const tour = useDemoTourStore()
  await nextTick()
  const known = accounts.accounts.length
  const stores = channels.channels.length

  tour.offer('merchandising')
  assert.equal(accounts.accounts.length, known, 'an offer makes nothing')
  let to = tour.start() as Route
  const id = accounts.activeId
  const store = channels.webStoreChannels(id)[0]!.id
  assert.notEqual(id, '2000290')
  assert.deepEqual([to.name, to.params.accountId], ['GetStarted', id])
  const products = () => storefrontProducts(useCommerceStore().products, store)
  assert.equal(products().length, 0, 'the store starts empty')

  const seen: Record<string, Route> = {}
  for (const step of MERCHANDISING_TOUR.steps.slice(1)) {
    to = tour.next() as Route
    assert.equal(tour.step?.id, step.id)
    assert.equal(to.params.accountId, id, step.id)
    seen[step.id] = to
    if (/^(Storefront|MerchandisingChannel)/.test(to.name)) assert.equal(to.params.channelId, store, step.id)
    for (const value of Object.values(to.query ?? {})) assert.doesNotMatch(value, /:store|:account/, step.id)
    if (step.id === 'search') assert.equal(products().length, 20)
    if (step.id === 'shopper') {
      const found = searchStore('jacket', products(), merch.searchRulesFor(store)).products.map((product) => product.name)
      assert.equal(found[0], 'Quilted Liner Jacket', 'the pinned one, which would not come first by itself')
      assert.ok(found.length > 1)
    }
    if (step.id === 'limit') assert.equal(merch.roomFor('synonyms', store), false)
    if (step.id === 'sessions') assert.equal(merch.pausedFor(store), true)
    if (step.id === 'ended') assert.equal(plg.isExpired, true)
    if (step.id === 'packages') assert.deepEqual([to.query!.store, to.query!.merchandising], [store, `${store}:essential`])
    if (step.id === 'open') assert.deepEqual([merch.planFor(store), plg.needsTwoStep], ['essential', false])
  }
  assert.equal(seen.checkout!.query!.return, `/accounts/${id}/sales_channels/${store}/merchandising?tab=search`)

  // Back from the paid steps: the trial is over again, not paid.
  tour.back()
  tour.back()
  assert.equal(tour.step?.id, 'checkout')
  assert.deepEqual([plg.active.mode, plg.isExpired], ['trial', true])

  // What the last step changed is kept in the browser a moment later.
  await nextTick()
  tour.end()
  assert.equal(accounts.activeId, '2000290', 'back in the visitor’s own account')
  assert.deepEqual([accounts.accounts.length, channels.channels.length], [known, stores])
  await nextTick()
  assert.deepEqual([...memory.keys()].filter((key) => key.includes(store)), [])
})

test('a tour left half-way is cleared up by the next one', async () => {
  const tour = useDemoTourStore()
  const accounts = useAccountsStore()
  const known = accounts.accounts.length
  tour.offer('merchandising')
  tour.start()
  const first = accounts.activeId
  tour.offer('merchandising')
  tour.start()
  assert.notEqual(accounts.activeId, first)
  assert.equal(accounts.accounts.length, known + 1)
  assert.equal(tour.homeAccount(), '2000290')
  tour.end()
  assert.equal(accounts.accounts.length, known)
})

/** What the router answers when a page with unsaved changes keeps the visitor. */
async function refusal() {
  const router = createRouter({ history: createMemoryHistory(), routes: ['/', '/b'].map((path) => ({ path, component: {} })) })
  await router.push('/')
  router.beforeEach(() => false)
  return router.push('/b')
}
/** The tour's buttons with a router that only writes down where they lead. */
function buttons(answer?: Awaited<ReturnType<typeof refusal>>) {
  const went: Route[] = []
  return { went, nav: useDemoTourNav({ push: async (to: Route) => { went.push(to); return answer }, currentRoute: { value: { path: '' } } } as never) }
}

test('a visitor who paid for something else still sees the locked page open, and one who paid early skips the checkout', () => {
  const tour = useDemoTourStore()
  const plg = usePlgStore()
  const merch = useMerchandisingStore()
  const pay = (packages: Record<string, 'build'>) => plg.activatePaidPlan({ selections: { commerce: 'build' }, packages, cycle: 'annual', payment: { description: 'By hand', amount: 1, card: { last4: '4242', expiry: '12/28' } } })
  tour.offer('merchandising')
  tour.start()
  const store = useSalesChannelsStore().webStoreChannels(useAccountsStore().activeId)[0]!.id
  while (tour.step?.id !== 'packages') tour.next()
  pay({ [store]: 'build' })
  tour.next()
  assert.equal(tour.step?.id, 'open', 'the order is behind them')
  assert.equal(merch.planFor(store), 'build', 'and stays theirs')
  tour.back()
  assert.equal(tour.step?.id, 'checkout')
  pay({})
  tour.next()
  assert.equal(merch.planFor(store), 'essential')
  tour.end()
})

test('a theme picked on the first step does not leave the search steps without a jacket', () => {
  const tour = useDemoTourStore()
  tour.offer('merchandising')
  tour.start()
  const store = useSalesChannelsStore().webStoreChannels(useAccountsStore().activeId)[0]!.id
  useDemoStores().apply(store, 'vitaheal')
  tour.next()
  assert.ok(storefrontProducts(useCommerceStore().products, store).some((product) => /jacket/i.test(product.name)))
  tour.end()
})

test('the sample trial taken away by another tab is made again, and another tour’s end leaves a running one alone', () => {
  const tour = useDemoTourStore()
  const accounts = useAccountsStore()
  tour.offer('merchandising')
  tour.start()
  const first = accounts.activeId
  delete usePlgStore().states[first]
  tour.next()
  assert.notEqual(accounts.activeId, first)
  assert.equal(tour.step?.id, 'search')
  const id = accounts.activeId
  accounts.switchTo('2000290')
  tour.offer('profit')
  tour.end()
  assert.ok(accounts.accounts.some((account) => account.id === id), 'still there for the tab that runs it')
  tour.closeSample()
  assert.ok(!accounts.accounts.some((account) => account.id === id))
})

test('its buttons leave the sample trial before it goes, and never a trial of the visitor’s own', async () => {
  const tour = useDemoTourStore()
  const accounts = useAccountsStore()
  tour.offer('merchandising')
  tour.start()
  const sampleId = accounts.activeId

  // Unsaved changes on the page: nothing ends.
  await buttons(await refusal()).nav.end()
  assert.equal(tour.step?.id, 'started')
  assert.equal(accounts.activeId, sampleId)

  // Another tour, started inside it.
  tour.offer('profit')
  const other = buttons()
  await other.nav.start()
  assert.deepEqual(other.went.map((to) => to.params.accountId), ['2000290', '2000290'])
  assert.ok(!accounts.accounts.some((account) => account.id === sampleId))
  tour.end()

  // Signed up from the closing card: the card's buttons stay in that account.
  tour.offer('merchandising')
  tour.start()
  while (tour.progress?.status !== 'finished') tour.next()
  const mine = usePlgStore().createTrialAccount({ firstName: '', lastName: '', email: 'me@example.com', companyName: 'Mine', ownerName: null })
  accounts.switchTo(mine)
  const { went, nav } = buttons()
  await nav.explore('dashboard')
  assert.equal(went[0]!.params.accountId, mine)
  assert.equal(accounts.activeId, mine)
  assert.equal(tour.progress, null)
})

test('the profit tour fills in no sample costs for an account someone signed up for', () => {
  const tour = useDemoTourStore()
  const accounts = useAccountsStore()
  const profit = useProfitStore()
  const costsAfterTour = (accountId: string) => {
    accounts.switchTo(accountId)
    profit.clearCosts()
    tour.offer('profit')
    tour.start()
    while (tour.step?.id !== 'net-income') tour.next()
    const { note } = tour
    tour.end()
    return { ...profit.inputs, note }
  }
  const mine = usePlgStore().createTrialAccount({ firstName: '', lastName: '', email: 'me@example.com', companyName: 'Mine', ownerName: null })
  const own = costsAfterTour(mine)
  assert.deepEqual([own.operating, own.taxRatePct, own.note], [null, null, ''])
  const demo = costsAfterTour('2000290')
  assert.ok(demo.operating && demo.note)
})
