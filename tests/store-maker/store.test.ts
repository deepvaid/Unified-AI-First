// The store a brief becomes, as the app runs it: made when the catalog is done, following every
// change until it opens, still there after a reload, and gone without a trace when deleted.
import { beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'
import { setMaxListeners } from 'node:events'

register('../support/appImports.mjs', import.meta.url)

const memory = new Map<string, string>()
/** Characters the browser takes before it refuses more. */
let room = Infinity
const window = new EventTarget()
setMaxListeners(0, window)
Object.assign(globalThis, {
  localStorage: {
    getItem: (key: string) => memory.get(key) ?? null,
    setItem: (key: string, value: string) => {
      if (value.length > room) throw new Error('QuotaExceededError')
      memory.set(key, String(value))
    },
    removeItem: (key: string) => { memory.delete(key) },
    key: (index: number) => [...memory.keys()][index] ?? null,
    get length() { return memory.size },
  },
  window,
  fetch: async () => { throw new Error('offline') },
})

const { createPinia, setActivePinia } = await import('pinia')
const { useStoreMakerStore } = await import('@/stores/useStoreMaker')
const { useSalesChannelsStore } = await import('@/stores/useSalesChannels')
const { useCommerceStore } = await import('@/stores/useCommerce')
const { useStoreThemesStore } = await import('@/stores/useStoreThemes')
const { useStorefrontStore } = await import('@/stores/useStorefront')
const { useDemoStores } = await import('@/stores/useDemoStores')
const { MADE_INDEX_KEY, madeStoreOf } = await import('@/storeMaker/madeStores')
const { HOW_TO_LAUNCH, NO_ROOM, STORE_GONE, STORE_IS_OPEN } = await import('@/storeMaker/conversation')
const { DEMO_STORES } = await import('@/storefront/demoStores')

const ACCOUNT = '2000290'
/** The app as it starts in this browser: the stores made here come in after setup. */
async function open() {
  setActivePinia(createPinia())
  const maker = useStoreMakerStore()
  maker.setPace(0)
  useDemoStores()
  await new Promise((resolve) => setTimeout(resolve, 0))
  return maker
}
type Maker = Awaited<ReturnType<typeof open>>
const last = (maker: Maker, id: string) => maker.find(ACCOUNT, id)!.turns.at(-1)!.text
/** The pottery studio, its catalog finished. */
async function stocked(maker: Maker) {
  const id = maker.start(ACCOUNT, 'Oddfire is a pottery studio. We make mugs, bowls and vases for coffee drinkers. Bold and playful look.')
  while (maker.working[id]) await new Promise((resolve) => setTimeout(resolve, 1))
  for (const text of ['I love it', 'Mugs are $28, bowls $34 and vases $62', '40, 20 and 12', 'Keep the drawings', 'Add the set', 'That’s everything']) await maker.say(ACCOUNT, id, text)
  return id
}
const store = (maker: Maker, id: string) => maker.channelOf(maker.find(ACCOUNT, id)!)!
const sold = (channelId: string) => useCommerceStore().products.filter((product) => product.channelIds?.includes(channelId)).map((product) => `${product.name} ${product.price}`)

beforeEach(() => {
  memory.clear()
  room = Infinity
})

test('the store is made when the catalog is done: whole, and not open yet', async () => {
  const maker = await open()
  const id = await stocked(maker)
  const brief = maker.find(ACCOUNT, id)!
  const channel = store(maker, id)
  assert.equal(brief.asking, 'launch')
  assert.match(last(maker, id), /^Here is Oddfire, as shoppers will see it\..*It isn’t open yet: when you’re happy with it, press Launch\.$/)
  assert.deepEqual([channel.name, channel.webStore!.domain, channel.webStore!.unopened, channel.webStore!.published, channel.status], ['Oddfire', 'oddfire.maropost.store', true, false, 'needs_setup'])
  assert.deepEqual(sold(channel.id), ['Mug 28.00', 'Bowl 34.00', 'Vase 62.00', 'Mug and Bowl Set 55.00'])
  assert.equal(useStoreThemesStore().publishedThemeFor(channel.id)!.styles.brandColor, brief.brand!.palette.main)
  assert.equal(useStorefrontStore().chromeFor(channel).wordmark, 'Oddfire')
  assert.ok(!DEMO_STORES.some((each) => each.id === brief.store!.madeId), 'never a theme in the library')
})

test('until it opens, the store follows the brand, the prices and the name', async () => {
  const maker = await open()
  const id = await stocked(maker)
  const { id: channelId } = store(maker, id)
  await maker.say(ACCOUNT, id, 'the mug is $30 now')
  assert.equal(last(maker, id), 'The mug is $30 now. Your store shows the change.')
  assert.equal(sold(channelId)[0], 'Mug 30.00')
  const before = useStoreThemesStore().publishedThemeFor(channelId)!.styles.brandColor
  await maker.say(ACCOUNT, id, 'make the colors calmer')
  assert.notEqual(useStoreThemesStore().publishedThemeFor(channelId)!.styles.brandColor, before)
  await maker.say(ACCOUNT, id, 'make it navy and mustard')
  assert.match(last(maker, id), /Your store shows the change\.$/)
  await maker.say(ACCOUNT, id, 'call it Slowkiln')
  assert.deepEqual([store(maker, id).name, store(maker, id).id, store(maker, id).webStore!.domain, useStorefrontStore().chromeFor(store(maker, id)).wordmark], ['Slowkiln', channelId, 'slowkiln.maropost.store', 'Slowkiln'])
  const bowl = maker.find(ACCOUNT, id)!.catalog[1]!
  maker.saveProduct(ACCOUNT, id, { ...bowl, price: 36 })
  assert.equal(sold(channelId)[1], 'Bowl 36.00')
  const back = maker.removeProduct(ACCOUNT, id, bowl.id)!
  assert.deepEqual(sold(channelId), ['Mug 30.00', 'Vase 62.00'], 'and the set it was in')
  back()
  assert.equal(sold(channelId).length, 4)
  assert.equal(store(maker, id).webStore!.unopened, true, 'none of it opened the store')
})

test('launch opens it, and the conversation leaves an open store alone', async () => {
  const maker = await open()
  const id = await stocked(maker)
  await maker.say(ACCOUNT, id, 'let’s go live')
  assert.equal(last(maker, id), HOW_TO_LAUNCH)
  assert.equal(maker.launch(ACCOUNT, id), true)
  assert.equal(maker.launch(ACCOUNT, id), false, 'only once')
  const channel = store(maker, id)
  assert.deepEqual([channel.webStore!.unopened, channel.webStore!.published, channel.status, channel.health], [undefined, true, 'connected', 'healthy'])
  assert.deepEqual(maker.find(ACCOUNT, id)!.done, ['brand', 'catalog', 'store'])
  assert.match(last(maker, id), /^Oddfire is open, at oddfire\.maropost\.store\./)
  await maker.say(ACCOUNT, id, 'the mug is $5 now')
  assert.equal(last(maker, id), STORE_IS_OPEN)
  assert.equal(sold(channel.id)[0], 'Mug 28.00')
  assert.equal(maker.saveProduct(ACCOUNT, id, { ...maker.find(ACCOUNT, id)!.catalog[0]!, price: 5 }), false)
})

test('a reload: the store, its products, its look and whether it is open are all still there', async () => {
  const maker = await open()
  const id = await stocked(maker)
  await maker.say(ACCOUNT, id, 'the mug is $30 now')
  const { id: channelId } = store(maker, id)
  let again = await open()
  assert.equal(store(again, id).webStore!.unopened, true)
  assert.equal(sold(channelId)[0], 'Mug 30.00')
  again.launch(ACCOUNT, id)
  again = await open()
  assert.deepEqual([store(again, id).status, store(again, id).webStore!.unopened], ['connected', undefined])
  assert.equal(useStoreThemesStore().publishedThemeFor(channelId)!.name, 'Oddfire')
})

test('a store is deleted cleanly; its brief can make it again', async () => {
  const maker = await open()
  const id = await stocked(maker)
  const { id: channelId } = store(maker, id)
  const { madeId } = maker.find(ACCOUNT, id)!.store!
  assert.equal(useDemoStores().remove(channelId), true)
  assert.equal(madeStoreOf(madeId), undefined)
  assert.deepEqual([...memory.keys()].filter((key) => key.includes(madeId) || key.includes(`demo-store.${channelId}.`)), [])
  assert.deepEqual(sold(channelId), [])
  await maker.catchUp(ACCOUNT, id)
  assert.equal(last(maker, id), STORE_GONE)
  await maker.say(ACCOUNT, id, 'Yes, make it again')
  assert.ok(store(maker, id).webStore!.unopened)
})

test('deleting the brief takes a store that never opened with it, and leaves an open one', async () => {
  const maker = await open()
  const closed = await stocked(maker)
  const { id: closedStore } = store(maker, closed)
  maker.remove(ACCOUNT, closed)
  const channels = useSalesChannelsStore()
  assert.ok(!channels.channels.some((channel) => channel.id === closedStore))
  const opened = await stocked(maker)
  const { id: openStore } = store(maker, opened)
  maker.launch(ACCOUNT, opened)
  maker.remove(ACCOUNT, opened)
  assert.ok(channels.channels.some((channel) => channel.id === openStore))
  assert.equal(sold(openStore).length, 4)
})

test('two stores of one name, and none of one shop’s products in the other', async () => {
  const maker = await open()
  const [first, second] = [await stocked(maker), await stocked(maker)]
  assert.equal(store(maker, second).name, 'Oddfire 2')
  await maker.say(ACCOUNT, second, 'the mug is $99 now')
  assert.equal(sold(store(maker, first).id)[0], 'Mug 28.00')
  assert.equal(sold(store(maker, second).id)[0], 'Mug 99.00')
})

test('a browser with no room: it says so, and makes nothing half', async () => {
  const maker = await open()
  const before = useSalesChannelsStore().channels.length
  const id = maker.start(ACCOUNT, 'Oddfire is a pottery studio. We make mugs, bowls and vases for coffee drinkers. Bold and playful look.')
  while (maker.working[id]) await new Promise((resolve) => setTimeout(resolve, 1))
  for (const text of ['I love it', 'Mugs are $28, bowls $34 and vases $62', '40, 20 and 12', 'Keep the drawings', 'No set, thanks']) await maker.say(ACCOUNT, id, text)
  room = 10
  await maker.say(ACCOUNT, id, 'That’s everything')
  assert.equal(last(maker, id), NO_ROOM)
  assert.equal(useSalesChannelsStore().channels.length, before)
  assert.equal(memory.has(MADE_INDEX_KEY), false)
  room = Infinity
  await maker.say(ACCOUNT, id, 'try again')
  assert.ok(store(maker, id))
})
