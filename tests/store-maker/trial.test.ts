// A new trial merchant and Da Vinci, as the app runs it: their account has one empty store
// named after their company, and Da Vinci fills that one instead of adding a second.
import { beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'
import { setMaxListeners } from 'node:events'

register('../support/appImports.mjs', import.meta.url)

const memory = new Map<string, string>()
const localStorage = {
  getItem: (key: string) => memory.get(key) ?? null,
  setItem: (key: string, value: string) => { memory.set(key, String(value)) },
  removeItem: (key: string) => { memory.delete(key) },
  key: (index: number) => [...memory.keys()][index] ?? null,
  get length() { return memory.size },
}
/** Each app gets a window of its own, so two of them are two tabs. */
function newWindow() {
  const window = Object.assign(new EventTarget(), { localStorage })
  setMaxListeners(0, window)
  Object.assign(globalThis, { localStorage, window, fetch: async () => { throw new Error('offline') } })
  return window
}
newWindow()

const { createPinia, setActivePinia } = await import('pinia')
const { createApp } = await import('vue')
const { createMemoryHistory, createRouter } = await import('vue-router')
const { useAccountsStore } = await import('@/stores/useAccounts')
const { usePlgStore } = await import('@/stores/usePlg')
const { useCommerceStore } = await import('@/stores/useCommerce')
const { useDemoStores } = await import('@/stores/useDemoStores')
const { useMerchandisingStore } = await import('@/stores/useMerchandising')
const { useOnboardingStore } = await import('@/stores/useOnboarding')
const { useSalesChannelsStore } = await import('@/stores/useSalesChannels')
const { useStoreMakerStore } = await import('@/stores/useStoreMaker')
const { useTrialLabStore } = await import('@/stores/useTrialLab')
const { VARIANTS } = await import('@/stores/trialLabData')
const { useEnterWorkspace } = await import('@/views/TrialLab/useEnterWorkspace')
const { CREATED_STORES_KEY } = await import('@/storefront/createdStores')
const { canSearch } = await import('@/storefront/storeSearch')
const { NO_STORE_LEFT } = await import('@/storeMaker/conversation')
const { SAMPLE_IDEA } = await import('@/storeMaker/sample')

const settled = () => new Promise((resolve) => setTimeout(resolve, 0))
async function open() {
  const window = newWindow()
  const pinia = createPinia()
  setActivePinia(pinia)
  const maker = useStoreMakerStore()
  maker.setPace(0)
  const app = { window, pinia, maker, accounts: useAccountsStore(), plg: usePlgStore(), channels: useSalesChannelsStore(), commerce: useCommerceStore(), demo: useDemoStores(), merch: useMerchandisingStore(), onboarding: useOnboardingStore() }
  await settled()
  return app
}
type App = Awaited<ReturnType<typeof open>>
/** Signed up, as `useEnterWorkspace` leaves it. */
async function signUp(company = 'Birch Supply') {
  const app = await open()
  const id = app.plg.createTrialAccount({ firstName: '', lastName: '', email: 'sam@example.com', companyName: company, ownerName: null })
  app.accounts.switchTo(id)
  app.onboarding.reset()
  return { ...app, id, given: app.demo.createTrialStore(id, company).id }
}
async function tell(app: App, accountId: string, idea: string) {
  const id = app.maker.start(accountId, idea)
  while (app.maker.working[id]) await new Promise((resolve) => setTimeout(resolve, 1))
  return id
}
const NAMED = 'Oddfire is a pottery studio. We make mugs, bowls and vases for coffee drinkers. Bold and playful look.'
async function stock(app: App, accountId: string, id: string) {
  for (const text of ['I love it', 'Mugs are $28, bowls $34 and vases $62', '40, 20 and 12', 'Keep the drawings', 'Add the set', 'That’s everything']) await app.maker.say(accountId, id, text)
}
const stores = (app: App, id: string) => app.channels.webStoreChannels(id)
const sold = (app: App, channelId: string) => app.commerce.products.filter((product) => product.channelIds?.includes(channelId))

beforeEach(() => memory.clear())

test('sign-up opens on Get started: a store Da Vinci makes is a page of its own', async () => {
  const { pinia } = await open()
  const lab = useTrialLabStore()
  const variant = VARIANTS.find((each) => each.signupForm === 'live')!.key
  lab.completeSignup(variant, 'sam@example.com')
  lab.submitCode(variant, lab.run(variant)!.challenge!.code)
  const router = createRouter({ history: createMemoryHistory(), routes: ['GetStarted', 'DaVinciStore'].map((name) => ({ name, path: `/:accountId/${name}`, component: {} })) })
  const { enterWorkspace } = createApp({}).use(pinia).use(router).runWithContext(() => useEnterWorkspace())
  assert.ok(await enterWorkspace(variant, { landing: 'get-started' }))
  assert.equal(router.currentRoute.value.name, 'GetStarted')
})

test('Da Vinci fills the store the trial came with: one store, its name and address the shop’s, not open yet', async () => {
  const app = await signUp()
  const id = await tell(app, app.id, NAMED)
  await stock(app, app.id, id)
  assert.deepEqual(stores(app, app.id).map((channel) => channel.id), [app.given], 'no second store')
  const channel = stores(app, app.id)[0]!
  assert.deepEqual([channel.name, channel.webStore!.domain, channel.webStore!.unopened], ['Oddfire', 'oddfire.maropost.store', true])
  assert.equal(sold(app, app.given).length, 4)
  assert.equal(channel.webStore!.merchandiseConnected, true, 'still connected, so search is on with its first products')
  assert.equal(canSearch(channel, app.commerce.products), true)
  assert.deepEqual([app.onboarding.completed['first-product'], app.onboarding.completed.theme], [true, true], 'Get started has two steps less')
  assert.equal(app.maker.launch(app.id, id), true)
  assert.deepEqual([stores(app, app.id)[0]!.webStore!.unopened, stores(app, app.id)[0]!.status], [undefined, 'connected'])

  // Still so after a refresh.
  const later = await open()
  later.accounts.switchTo(app.id)
  assert.deepEqual(stores(later, app.id).map((each) => [each.id, each.name, each.status]), [[app.given, 'Oddfire', 'connected']])
  assert.equal(sold(later, app.given).length, 4)
})

test('a change before Launch keeps the store, its search and its address in step', async () => {
  const app = await signUp()
  const id = await tell(app, app.id, NAMED)
  await stock(app, app.id, id)
  await app.maker.say(app.id, id, 'the mug is $30 now')
  await app.maker.say(app.id, id, 'call the shop Slowkiln')
  const channel = stores(app, app.id)[0]!
  assert.deepEqual([stores(app, app.id).length, channel.id, channel.name, channel.webStore!.domain, channel.webStore!.merchandiseConnected], [1, app.given, 'Slowkiln', 'slowkiln.maropost.store', true])
  assert.equal(sold(app, app.given).find((product) => /mug/i.test(product.name) && !/set/i.test(product.name))!.price.replace(/[^\d.]/g, ''), '30.00')
})

test('the company from sign-up is the first name offered, and may be the shop’s name as it is', async () => {
  const app = await signUp()
  const id = await tell(app, app.id, 'soy candles in three scents')
  const brief = () => app.maker.find(app.id, id)!
  assert.equal(brief().asking, 'name')
  assert.equal(brief().ideas.names[0], 'Birch Supply')
  assert.equal(brief().ideas.names.length, 3)
  // "Pick one for me" is for a new one: the company's name has a button of its own.
  const other = await tell(app, app.id, 'soy candles in three scents')
  await app.maker.say(app.id, other, 'Pick one for me')
  assert.equal(app.maker.find(app.id, other)!.name, brief().ideas.names[1])
  assert.match(app.maker.find(app.id, other)!.turns.at(-1)!.text, /Check that the name is free/)
  app.maker.remove(app.id, other)
  const third = await tell(app, app.id, 'soy candles in three scents')
  await app.maker.say(app.id, third, 'same as my company')
  assert.equal(app.maker.find(app.id, third)!.name, 'Birch Supply', 'the name, not the words')
  app.maker.remove(app.id, third)
  await app.maker.say(app.id, id, 'Birch Supply')
  assert.doesNotMatch(brief().turns.at(-1)!.text, /Check that the name is free/, 'it is theirs already')
  for (let n = 0; n < 4 && !brief().brand; n++) await app.maker.say(app.id, id, 'Decide for me')
  for (const text of ['I love it', 'All of them are $24', '30 of each', 'Keep the drawings', 'No set', 'That’s everything']) await app.maker.say(app.id, id, text)
  assert.deepEqual(stores(app, app.id).map((channel) => [channel.name, channel.webStore!.domain]), [['Birch Supply', 'birch-supply.maropost.store']], 'not "Birch Supply 2"')
})

test('without a company nothing is put in its place, and the rehearsed shop keeps its own name', async () => {
  const unnamed = await signUp('')
  const first = await tell(unnamed, unnamed.id, 'soy candles in three scents')
  assert.equal(unnamed.maker.find(unnamed.id, first)!.ideas.names.some((name) => /trial|my store/i.test(name)), false)
  await unnamed.maker.say(unnamed.id, first, 'same as my company')
  assert.deepEqual([unnamed.maker.find(unnamed.id, first)!.name, unnamed.maker.find(unnamed.id, first)!.asking], [null, 'name'], 'asked again: there is no company name')
  memory.clear()
  const app = await signUp()
  const sample = await tell(app, app.id, SAMPLE_IDEA)
  assert.equal(app.maker.find(app.id, sample)!.ideas.names.includes('Birch Supply'), false)
  // An account that came with the prototype never signed up: its name is not a shop's.
  const demo = await tell(app, '2000290', 'soy candles in three scents')
  assert.equal(app.maker.find('2000290', demo)!.ideas.names.includes(app.accounts.accounts.find((account) => account.id === '2000290')!.name), false)
})

test('one store is what the trial has: a second is not made, and nothing said so far is lost', async () => {
  const app = await signUp()
  const first = await tell(app, app.id, NAMED)
  const second = await tell(app, app.id, NAMED.replace('Oddfire', 'Kilnhouse'))
  assert.equal(app.maker.canMake(app.id), true, 'both may be talked about while the store is empty')
  await stock(app, app.id, first)
  assert.equal(app.maker.canMake(app.id), false)
  await stock(app, app.id, second)
  const brief = app.maker.find(app.id, second)!
  assert.equal(brief.turns.at(-1)!.text, NO_STORE_LEFT)
  assert.deepEqual([brief.store, brief.brand!.name, brief.catalog.length > 2, brief.done.includes('catalog')], [null, 'Kilnhouse', true, false])
  assert.deepEqual(stores(app, app.id).map((channel) => channel.name), ['Oddfire'])
  // The demo company has no such limit.
  assert.equal(app.maker.canMake('2000290'), true)
})

test('a store the merchant filled by hand is never replaced', async () => {
  const app = await signUp()
  assert.equal(app.demo.useSampleProducts(app.given), true)
  assert.equal(app.maker.canMake(app.id), false)
  const id = await tell(app, app.id, NAMED)
  await stock(app, app.id, id)
  assert.equal(app.maker.find(app.id, id)!.store, null)
  assert.equal(stores(app, app.id)[0]!.name, 'Birch Supply')
  assert.equal(sold(app, app.given).length, 20)
})

test('deleting the brief before Launch gives the empty store back, and Da Vinci can start again', async () => {
  const app = await signUp()
  const id = await tell(app, app.id, NAMED)
  await stock(app, app.id, id)
  app.maker.remove(app.id, id)
  const channel = stores(app, app.id)[0]!
  assert.deepEqual([stores(app, app.id).length, channel.id, channel.name, channel.webStore!.domain, channel.webStore!.unopened, channel.webStore!.merchandiseConnected], [1, app.given, 'Birch Supply', 'birch-supply.maropost.store', undefined, true])
  assert.equal(sold(app, app.given).length, 0)
  assert.equal(app.onboarding.completed['first-product'], false)
  assert.deepEqual([...memory.keys()].filter((key) => key.startsWith('mp.store-maker.made.v1:')), [], 'nothing of it is kept')
  const again = await tell(app, app.id, NAMED)
  await stock(app, app.id, again)
  assert.deepEqual(stores(app, app.id).map((each) => [each.id, each.name]), [[app.given, 'Oddfire']])
})

test('another tab follows the store as it is filled', async () => {
  const app = await signUp()
  const other = await open()
  other.accounts.switchTo(app.id)
  assert.equal(sold(other, app.given).length, 0)
  setActivePinia(app.pinia)
  Object.assign(globalThis, { window: app.window })
  const id = await tell(app, app.id, NAMED)
  await stock(app, app.id, id)
  setActivePinia(other.pinia)
  Object.assign(globalThis, { window: other.window })
  other.window.dispatchEvent(Object.assign(new Event('storage'), { key: CREATED_STORES_KEY, newValue: memory.get(CREATED_STORES_KEY) }))
  await settled()
  assert.deepEqual(stores(other, app.id).map((channel) => [channel.name, channel.webStore!.unopened]), [['Oddfire', true]])
  assert.equal(sold(other, app.given).length, 4)
})

test('ending the trial takes its briefs and its store out of the browser', async () => {
  const app = await signUp()
  const lab = useTrialLabStore()
  lab.ensureRun('f')
  lab.linkAccount('f', app.id)
  const id = await tell(app, app.id, NAMED)
  await stock(app, app.id, id)
  assert.equal(memory.has(`mp.store-maker.v1:${app.id}`), true)
  lab.endSession({ removeAccount: true })
  await settled()
  assert.deepEqual([...memory.keys()].filter((key) => key.includes(app.id) || key.startsWith('mp.store-maker.made.v1:') || key.includes(app.given)), [])
})
