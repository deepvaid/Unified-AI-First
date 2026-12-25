// Changing a store by chat, as the app runs it: a draft beside the conversation that shoppers do
// not see, Undo, Publish, and the merchant's own changes in the rest of Maropost left alone.
import { beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'
import { setMaxListeners } from 'node:events'

register('../support/appImports.mjs', import.meta.url)
const memory = new Map<string, string>()
const window = new EventTarget()
setMaxListeners(0, window)
let ai: unknown = null
Object.assign(globalThis, {
  localStorage: {
    getItem: (key: string) => memory.get(key) ?? null, setItem: (key: string, value: string) => void memory.set(key, String(value)), removeItem: (key: string) => void memory.delete(key),
    key: (index: number) => [...memory.keys()][index] ?? null, get length() { return memory.size },
  },
  window,
  fetch: async () => { if (!ai) throw new Error('offline'); return new Response(JSON.stringify(ai)) },
})
const { nextTick } = await import('vue')
const { createPinia, setActivePinia } = await import('pinia')
const { useStoreMakerStore } = await import('@/stores/useStoreMaker')
const { useSalesChannelsStore } = await import('@/stores/useSalesChannels')
const { useCommerceStore } = await import('@/stores/useCommerce')
const { useStoreThemesStore } = await import('@/stores/useStoreThemes')
const { useStorefrontStore } = await import('@/stores/useStorefront')
const { useStoreContentStore } = await import('@/stores/useStoreContent')
const { useStoreChangesStore } = await import('@/stores/useStoreChanges')
const { useDemoStores } = await import('@/stores/useDemoStores')
const { hasDraft } = await import('@/storeMaker/brief')
const { DRAFT_FIRST, DRAFT_MORE, NOTHING_TO_PUBLISH, NOTHING_TO_UNDO, NO_REVIEWS, ONLY_PRODUCT, RESTORED, SAME_CURRENCY } = await import('@/storeMaker/conversation')

const ACCOUNT = '2000290'
const tick = () => new Promise((resolve) => setTimeout(resolve, 0))
async function start() {
  const pinia = createPinia()
  setActivePinia(pinia)
  const maker = useStoreMakerStore()
  maker.setPace(0)
  useDemoStores()
  await tick()
  return { maker, pinia }
}
type Maker = Awaited<ReturnType<typeof start>>['maker']
async function made(maker: Maker, launch = true) {
  const id = maker.start(ACCOUNT, 'Oddfire is a pottery studio. We make mugs, bowls and vases for coffee drinkers. Bold and playful look.')
  while (maker.working[id]) await new Promise((resolve) => setTimeout(resolve, 1))
  for (const text of ['I love it', 'Mugs are $28, bowls $34 and vases $62', '40, 20 and 12', 'Keep the drawings', 'Add the set', 'That’s everything']) await maker.say(ACCOUNT, id, text)
  if (launch) maker.launch(ACCOUNT, id)
  const channelId = maker.channelOf(maker.find(ACCOUNT, id)!)!.id
  const now = () => maker.find(ACCOUNT, id)!
  const themes = useStoreThemesStore()
  return {
    id, channelId, now,
    say: async (text: string) => { await maker.say(ACCOUNT, id, text); return now().turns.at(-1)!.text },
    sold: () => useCommerceStore().products.filter((product) => product.channelIds?.includes(channelId)).map((product) => `${product.name} ${product.price}`),
    row: (name: string) => useCommerceStore().products.find((product) => product.channelIds?.includes(channelId) && product.name === name)!,
    shoppers: () => themes.publishedThemeFor(channelId)!, draft: () => themes.themeForChannel(channelId)!,
    headline: (theme: { templates: { home: { kind: string; settings: Record<string, unknown> }[] } }) => theme.templates.home.find((section) => section.kind === 'image-banner')!.settings.headline,
    parts: (theme: { templates: { home: { kind: string }[] } }) => theme.templates.home.map((section) => section.kind).filter((kind) => !['announcement-bar', 'header', 'footer'].includes(kind)),
  }
}
beforeEach(() => { memory.clear(); ai = null })

test('a change to an open store is a draft: shoppers have the old one until Publish', async () => {
  const { maker } = await start()
  const { say, sold, shoppers, draft, now, headline, id } = await made(maker)
  const before = shoppers().styles.brandColor
  assert.match(await say('make it navy and mustard'), new RegExp(`${DRAFT_FIRST.replace(/\./g, '\\.')}$`))
  assert.equal(shoppers().styles.brandColor, before)
  assert.equal(draft().styles.brandColor, now().brand!.palette.main)
  assert.ok((await say('the vase is $65 now')).endsWith(DRAFT_MORE))
  assert.equal(now().turns.at(-1)!.at, 'products', 'the products come into view')
  assert.equal(sold()[2], 'Vase 62.00')
  await say('Change the headline to Color for breakfast')
  assert.notEqual(headline(shoppers()), 'Color for breakfast')
  assert.ok(hasDraft(now()))
  assert.equal(await say('ok, publish it'), 'Published, all 3 changes. Shoppers see them now.')
  assert.deepEqual([shoppers().styles.brandColor, headline(shoppers()), sold()[2]], [now().brand!.palette.main, 'Color for breakfast', 'Vase 65.00'])
  assert.ok(!hasDraft(now()) && !now().changes.length)
  assert.equal(await say('publish'), NOTHING_TO_PUBLISH)
  assert.equal(await say('undo'), NOTHING_TO_UNDO)
  maker.publish(ACCOUNT, id)
  assert.equal(now().turns.at(-1)!.text, NOTHING_TO_UNDO, 'the button does nothing either')
})

test('undo takes changes back one by one, or all at once, and leaves no draft', async () => {
  const { maker } = await start()
  const { say, shoppers, draft, now, sold, id, parts } = await made(maker)
  const was = JSON.stringify([shoppers().styles, shoppers().templates])
  await say('make it navy and mustard')
  await say('remove the moving strip')
  await say('the mug is $30 now')
  assert.equal(await say('undo'), 'Undone: “the mug is $30 now”.')
  assert.equal(now().catalog[0]!.price, 28)
  maker.undo(ACCOUNT, id)
  assert.equal(now().turns.at(-1)!.text, 'Undone: “remove the moving strip”.')
  assert.ok(parts(draft()).includes('marquee') && hasDraft(now()))
  await say('add a newsletter')
  assert.equal(await say('undo everything'), 'Both changes are undone.')
  assert.equal(JSON.stringify([draft().styles, draft().templates]), was)
  assert.equal(useStoreThemesStore().hasUnpublishedChanges(draft()), false)
  assert.ok(!hasDraft(now()))
  assert.equal(sold()[0], 'Mug 28.00')
})

test('Da Vinci asks for the words when only the place is said, and takes them', async () => {
  const { maker } = await start()
  const { say, draft, headline, parts, now } = await made(maker)
  assert.match(await say('Change the headline'), /^What should the headline say\? It says “.+” now\.$/)
  await say('Color for breakfast')
  assert.equal(headline(draft()), 'Color for breakfast')
  assert.match(await say('Add a part to the page'), /^What should it be about\?/)
  await say('our studio in Austin')
  assert.ok(parts(draft()).filter((kind) => kind === 'image-with-text').length === 2 && now().layout.added[0]!.title === 'Our studio in Austin')
  await say('Change the headline')
  assert.equal(await say('never mind'), 'Then it stays as it is.')
  assert.equal(headline(draft()), 'Color for breakfast')
  await say('Change the headline')
  await say('the mug is $30 now')
  assert.deepEqual([headline(draft()), now().catalog[0]!.price], ['Color for breakfast', 30], 'going on to something else is that')
})

test('a new name, a product more and one less: all of it reaches shoppers together, and is there after a reload', async () => {
  const { maker } = await start()
  const { say, sold, channelId, id } = await made(maker)
  await say('call the shop Slowkiln')
  await say('add a plate for $25')
  await say('remove the bowl')
  assert.equal(sold().length, 4, 'not yet')
  await say('publish')
  await nextTick()
  const check = () => {
    const channel = useSalesChannelsStore().channels.find((each) => each.id === channelId)!
    const chrome = useStorefrontStore().chromeFor(channel)
    assert.deepEqual([channel.name, channel.webStore!.domain, chrome.wordmark, chrome.nav.map((link) => link.label)], ['Slowkiln', 'oddfire.maropost.store', 'Slowkiln', ['Shop all', 'About']], 'the set went with the bowl, and its link')
    assert.deepEqual(useCommerceStore().products.filter((product) => product.channelIds?.includes(channelId)).map((product) => `${product.name} ${product.price}`), ['Mug 28.00', 'Vase 62.00', 'Plate 25.00'])
    assert.match(useStoreContentStore().entryByHandle(channelId, 'page', 'about')!.body, /Slowkiln sells.*Plate/)
  }
  check()
  const again = await start()
  check()
  await again.maker.catchUp(ACCOUNT, id)
  await again.maker.say(ACCOUNT, id, 'the plate is $26')
  again.maker.publish(ACCOUNT, id)
  assert.ok(useCommerceStore().products.some((product) => product.name === 'Plate' && product.price === '26.00'), 'and it can go on')
})

test('what the merchant changes elsewhere stays, and the conversation knows it', async () => {
  const { maker } = await start()
  const { say, row, now, draft, shoppers } = await made(maker)
  const commerce = useCommerceStore()
  const bowl = row('Bowl')
  bowl.price = '40.00'
  bowl.detail!.variantsList[0]!.price = '40.00'
  const themes = useStoreThemesStore()
  const products = draft().templates.home.find((section) => section.kind === 'featured-products')!
  themes.updateSection(draft().id, 'home', products.id, { settings: { title: 'Fresh from the kiln' } })
  await say('make it navy and mustard')
  assert.equal(now().catalog[1]!.price, 40)
  // Three mugs are sold while the draft waits; taking the change back brings none of them back.
  row('Mug').detail!.variantsList[0]!.stock = { 'Oxford Warehouse': 37 }
  await say('undo')
  await say('the vase is $65 now')
  await say('publish')
  assert.deepEqual([row('Bowl').price, row('Mug').detail!.variantsList[0]!.stock['Oxford Warehouse'], row('Vase').price, now().catalog[0]!.stock], ['40.00', 37, '65.00', 37])
  assert.equal(shoppers().templates.home.find((section) => section.kind === 'featured-products')!.settings.title, 'Fresh from the kiln')
  commerce.deleteProduct(row('Vase').id)
  await say('make the colors calmer')
  assert.ok(!now().catalog.some((item) => item.name === 'Vase'))
})

test('a product changed by hand in the brief is a draft like any other', async () => {
  const { maker } = await start()
  const { now, sold, id } = await made(maker)
  assert.equal(maker.saveProduct(ACCOUNT, id, { ...now().catalog[1]!, price: 36 }), true)
  assert.deepEqual([sold()[1], now().changes.length], ['Bowl 34.00', 1])
  maker.undo(ACCOUNT, id)
  assert.equal(now().turns.at(-1)!.text, 'Undone: your change to the bowl.')
  maker.removeProduct(ACCOUNT, id, now().catalog[1]!.id)!
  maker.publish(ACCOUNT, id)
  assert.deepEqual(sold(), ['Mug 28.00', 'Vase 62.00'])
})

test('what it will not do, it says', async () => {
  const { maker } = await start()
  const { say, now, channelId } = await made(maker)
  assert.equal(await say('add some customer reviews'), NO_REVIEWS)
  ai = { about: 'other', edits: [], missing: 'customer reviews' }
  assert.equal(await say('put the nice things folks wrote to us on the page'), NO_REVIEWS)
  ai = null
  assert.match(await say('the mug is €30'), new RegExp(SAME_CURRENCY.slice(0, 30)))
  assert.equal(now().currency, 'USD')
  await say('undo everything')
  for (const text of ['remove the bowl', 'remove the vase']) await say(text)
  assert.equal(await say('remove the mug'), ONLY_PRODUCT)
  assert.deepEqual(now().catalog.map((item) => item.name), ['Mug'])
  ai = { about: 'other', edits: [], missing: 'a booking page' }
  assert.match(await say('let people book a class with us'), /^I can’t add a booking page yet\./)
  useDemoStores().apply(channelId, 'northfold')
  assert.match(await say('make it bolder'), /^Your store runs the Northfold theme now/)
})

test('the AI follows what the rules cannot, and only changes what is there', async () => {
  const { maker } = await start()
  const { say, draft, headline, now } = await made(maker)
  const none = { place: '', part: '', kind: 'none', title: '', text: '', to: 'none', other: '' }
  ai = { about: 'page', edits: [{ ...none, do: 'words', place: 'hero.headline', text: 'Loud mugs, quiet mornings' }, { ...none, do: 'remove', part: 'about' }], missing: 'none' }
  assert.match(await say('could the first thing people read have more of a wink, and lose the bit about us at the end'), /^The headline says “Loud mugs, quiet mornings” now\. The About part is gone\./)
  assert.equal(headline(draft()), 'Loud mugs, quiet mornings')
  assert.equal(now().changes.length, 1, 'one message, one change to take back')
  assert.equal(now().turns.at(-1)!.at, 'set')
})

test('a store put back as it started: the conversation starts from that again', async () => {
  const { maker } = await start()
  const { say, channelId, now, id } = await made(maker)
  await say('make it navy and mustard')
  await say('publish')
  useDemoStores().restore(channelId)
  await nextTick()
  await maker.catchUp(ACCOUNT, id)
  assert.equal(now().turns.at(-1)!.text, RESTORED)
  assert.equal(useStoreThemesStore().publishedThemeFor(channelId)!.styles.brandColor, now().brand!.palette.main)
})

test('before it opens: the same changes and Undo, with nothing to publish', async () => {
  const { maker } = await start()
  const { say, shoppers, headline, sold, parts, now, channelId } = await made(maker, false)
  await say('Change the headline to Color for breakfast')
  await say('make it navy and mustard')
  await say('add questions below the products')
  assert.deepEqual([headline(shoppers()), parts(shoppers()).includes('faq'), now().live], ['Color for breakfast', true, null])
  assert.equal(await say('undo'), 'Undone: “add questions below the products”.')
  assert.ok(!parts(shoppers()).includes('faq') && headline(shoppers()) === 'Color for breakfast')
  // Changed by hand in the theme editor before it opened: the next change leaves that alone.
  const themes = useStoreThemesStore()
  const theme = themes.themeForChannel(channelId)!
  themes.updateSection(theme.id, 'home', theme.templates.home.find((section) => section.kind === 'featured-products')!.id, { settings: { title: 'Fresh from the kiln' } })
  await nextTick()
  await say('the mug is $30 now')
  assert.equal(shoppers().templates.home.find((section) => section.kind === 'featured-products')!.settings.title, 'Fresh from the kiln')
  assert.equal(sold()[0], 'Mug 30.00')
  assert.equal(useSalesChannelsStore().channels.find((channel) => channel.id === channelId)!.webStore!.published, false)
})

test('the frame shows the draft over the store, and follows it', async () => {
  const { maker, pinia } = await start()
  const { say, channelId, id, sold } = await made(maker)
  await nextTick()
  const frame = await start()
  const changes = useStoreChangesStore()
  const inFrame = () => useCommerceStore(frame.pinia).products.filter((product) => product.channelIds?.includes(channelId)).map((product) => `${product.name} ${product.price}`)
  changes.follow(channelId, () => useStoreMakerStore(frame.pinia).find(ACCOUNT, id))
  await tick()
  const outside = async (act: () => Promise<unknown>) => {
    setActivePinia(pinia)
    await act()
    await nextTick()
    setActivePinia(frame.pinia)
    for (const key of [`mp.store-maker.v1:${ACCOUNT}`]) window.dispatchEvent(Object.assign(new Event('storage'), { key, newValue: memory.get(key) ?? null }))
    await tick()
  }
  await outside(() => say('the mug is $30 now'))
  await outside(() => say('put the vase first'))
  assert.deepEqual(inFrame(), ['Vase 62.00', 'Mug 30.00', 'Bowl 34.00', 'Mug and Bowl Set 55.00'])
  setActivePinia(pinia)
  assert.equal(sold()[0], 'Mug 28.00', 'the store itself has the old price')
  await outside(() => say('undo everything'))
  assert.deepEqual(inFrame(), ['Mug 28.00', 'Bowl 34.00', 'Vase 62.00', 'Mug and Bowl Set 55.00'])
})
