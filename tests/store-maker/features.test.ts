// Asking Da Vinci for something new, as the app runs it: bookings, subscribe and save, and business
// accounts. Each is asked for in a few answers, shown as a draft, published, changed and taken back.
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
const { useBookingsStore } = await import('@/stores/useBookings')
const { useSubscriptionsStore } = await import('@/stores/useSubscriptions')
const { useTradeAccountsStore } = await import('@/stores/useTradeAccounts')
const { useProductExtrasStore } = await import('@/stores/useProductExtras')
const { DRAFT_FIRST, DRAFT_MORE } = await import('@/storeMaker/conversation')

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

const CHROME = (channelId: string) => useStorefrontStore().chromeFor(useSalesChannelsStore().channels.find((each) => each.id === channelId)!)
beforeEach(() => { memory.clear(); ai = null })
const nextSaturday = () => { const day = new Date(); day.setDate(day.getDate() + ((6 - day.getDay() + 7) % 7 || 7)); return `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}` }
const guest = (over = {}) => ({ date: nextSaturday(), time: '10:00', people: 2, name: 'Ana Reyes', email: 'ana@example.com', phone: '', answer: '', ...over })

test('bookings: asked for one thing at a time, then a draft, then open to shoppers', async () => {
  const { maker } = await start()
  const { say, now, channelId, shoppers, draft, parts } = await made(maker)
  const bookings = useBookingsStore()
  assert.equal(await say('Can people book a class?'), 'Yes, I’ll make a page for that. When can people come? Days and times, like “Tuesdays at 6 and 8”.')
  assert.equal(await say('Saturdays'), 'At what time on those days?')
  assert.equal(await say('10 and 2'), 'How many people fit at one time?')
  assert.equal(now().changes.length, 0, 'nothing in the store until it is all there')
  assert.equal(await say('8'), 'What does a class cost for one person?')
  const done = await say('$45')
  assert.equal(done, `People can book a class now: Saturdays at 10 AM and 2 PM, up to 8 people, $45 each. “Book a class” is in the menu and on the home page. They pay when they come, not online. ${DRAFT_FIRST}`)
  assert.deepEqual([now().turns.at(-1)!.at, now().changes.length, now().adding, hasDraft(now())], ['feature:booking', 1, null, true])
  assert.equal(useStoreChangesStore().placeOf(now(), 'feature:booking'), '/book')
  // A draft: shoppers have no page to book on, no menu item and no part on the home page.
  assert.equal(bookings.setupFor(channelId), null)
  assert.ok(!CHROME(channelId).nav.some((link) => link.href === '/book'))
  assert.equal(parts(shoppers()).length, parts(draft()).length - 1)
  await say('publish')
  assert.deepEqual(bookings.setupFor(channelId), { what: 'class', about: '', week: [{ day: 6, time: '10:00' }, { day: 6, time: '14:00' }], seats: 8, price: 45, minutes: null, phone: 'optional', question: 'Anything we should know?', open: true })
  assert.deepEqual(CHROME(channelId).nav.map((link) => link.label), ['Shop all', 'Sets', 'Book a class', 'About'])
  assert.deepEqual(shoppers().templates.home.find((section) => section.id.endsWith('home-booking'))!.settings.heading, 'Book a class')
})

test('everything in one message: nothing is asked', async () => {
  const { maker } = await start()
  const { say, now } = await made(maker)
  assert.match(await say('Let people book a pottery class on Saturdays at 10 and 2 and Sundays at 11, $45 each, 8 people, 90 minutes'), /^People can book a pottery class now: Saturdays at 10 AM and 2 PM; Sundays at 11 AM, up to 8 people, \$45 each, an hour and a half\./)
  assert.equal(await say('undo'), 'Undone: adding bookings.')
  assert.deepEqual([now().features, hasDraft(now())], [{}, false])
})

test('what people book is changed by talking, and undone', async () => {
  const { maker } = await start()
  const { say, now, channelId } = await made(maker)
  await say('Let people book a class on Saturdays at 10 and 2, $45 each, 8 people')
  await say('publish')
  const setup = () => now().features.booking!
  const says = async (text: string, reply: RegExp) => assert.match(await say(text), reply, text)
  await says('Make the phone number required', /^People have to leave a phone number now\. You see it/)
  await says('add Sundays at 11', /^People can come Saturdays at 10 AM and 2 PM; Sundays at 11 AM now\./)
  await says('no classes on Sundays', /^People can come Saturdays at 10 AM and 2 PM now\./)
  await says('the class is $50 now', /^It costs \$50 each now\./)
  await says('up to 10 people at a time', /^There is room for up to 10 people now\./)
  await says('make the class free', /^It’s free now\./)
  await says('classes are 2 hours', /^The page says it takes 2 hours\./)
  await says('call it a workshop', /^People book a workshop now\./)
  await says('ask about allergies on the booking form', /^The form asks “Allergies/)
  await says('pause the bookings for now', /^Nobody can book for now/)
  await says('open the bookings again', /^People can book again\./)
  await say('undo')
  await say('undo')
  assert.equal(useBookingsStore().setupFor(channelId)!.price, 45, 'shoppers still have the old one')
  await say('undo')
  await say('undo')
  assert.ok(setup().open)
  assert.deepEqual([setup().what, setup().phone, setup().seats, setup().price], ['class', 'required', 10, null])
  await say('the mug is $30 now')
  assert.equal(now().catalog[0]!.price, 30, 'a product is still a product')
  await say('publish')
  assert.deepEqual([useBookingsStore().setupFor(channelId)!.seats, useBookingsStore().setupFor(channelId)!.phone], [10, 'required'])
})

test('people book, up to the last place; the shop sees them, and cancels one', async () => {
  const { maker } = await start()
  const { say, channelId, now, id } = await made(maker)
  await say('Let people book a class on Saturdays at 10, $45 each, 3 people')
  await say('publish')
  const bookings = useBookingsStore()
  const first = bookings.book(channelId, guest(), 'USD')
  assert.ok(first.ok && first.booking.number === 'B-1001' && first.booking.price === 45)
  const second = bookings.book(channelId, guest({ people: 2, name: 'Sam Lee' }), 'USD')
  assert.ok(!second.ok && second.errors.people === 'There is one place left at that time.')
  assert.equal(await say('who booked?'), 'You find everyone who booked, and can cancel a booking, under Bookings on the store’s page.')
  assert.ok(first.ok && bookings.cancel(channelId, first.booking.id, 'shop') && !bookings.cancel(channelId, first.booking.id, 'shop'))
  assert.ok(bookings.book(channelId, guest({ people: 3 }), 'USD').ok, 'its places are free again')
  await nextTick()
  // Taken out: nobody can book, and what was booked stays. A reload has it all.
  assert.match(await say('take out the bookings'), /^Nobody can book from the store now\./)
  await say('publish')
  await nextTick()
  const again = await start()
  assert.equal(useBookingsStore().setupFor(channelId), null)
  assert.equal(useBookingsStore().bookingsFor(channelId).length, 2)
  assert.deepEqual(again.maker.find(ACCOUNT, id)!.features, {})
  assert.ok(!useBookingsStore().book(channelId, guest(), 'USD').ok)
  assert.equal(now().changes.length, 0)
})

test('set by hand on the Bookings page: Da Vinci knows, and leaves it', async () => {
  const { maker } = await start()
  const { say, channelId, now, id } = await made(maker)
  await say('Let people book a class on Saturdays at 10, $45 each, 3 people')
  await say('publish')
  const bookings = useBookingsStore()
  bookings.setSetup(channelId, { ...bookings.setupFor(channelId)!, seats: 12 })
  await say('the class is $50 now')
  assert.deepEqual([now().features.booking!.seats, now().features.booking!.price, now().live!.features.booking!.price], [12, 50, 45])
  await say('publish')
  assert.deepEqual([bookings.setupFor(channelId)!.seats, bookings.setupFor(channelId)!.price], [12, 50])
  bookings.setSetup(channelId, null)
  await maker.catchUp(ACCOUNT, id)
  assert.equal(now().features.booking, undefined)
})

test('subscribe and save: the discount is asked for, and Commerce has the plan', async () => {
  const { maker } = await start()
  const { say, now, channelId, row } = await made(maker)
  const subscriptions = useSubscriptionsStore()
  assert.equal(await say('subscribe and save'), 'Yes, shoppers can have a delivery again and again. How much do they save on each one?')
  assert.match(await say('10%'), /^Shoppers can subscribe to the mug, the bowl and the vase now and save 10%\. They choose a delivery every month, 2 months or 3 months, and can stop on their account page\./)
  assert.match(useStoreChangesStore().placeOf(now(), 'feature:subscribe'), /^\/products\/mug-\d+$/)
  assert.equal(subscriptions.offeredFor(channelId, row('Mug').id).length, 0, 'a draft')
  await say('publish')
  assert.deepEqual(subscriptions.offeredFor(channelId, row('Mug').id).map((offer) => [offer.shopperLabel, offer.intervalCount, offer.intervalUnit, offer.discountPct]), [1, 2, 3].map((count) => ['Subscribe and save', count, 'month', 10]))
  assert.match(await say('make the subscriptions 15% off, every 2 weeks or every month'), /^Subscriptions are now: the mug, the bowl and the vase, every 2 weeks or month, 15% off\./)
  await say('add a plate for $25')
  await say('publish')
  assert.equal(subscriptions.offeredFor(channelId, row('Plate').id)[0]!.discountPct, 15, 'a product that comes later is in it')
  await say('stop the subscriptions')
  await say('publish')
  assert.equal(subscriptions.offeredFor(channelId, row('Mug').id).length, 0)
  assert.equal(await say('undo'), 'There is nothing to undo.')
})

test('business accounts: the store takes applications, and an approved business pays less', async () => {
  const { maker } = await start()
  const { say, channelId } = await made(maker)
  const [trade, extras] = [useTradeAccountsStore(), useProductExtrasStore()]
  assert.equal(await say('I want to sell to cafes and shops too'), 'Yes, businesses can ask for an account, and you approve each one. How much less than your shop price do they pay?')
  assert.match(await say('20% less, minimum order $200'), /^Businesses can apply for an account now\. Once you approve one, it pays 20% less, on orders from \$200\. The applications come to B2B, under Commerce\./)
  assert.equal(trade.settingsFor(channelId).enabled, false)
  await say('publish')
  assert.deepEqual([trade.settingsFor(channelId).enabled, trade.settingsFor(channelId).minOrder, extras.priceListsFor(channelId).map((list) => list.percentage)], [true, 200, [20]])
  trade.saveSettings(channelId, { ...trade.settingsFor(channelId), reviewDays: 5 })
  assert.match(await say('give the business buyers 25% off'), /^Business accounts are now: 25% off your prices, orders from \$200\./)
  await say('publish')
  assert.deepEqual([trade.settingsFor(channelId).reviewDays, extras.priceListsFor(channelId).map((list) => list.percentage)], [5, [25]], 'what was set by hand stays')
  await say('close the business accounts')
  await say('publish')
  assert.deepEqual([trade.settingsFor(channelId).enabled, extras.priceListsFor(channelId).length], [false, 0])
})

test('asked for in passing, with everything in it', async () => {
  const { maker } = await start()
  const { say, now, sold } = await made(maker)
  assert.match(await say('people keep asking to come for a tasting, thursdays at half six, ten people, a tenner... sorry $10 each'), /^People can book a tasting now: Thursdays at 6:30 PM, up to 10 people, \$10 each\./)
  // Without a word the rules know, a long message is no product until the AI has read it.
  ai = { about: 'feature', edits: [], feature: { name: 'trade', do: 'add', what: '', when: '', people: -1, price: -1, minutes: -1, phone: 'none', question: '', about: '', discount: 25, every: '', products: [] }, missing: 'none' }
  assert.match(await say('Rosa from the bistro next door wants forty plates and I told her she could have 25% off for that many'), /^Businesses can apply for an account now\. Once you approve one, it pays 25% less/)
  assert.deepEqual([sold().length, now().catalog.length], [4, 4])
})

test('while a feature is asked about: another way out each time', async () => {
  const { maker } = await start()
  const { say, now, headline, draft } = await made(maker)
  assert.match(await say('Add a feature'), /^I can build three things/)
  assert.match(await say('Let people book'), /What would people book\?/)
  assert.match(await say('A class'), /When can people come\?/)
  assert.match(await say('you decide'), /^That one is yours to say\./)
  assert.match(await say('hmm good question'), /^I need the days and the times/)
  assert.equal(await say('never mind'), 'Then not. The store stays as it is.')
  assert.equal(now().adding, null)
  await say('Can people book a class?')
  await say('Change the headline to Color for breakfast')
  assert.deepEqual([headline(draft()), now().adding], ['Color for breakfast', null])
  await say('Can people book a class?')
  assert.match(await say('actually let them subscribe'), /How much do they save/)
  assert.match(await say('no discount'), /^Shoppers can subscribe to/)
  assert.match(await say('we need a blog'), /^I didn’t catch that\./, 'with no AI')
  assert.match(await say('add a chatbot'), /switch it on under Chatbot/)
  ai = { about: 'other', edits: [], feature: { name: 'none' }, missing: 'a blog' }
  assert.match(await say('we need a blog'), /^I can’t build a blog yet\. What I can build is a page to book a time, subscribe and save, and accounts for businesses\./)
})

test('the AI reads what the rules cannot, and may only use what was said', async () => {
  const { maker } = await start()
  const { say, now } = await made(maker)
  const none = { name: 'booking', do: 'add', what: '', when: '', people: -1, price: -1, minutes: -1, phone: 'none', question: '', about: '', discount: -1, every: '', products: [] }
  ai = { about: 'feature', edits: [], feature: { ...none, what: 'throwing session', when: 'Fridays at 18:00', people: 6, price: 30 }, missing: 'none' }
  assert.match(await say('would be lovely if folks could come over for a throwing session, Friday around six'), /How many people fit at one time\?$/, 'six is a time here, and nobody said thirty dollars')
  assert.deepEqual([now().adding!.said.what, now().adding!.said.price], ['throwing session', undefined])
  assert.ok(now().adding!.said.week!.every((slot) => slot.day === 5 && slot.time === '18:00'))
  await say('never mind')
  ai = null
  await say('Let people book a class on Saturdays at 10 and 2, $45 each, 12 people')
  // The AI repeats what there is: only what this message changes is taken.
  const same = { ...none, what: 'class', people: 12, price: 45, phone: 'optional', question: 'Anything we should know?' }
  ai = { about: 'feature', edits: [], feature: { ...same, when: 'Saturdays at 10:00 and 14:00', people: 10 }, missing: 'none' }
  assert.match(await say('twelve is too many for me really, ten would do'), /^There is room for up to 10 people now\./)
  ai = { about: 'feature', edits: [], feature: { ...same, when: 'Saturdays at 14:00' }, missing: 'none' }
  assert.match(await say('the morning one doesn’t work for me any longer, just keep the afternoon'), /^People can come Saturdays at 2 PM now\./)
  ai = { about: 'feature', edits: [], feature: { ...same, when: 'Saturdays at 14:00', price: 55 }, missing: 'none' }
  assert.match(await say('and I should ask fifty five for it these days'), /^It costs \$55 each now\./)
})

test('before the store opens: the same, with the store built anew', async () => {
  const { maker } = await start()
  const { say, channelId, id } = await made(maker, false)
  await say('Let people book a class on Saturdays at 10, $45 each, 3 people')
  await say('open business accounts, 20% off')
  await say('let people subscribe and save 10%')
  const bookings = useBookingsStore()
  assert.ok(bookings.setupFor(channelId) && useTradeAccountsStore().settingsFor(channelId).enabled && useSubscriptionsStore().plans.some((plan) => plan.channelId === channelId))
  await say('undo')
  assert.ok(!useSubscriptionsStore().plans.some((plan) => plan.channelId === channelId))
  maker.launch(ACCOUNT, id)
  bookings.book(channelId, guest(), 'USD')
  await nextTick()
  await start()
  assert.ok(useBookingsStore().setupFor(channelId) && useBookingsStore().bookingsFor(channelId).length === 1 && useTradeAccountsStore().settingsFor(channelId).enabled)
  assert.ok(useDemoStores().restorePreview(channelId)!.lines.includes('The booking someone made is removed.'))
  useDemoStores().restore(channelId)
  assert.ok(useBookingsStore().setupFor(channelId) && !useBookingsStore().bookingsFor(channelId).length)
  useDemoStores().remove(channelId)
  await nextTick()
  assert.ok(![...memory.keys()].some((key) => key.includes(channelId)), 'deleted with everything it kept')
})

test('the frame has the page to book on before shoppers do', async () => {
  const { maker, pinia } = await start()
  const { say, channelId, id } = await made(maker)
  await nextTick()
  const frame = await start()
  useStoreChangesStore().follow(channelId, () => useStoreMakerStore(frame.pinia).find(ACCOUNT, id))
  await tick()
  setActivePinia(pinia)
  assert.ok((await say('Let people book a class on Saturdays at 10, $45 each, 3 people')).endsWith(DRAFT_FIRST))
  assert.ok((await say('let people subscribe and save 10%')).endsWith(DRAFT_MORE))
  await nextTick()
  setActivePinia(frame.pinia)
  window.dispatchEvent(Object.assign(new Event('storage'), { key: `mp.store-maker.v1:${ACCOUNT}`, newValue: '' }))
  await tick()
  assert.equal(useBookingsStore(frame.pinia).setupFor(channelId)!.what, 'class')
  assert.ok(useSubscriptionsStore(frame.pinia).plans.some((plan) => plan.channelId === channelId))
  assert.equal(useBookingsStore(pinia).setupFor(channelId), null)
})
