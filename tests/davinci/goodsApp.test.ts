// Prices, the store, stock and draft orders as the app runs them (src/composables/useDaVinciGoods.ts, useDaVinciDrafts.ts):
// asking changes nothing, the button does what the card says and no more, Undo brings back what was there and never what
// somebody changed since, a role that may not is told so, and what was done is there after a reload.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'

register('../support/appImports.mjs', import.meta.url)
register('../support/bareRouter.mjs', import.meta.url)

const memory = new Map<string, string>()
const localStorage = {
  getItem: (key: string) => memory.get(key) ?? null,
  setItem: (key: string, value: string) => { memory.set(key, String(value)) },
  removeItem: (key: string) => { memory.delete(key) },
  key: (index: number) => [...memory.keys()][index] ?? null,
  get length() { return memory.size },
  clear: () => memory.clear(),
}
Object.assign(globalThis, { localStorage, sessionStorage: localStorage, window: Object.assign(new EventTarget(), { localStorage, sessionStorage: localStorage }), fetch: async () => { throw new Error('no network') } })

const { createApp, nextTick } = await import('vue')
const { createPinia } = await import('pinia')
const { default: router } = await import('@/router')
const { useCommerceStore } = await import('@/stores/useCommerce')
const { useCopilotStore } = await import('@/stores/useCopilot')
const { useMarketplacesStore } = await import('@/stores/useMarketplaces')
const { useRbacStore } = await import('@/stores/useRbac')
const { useSalesChannelsStore } = await import('@/stores/useSalesChannels')
const { useDaVinciContext } = await import('@/composables/useDaVinciContext')
const { useDaVinciResponder } = await import('@/composables/useDaVinciResponder')
type JobCardProps = import('../../src/davinci/jobs/card.ts').JobCardProps

/** The app as it starts. `keep`: with what the browser has kept, as after a reload. */
async function open({ account = '2000290', keep = false }: { account?: string; keep?: boolean } = {}) {
  if (!keep) memory.clear()
  const app = createApp({})
  app.use(createPinia()).use(router)
  await router.push({ name: 'Products', params: { accountId: account } })
  return app.runWithContext(() => {
    const responder = useDaVinciResponder()
    const copilot = useCopilotStore()
    copilot.messages.splice(0)
    /** A message as somebody sends it, and the whole answer. */
    async function say(text: string) {
      copilot.messages.push({ id: `u${copilot.messages.length}`, role: 'user', text } as never)
      const plan = responder.plan(text)
      const { message, speech } = await responder.reply(plan, text, {})
      copilot.messages.push(message)
      const parts = (message.componentData ?? []).flatMap((part) => (part.type === 'intentCards' ? [part.props as { cards?: Array<{ type: string; props: JobCardProps }>; quickReplies?: Array<{ label: string; value: string }> }] : []))
      const card = parts.flatMap(({ cards = [] }) => cards).find(({ type }) => type === 'job')
      return { lane: plan.lane, text: message.text, speech, about: message.about, card: card?.props as JobCardProps, held: card, chips: parts.flatMap(({ quickReplies = [] }) => quickReplies) }
    }
    const press = (answer: { held?: unknown }, action: 'confirm' | 'undo' = 'confirm') => responder.intents.performCardAction(answer.held as never, action)
    const commerce = useCommerceStore()
    const product = (id: number) => commerce.products.find((entry) => entry.id === id)!
    const stock = (id: number) => commerce.productStock(product(id))
    /** Everything a job here can change. */
    const all = () => JSON.stringify([commerce.products, commerce.draftOrders, commerce.stocktakes, commerce.stockHistory])
    return { say, press, commerce, copilot, product, stock, all, rbac: useRbacStore(), channels: useSalesChannelsStore(), marketplaces: useMarketplacesStore(), context: useDaVinciContext() }
  })
}
type App = Awaited<ReturnType<typeof open>>
/** Somebody with one role. */
function as({ rbac }: App, roleId: string, name = 'Cara Counter') {
  rbac.users.push({ ...rbac.users[1]!, id: 'user-test', name, email: 'cara@example.com', roleIds: [roleId], status: 'active' } as never)
  rbac.currentUserId = 'user-test'
}
const GLIDE = 1003
const HELMET_SAND = 1011

test('a price changes when the button is pressed, as the card says, and Undo brings the old one back', async () => {
  const app = await open()
  const before = app.all()
  const answer = await app.say('Put the Glide 350 at $429')
  assert.equal(app.all(), before, 'asking changes nothing')
  assert.match(answer.text, /from \$449 to \$429/)
  assert.deepEqual([answer.card.figure?.was, answer.card.figure?.value], ['$449', '$429'])
  assert.deepEqual(answer.card.rows, [{ label: 'Sold on', value: 'Online Store, Amazon, eBay' }])
  assert.equal(await app.press(answer), null)
  assert.deepEqual([app.product(GLIDE).price, app.product(GLIDE).compareAtPrice, answer.card.state], ['429.00', '514.80', 'done'])
  assert.equal(answer.card.link?.label, 'Open product')
  // What the marketplaces list follows, as the card says.
  const amazon = app.channels.marketplaceChannels('2000290').find(({ name }) => name === 'Amazon')!
  const listed = () => app.marketplaces.listings(amazon as never, Date.now()).find(({ productId }) => productId === GLIDE)!.price
  const after = listed()
  assert.equal(await app.press(answer, 'undo'), null)
  assert.ok(listed() > after)
  assert.equal(app.all(), before, 'as it was')
  assert.equal(answer.card.state, 'undone')
})

test('what has changed since is neither changed over nor undone', async () => {
  const app = await open()
  const waiting = await app.say('Put the Glide 350 at $429')
  app.commerce.changeProduct(GLIDE, { price: '399.00' })
  assert.match((await app.press(waiting))!.title, /has changed since/)
  assert.deepEqual([app.product(GLIDE).price, waiting.card.state], ['399.00', 'closed'])
  const done = await app.say('Put the Glide 350 at $429')
  await app.press(done)
  app.commerce.changeProduct(GLIDE, { price: '379.00' })
  assert.ok(await app.press(done, 'undo'))
  assert.equal(app.product(GLIDE).price, '379.00')
})

test('sizes with prices of their own: which one is asked, a share goes for each', async () => {
  const app = await open()
  const RUG = 5006
  const prices = () => app.product(RUG).detail!.variantsList.map(({ price }) => price)
  const asked = await app.say('Set the price of the Weave Wool Rug to $299')
  assert.match(asked.text, /\$349 for 5 × 8 ft and \$549 for 8 × 10 ft\. Which size/)
  assert.equal(asked.card, undefined)
  const one = await app.say('the 8 x 10')
  assert.match(one.text, /8 × 10 ft goes from \$549 to \$299/)
  await app.press(one)
  // The product's own price is that of its cheapest size, as its form saves it.
  assert.deepEqual([prices(), app.product(RUG).price], [['349.00', '299.00'], '299.00'])
  await app.press(one, 'undo')
  assert.deepEqual([prices(), app.product(RUG).price], [['349.00', '549.00'], '349.00'])
  const share = await app.say('Raise the price of the Weave Wool Rug by 10%')
  assert.deepEqual(share.card.rows!.slice(0, 2), [{ label: '5 × 8 ft', was: '$349', value: '$383.90' }, { label: '8 × 10 ft', was: '$549', value: '$603.90' }])
  await app.press(share)
  assert.deepEqual(prices(), ['383.90', '603.90'])
})

test('a slip is said before it is pressed: a loss, a jump, the wrong way, another currency, half understood', async () => {
  const app = await open()
  assert.match((await app.say('Put the Glide 350 at $4.49')).text, /99% less than now\. It costs you \$314, so you would sell it at a loss/)
  for (const [said, why] of [['Lower the Glide 350 to $500', /\$500 is more, not less/], ['Put the Glide 350 at €429', /priced in USD/], ['Put the Glide 350 at $429 until Sunday', /can’t work out “until Sunday”/], ['Put the Glide 350 at $0', /above \$0/], ['Put the Glide 350 at $449', /already costs \$449/], ['Put the red Glide 350 at $429', /can’t find a product called “red Glide 350”\. Did you mean Boltline Glide 350/]] as const) {
    const answer = await app.say(said)
    assert.match(answer.text, why, said)
    assert.notEqual(answer.card?.button?.does, 'confirm', said)
  }
})

test('many at once: one after the other, with what was asked of them kept', async () => {
  const app = await open()
  const all = await app.say('Raise the price of all helmets by 10%')
  assert.match(all.text, /one product at a time, .* Which one first\?/)
  assert.equal(all.card.items!.length, 4)
  assert.match((await app.say('the kids one')).text, /Halocap Kids Helmet - Sky Blue goes from \$39\.99 to \$43\.99/)
  assert.match((await app.say('Raise all prices by 10%')).text, /Which one first\?/)
  assert.match((await app.say('the glide 350')).text, /from \$449 to \$493\.90/)
  // Publishing and unpublishing many is what the Products page does.
  assert.match((await app.say('Hide all helmets from the store')).text, /tick them in Products and choose Set as draft/)
})

test('several that fit are listed, and the answer picks one of them', async () => {
  const app = await open()
  const which = await app.say('Put the urban helmet at $59')
  assert.match(which.text, /2 products match “urban helmet”\. Which one is it\?/)
  assert.equal(which.card.items!.length, 2)
  const sand = await app.say('the second one')
  await app.press(sand)
  assert.deepEqual([app.product(HELMET_SAND).price, app.product(HELMET_SAND - 1).price], ['59.00', '64.99'])
  // Pressing the name instead of saying it asks for the same.
  const again = await app.say((await app.say('Put the urban helmet at $49')).chips[0]!.value)
  assert.match(again.text, /Matte Black goes from \$64\.99 to \$49/)
})

test('hidden, shown again and unpublished: what shoppers see, and nothing else of the product', async () => {
  const app = await open()
  const before = app.all()
  const hide = await app.say('Hide the Glide 350 from the store')
  assert.equal(app.all(), before)
  assert.match(hide.text, /Amazon and eBay keep listing it/)
  await app.press(hide)
  assert.deepEqual([app.product(GLIDE).hiddenFromStorefront, app.product(GLIDE).publishStatus], [true, 'Published'])
  const show = await app.say('show it in the store again')
  await app.press(show)
  assert.equal(app.all(), before)
  const publish = await app.say('Show the Apex Pro in the store')
  assert.deepEqual(publish.card.rows![0], { label: 'Status', was: 'Draft', value: 'Published' })
  assert.match(publish.text, /out of stock/)
  await app.press(publish)
  assert.equal(app.product(1000).publishStatus, 'Published')
  await app.press(publish, 'undo')
  assert.equal(app.all(), before)
  // A subscription renews as a hidden product, not as a draft.
  assert.match((await app.say('Unpublish Unwind')).text, /can’t renew while it is a draft/)
  assert.match((await app.say('Hide the Glide 350 from Amazon')).text, /only hide it from your web store/)
})

test('stock moves from one place to another, and back', async () => {
  const app = await open()
  const start = app.stock(GLIDE)
  const move = await app.say('Move 10 Glide 350 from Florida to Texas')
  assert.deepEqual(app.stock(GLIDE), start)
  assert.deepEqual(move.card.rows, [{ label: 'Main Warehouse - FL', was: '154', value: '144' }, { label: 'Retail Hub - TX', was: '0', value: '10' }])
  await app.press(move)
  assert.deepEqual([app.stock(GLIDE)['Main Warehouse - FL'], app.stock(GLIDE)['Retail Hub - TX']], [144, 10])
  assert.deepEqual([app.commerce.stockHistory[0]!.actor, app.commerce.stockHistory[0]!.reason], ['Da Vinci for Guest', 'Transfer'])
  await app.press(move, 'undo')
  assert.deepEqual([app.stock(GLIDE)['Main Warehouse - FL'], app.stock(GLIDE)['Retail Hub - TX']], [154, 0])
  // Too many, a place that is not there, no place said.
  assert.match((await app.say('Move 500 Glide 350 from Florida to Texas')).text, /has 154 of .* so I can’t move 500/)
  assert.match((await app.say('Move 10 Glide 350 to Mars')).text, /don’t know a place called “Mars”/)
  assert.match((await app.say('Move 10 Glide 350 to Texas')).text, /You didn’t say from where, so they leave Main Warehouse - FL/)
})

test('taking stock off is at once for who may approve it, and a request for who may not', async () => {
  const app = await open()
  const off = await app.say('Take 3 Glide 350 off in Bondi, they are damaged')
  await app.press(off)
  assert.equal(app.stock(GLIDE)['Bondi Junction'], 36)
  assert.deepEqual([app.commerce.stockHistory[0]!.reason, app.commerce.stockHistory[0]!.actor], ['Damaged', 'Da Vinci for Guest'])
  await app.press(off, 'undo')
  assert.equal(app.stock(GLIDE)['Bondi Junction'], 39)

  as(app, 'role-mcc-stock-counter')
  // The reason is what the approver goes by: it is asked.
  assert.match((await app.say('take 3 Glide 350 off in Bondi')).text, /Why do they come off/)
  const ask = await app.say('damaged')
  assert.match(ask.text, /needs approval from .*stock stays at 39 until then/)
  assert.equal(ask.card.button!.label, 'Send for approval')
  await app.press(ask)
  assert.equal(app.stock(GLIDE)['Bondi Junction'], 39, 'nothing changes until it is approved')
  const [request] = app.commerce.stocktakes
  assert.deepEqual([request!.status, request!.submitted?.by, request!.note], ['Awaiting approval', 'Cara Counter', 'Damaged'])
  // The same units are not asked for twice.
  assert.match((await app.say('take 2 Glide 350 off in Bondi, damaged')).text, /waiting for approval/)
  await app.press(ask, 'undo')
  assert.equal(app.commerce.stocktakes[0]!.status, 'Cancelled')
  assert.match((await app.say('Move 3 Glide 350 to Texas')).text, /can’t move stock/)
  assert.match((await app.say('Put the Glide 350 at $429')).text, /can’t change prices/)
})

test('goods that came in are added, a count is set, and what only the register sells is stock too', async () => {
  const app = await open()
  const add = await app.say('We received 20 Glide 350 in Florida')
  await app.press(add)
  assert.deepEqual([app.stock(GLIDE)['Main Warehouse - FL'], app.commerce.stockHistory[0]!.reason], [174, 'Received shipment'])
  const set = await app.say('Set the stock of the Glide 350 in Bondi to 40')
  await app.press(set)
  assert.deepEqual([app.stock(GLIDE)['Bondi Junction'], app.commerce.stockHistory[0]!.counted], [40, true])
  // Sold or moved since the card was made: it is asked for again.
  const late = await app.say('Take 2 Glide 350 off in Bondi, damaged')
  app.commerce.adjustStock(app.commerce.stockHistory[0]!.item!, 12, 'loc-bondi', 'POS', 'Register sale')
  assert.match((await app.press(late))!.title, /has changed since/)
  assert.equal(app.stock(GLIDE)['Bondi Junction'], 12)
  const register = await app.say('take 2 court sneakers off in SoHo, damaged')
  assert.match(register.text, /Court sneaker/)
  assert.equal(await app.press(register), null)
})

test('a draft order for a business: its buyer, its trade prices, its store, and nothing sent', async () => {
  const app = await open()
  const count = app.commerce.draftOrders.length
  assert.match((await app.say('Make a draft order for Northside Tire')).text, /What should be in it\?/)
  const draft = await app.say('4 cabin air filters and 2 cartridge oil filters')
  assert.equal(app.commerce.draftOrders.length, count)
  assert.match(draft.text, /Wholesale price, 25% less/)
  assert.equal(draft.card.total, '$93.19')
  await app.press(draft)
  const saved = app.commerce.draftOrders[0]!
  assert.deepEqual([saved.customer, saved.email, saved.salesChannel, saved.status, saved.total], ['Nina Kowalski', 'nina.kowalski@example.com', 'Torqline Auto Parts (demo)', 'Open', '93.19'])
  assert.deepEqual(saved.lineItems.map(({ name, qty, price }) => [name, qty, price]), [['Cabin Air Filter', 4, 16.49], ['Cartridge Oil Filter', 2, 8.62]])
  assert.equal(draft.card.link?.act.kind, 'open-page')
  // Made into an order, it is the business's own.
  const order = app.commerce.convertDraftToOrder(saved.id)!
  assert.ok(order.tags.includes('Wholesale'))
  assert.equal(await app.press(draft, 'undo'), null)
  assert.match(draft.card.result!, /gone already/)
})

test('Undo removes the draft it made, and never one that was changed', async () => {
  const app = await open()
  const count = app.commerce.draftOrders.length
  const draft = await app.say('Make a draft order for olivia.murphy4@gmail.com with 2 brass bells, free shipping, 10% off')
  await app.press(draft)
  assert.deepEqual([app.commerce.draftOrders[0]!.shippingMethod, app.commerce.draftOrders[0]!.discount, app.commerce.draftOrders[0]!.total], ['Free', { type: 'Percentage', value: 10 }, '26.98'])
  await app.press(draft, 'undo')
  assert.equal(app.commerce.draftOrders.length, count)
  const second = await app.say('Make a draft order for olivia.murphy4@gmail.com with 2 brass bells')
  await app.press(second)
  app.commerce.setDraftOrderStatus(app.commerce.draftOrders[0]!.id, 'Invoice Sent')
  assert.match((await app.press(second, 'undo'))!.title, /has changed since/)
  assert.equal(app.commerce.draftOrders.length, count + 1)
})

test('who a draft is for, and what goes in it, is asked when it is not certain', async () => {
  const app = await open()
  assert.match((await app.say('Make a draft order for Olivia Murphy with 1 brass bell')).text, /2 customers are called Olivia Murphy/)
  assert.match((await app.say('olivia.murphy4@gmail.com')).text, /draft order for Olivia Murphy/)
  assert.match((await app.say('Make a draft order for Northside with 1 cabin air filter')).text, /3 businesses match “Northside”/)
  assert.match((await app.say('Make a draft order for Zebulon Quux with 1 brass bell')).text, /can’t find a business or a customer called Zebulon Quux/)
  assert.match((await app.say('Make a draft order for Northside Tire with 2 oil filters')).text, /3 items match “oil filters”/)
  assert.match((await app.say('the cartridge one')).text, /2 items, \$27\.23/)
  assert.match((await app.say('Make a draft order for Northside Tire with 1 Glide 350')).text, /can’t find “Glide 350” at Torqline/)
  assert.match((await app.say('Make a draft order for olivia.murphy4@gmail.com with 1 brass bell and 1 cabin air filter')).text, /sold by different stores/)
  as(app, 'role-mcc-stock-counter')
  assert.match((await app.say('Make a draft order for Northside Tire')).text, /can’t see orders/)
})

test('it is all there after a reload, on the same day', async () => {
  const app = await open()
  const count = app.commerce.draftOrders.length
  for (const said of ['Put the Glide 350 at $429', 'Hide the Commuter Max from the store', 'Move 10 Glide 350 from Florida to Texas', 'Make a draft order for olivia.murphy4@gmail.com with 2 brass bells']) await app.press(await app.say(said))
  await nextTick()
  const again = await open({ keep: true })
  assert.deepEqual([again.product(GLIDE).price, again.product(1004).hiddenFromStorefront, again.stock(GLIDE)['Retail Hub - TX']], ['429.00', true, 10])
  assert.deepEqual([again.commerce.draftOrders.length, again.commerce.draftOrders.find(({ madeOn }) => madeOn)?.customer], [count + 1, 'Olivia Murphy'])
  // The next day the demo company's products and drafts are as they were.
  for (const key of ['mp.commerce.sample-products.v1', 'mp.commerce.sample-drafts.v1']) memory.set(key, memory.get(key)!.replace(/20\d\d-\d\d-\d\d(?=")/g, '2026-01-01'))
  const next = await open({ keep: true })
  assert.deepEqual([next.product(GLIDE).price, next.product(1004).hiddenFromStorefront, next.commerce.draftOrders.length], ['449.00', undefined, count])
})

test('a word with no product to it goes to the advisor, and "it" is the product just shown', async () => {
  const app = await open()
  for (const said of ['hide the sidebar', 'show me something nice', 'how much is a stamp', 'hide it', 'make it $10']) assert.match((await app.say(said)).text, /advisor is offline/i, said)
  const look = await app.say('How many Glide 350 do we have in stock?')
  assert.match(look.text, /^There are 262 units of Boltline Glide 350 Electric Scooter in stock, most of them \(154\) at Main Warehouse - FL\.$/)
  assert.match((await app.say('take 3 off in bondi, damaged')).text, /^3 units of Boltline Glide 350/)
  assert.match((await app.say('make it $439')).text, /from \$449 to \$439/)
})

test('a card that waits is dropped by a word, and a newer one takes its place', async () => {
  const app = await open()
  const first = await app.say('Put the Glide 350 at $429')
  const second = await app.say('make it $439 instead')
  assert.deepEqual([first.card.state, second.card.state], ['closed', 'open'])
  assert.match((await app.say('yes, do it')).text, /Press Change price on the card/)
  assert.equal(app.product(GLIDE).price, '449.00')
  assert.match((await app.say('cancel the price change')).text, /Nothing was changed/)
  assert.equal(second.card.state, 'closed')
})

test('where nothing can be counted, nothing is said to be clear', async () => {
  const marketing = await open({ account: '2000292' })
  marketing.rbac.currentUserId = 'user-4' // a campaign manager: no orders, no tickets
  const answer = await marketing.say('What needs my attention today?')
  assert.match(answer.text, /none for you to see in this account\. Of your email campaigns, \d+ (?:is|are) .*draft/)
  assert.doesNotMatch(answer.text, /everything|clear|up to date/i)
  assert.match(marketing.context.contextBlock.value, /Never say that everything is clear/)
})
