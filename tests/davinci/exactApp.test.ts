// What a button changes is what its card says, of what was named and nothing else, and Undo takes back exactly that: the
// same size, the same product, the same person, and never what somebody did since.
import { mock, test } from 'node:test'
import assert from 'node:assert/strict'
import { GLIDE, as, memory, nextTick, open, type App } from './shopApp.ts'
import { productsCalled } from '../../src/davinci/jobs/products.ts'
import { canPost } from '../../src/commerce/stocktake.ts'

const prices = (app: App, id: number) => app.product(id).detail!.variantsList.map(({ title, price }) => `${title} ${price}`)
const OLIVIA = 'olivia.murphy4@gmail.com'

test('a price for one size is for that size, and every size is found by its own name', async () => {
  const app = await open()
  const boot = app.commerce.products.find(({ name }) => name === 'Women’s Canyon Hiking Boot')!
  const before = prices(app, boot.id)
  const one = await app.say('Put the Women’s Canyon Hiking Boot in size 6 at $149')
  await app.press(one)
  assert.deepEqual(prices(app, boot.id), before.map((size) => (size.startsWith('6 ') ? '6 149.00' : size)))
  assert.equal(app.product(boot.id).price, '149.00', 'the product goes by its lowest price')
  assert.match(one.card.result!, /now costs \$149\.$/)
  const shop = app.commerce.products.map(({ id, name, sku, detail }) => ({ id, name, sku, stores: [], variants: detail?.variantsList ?? [] }))
  for (const { id, name, variants } of shop) {
    // Two stores sell a product of one name.
    if (variants.length < 2 || shop.some((other) => other.id !== id && other.name === name)) continue
    for (const variant of variants) {
      const fits = productsCalled(variant.sku, shop)
      assert.deepEqual(fits, [{ id, variants: [variant.id] }], `${name} ${variant.title} by its SKU`)
      const called = productsCalled(`${name} ${variant.title.replaceAll(' / ', ' ')}`, shop).filter((fit) => fit.id === id)
      assert.ok(!called.length || (called[0]!.variants?.includes(variant.id) && called[0]!.variants.length < variants.length), `${name} ${variant.title}`)
    }
  }
})

test('a name copied from the Products list is that product, with every comma, dash and number in it', async () => {
  const app = await open()
  const kinds: Array<[say: (name: string) => string, isRight: (ask: Record<string, unknown>) => boolean]> = [
    [(n) => `put the ${n} at $59`, (a) => a.job === 'set-price' && a.to === 59],
    [(n) => `take 10% off the ${n}`, (a) => JSON.stringify(a.by) === '{"value":-10,"unit":"percent"}'],
    [(n) => `hide the ${n} from the store`, (a) => a.job === 'set-shown' && a.shown === false && !a.where],
    [(n) => `how many ${n} do we have in bondi`, (a) => a.job === 'find-product' && a.at === 'bondi'],
    [(n) => `take 3 ${n} off in bondi, damaged`, (a) => a.way === 'off' && a.units === 3 && a.at === 'bondi' && a.reason === 'Damaged'],
    [(n) => `add 5 ${n} to bondi`, (a) => a.way === 'add' && a.units === 5 && a.at === 'bondi'],
    [(n) => `move 5 ${n} from bondi to texas`, (a) => a.job === 'move-stock' && a.units === 5 && a.from === 'bondi' && a.to === 'texas'],
    [(n) => `set the stock of the ${n} in bondi to 40`, (a) => a.way === 'set' && a.units === 40 && a.at === 'bondi'],
    [(n) => `make a draft order for olivia murphy with 2 ${n}`, (a) => a.job === 'new-draft' && a.customer === 'olivia murphy' && (a.lines as Array<{ qty: number }>).length === 1 && (a.lines as Array<{ qty: number }>)[0]!.qty === 2],
  ]
  // "Balance" is a product of one store, and in "take 10% off the balance" most likely not.
  const names = [...new Set(app.commerce.products.map(({ name }) => name))].filter((name) => name !== 'Balance')
  const plain = (name = '') => name.toLowerCase().replace(/’/g, '\'')
  const wrong: string[] = []
  for (const [say, isRight] of kinds) for (const name of names) {
    const { route, next } = app.plan(say(name.toLowerCase()))
    const ask = route?.lane === 'job' ? route.ask as unknown as Record<string, unknown> & { product?: { name?: string }; lines?: Array<{ name: string }> } : null
    const said = ask?.lines?.[0]?.name ?? ask?.product?.name
    if (!ask || next || ask.unclear || !isRight(ask) || plain(said) !== plain(name)) wrong.push(say(name.toLowerCase()))
  }
  assert.deepEqual(wrong, [])
  // As an answer, and in the plural.
  await app.say('Change a price')
  assert.match((await app.say('Ceramic Brake Pads, Truck & SUV')).text, /^Ceramic Brake Pads, Truck & SUV costs/)
  assert.match((await app.say('take 3 halocap light-up commuter helmets off in bondi, damaged')).text, /has only 1 of Halocap Light-Up Commuter Helmet, so I can’t take 3 off/)
})

test('the one that is chosen is the one that changes, whatever else has its name', async () => {
  const app = await open()
  // "Clear Focus" in Refill, beside a product called Clear Focus Refill.
  const which = await app.say('Put the Clear Focus at $35')
  const card = await app.say(which.chips.find(({ label }) => label === 'Refill')!.value)
  await app.press(card)
  assert.deepEqual([prices(app, 2002)[1], app.product(2019).price], ['Refill 35.00', '38.99'])
})

test('a product without a price, and a size without one', async () => {
  const app = await open({ trial: true })
  const store = app.channels.webStoreChannels(app.channels.channels.at(-1)!.accountId!)[0]!
  const make = (name: string, price: string, sizes: Array<[string, string]>) => {
    const variantsList = sizes.map(([title, own], i) => ({ id: i + 1, title, sku: `${name}-${i}`, manageInventory: true, allowBackorder: false, costPrice: '', price: own, stock: {} }))
    const made = app.commerce.createProduct({ name, sku: name, category: 'Home', vendor: '—', price, inventory: 0, variants: sizes.length, type: 'product', publishStatus: 'Published', collections: [], channelIds: [store.id], compareAtPrice: '',
      detail: { subtitle: '', url: '', description: '', hasVariants: sizes.length > 1, options: sizes.length > 1 ? [{ name: 'Size', values: sizes.map(([title]) => title) }] : [], variantsList, taxCategory: '', material: '', brand: '', tag: '', collection: '', categories: [], width: '', length: '', height: '', weight: '', midCode: '', hsCode: '', countryOfOrigin: '', discountable: true, salesChannels: [store.name] } })
    return made.id
  }
  assert.match((await app.say('Move some stock')).card.button!.label, /Add a product/, 'nothing to move: the first product comes first')
  const candle = make('Cedar Candle', '0.00', [['Default variant', '']])
  const towel = make('Linen Towel', '20.00', [['Small', '20.00'], ['Large', '']])
  await nextTick()
  const first = await app.say('Put the Cedar Candle at $24')
  assert.match(first.text, /gets its first price, \$24/)
  assert.doesNotMatch(JSON.stringify(first.card), /Infinity|NaN/)
  await app.press(first)
  assert.deepEqual([app.product(candle).price, prices(app, candle)], ['24.00', ['Default variant 24.00']])
  await app.press(await app.say('Put the Linen Towel small at $22'))
  assert.deepEqual([app.product(towel).price, prices(app, towel)], ['22.00', ['Small 22.00', 'Large ']])
})

test('what somebody changed since is not written over: another size, or units sold', async () => {
  const app = await open()
  const plugs = await app.say('Set the price of the Iridium Spark Plugs, Set of 4 to $70')
  app.commerce.changeProduct(4018, { variantPrices: { [app.product(4018).detail!.variantsList[1]!.id]: '45.00' } })
  assert.match((await app.press(plugs))!.title, /has changed since/)
  assert.equal(prices(app, 4018)[1]!.endsWith('45.00'), true)

  const move = await app.say('Move 10 Glide 350 from Florida to Texas')
  const act = move.card.button!.act as { item: string; from: string; to: string }
  app.commerce.adjustStock(act.item, 30, act.from, 'POS', 'Register sale')
  assert.match((await app.press(move))!.title, /has changed since/)
  assert.equal(app.stock(GLIDE)['Main Warehouse - FL'], 30)
})

test('Undo moves nothing a second time, and leaves a count that waits as it was', async () => {
  const app = await open()
  const start = app.stock(GLIDE)
  const move = await app.say('Move 10 Glide 350 from Florida to Bondi')
  await app.press(move)
  const act = move.card.button!.act as { item: string; from: string; to: string }
  app.commerce.transferStock(act.item, act.from, 10, act.to, 'Guest')
  assert.match((await app.press(move, 'undo'))!.title, /were not moved back/)
  assert.deepEqual(app.stock(GLIDE), start)

  const row = app.commerce.inventory.find(({ productId }) => productId === GLIDE)!
  const id = app.commerce.startStocktake([row], 'loc-bondi', 'Cycle', false, 'Cara Counter', 'Bondi count') as string
  const take = app.commerce.stocktakes.find((entry) => entry.id === id)!
  take.lines[0]!.counted = 37
  take.status = 'In review'
  take.note = 'Cycle count'
  app.commerce.submitStocktake(id, 'Cara Counter')
  const can = () => canPost(take, app.commerce.inventoryById, app.commerce.stockHistory)
  assert.equal(can(), true)
  for (const said of ['Add 20 Glide 350 in Bondi, received', 'Set the stock of the Glide 350 in Bondi to 50', 'Add 5 Glide 350 in Bondi, correction']) {
    const card = await app.say(said)
    await app.press(card)
    await app.press(card, 'undo')
    assert.deepEqual([app.stock(GLIDE)['Bondi Junction'], can()], [39, true], said)
  }
})

test('a request is withdrawn by whoever sent it, and a role that may not make orders removes none', async () => {
  const app = await open()
  as(app, 'role-mcc-stock-counter')
  const off = await app.say('take 3 Glide 350 off in Bondi, damaged')
  await app.press(off)
  as(app, 'role-mmc-content-manager', 'Mark Content')
  assert.match((await app.press(off, 'undo'))!.sub!, /Only they can withdraw it/)
  assert.equal(app.commerce.stocktakes[0]!.status, 'Awaiting approval')
  assert.ok(off.card.undo, 'and the button stays for them')
  app.rbac.currentUserId = 'user-1'
  const draft = await app.say(`Make a draft order for ${OLIVIA} with 2 brass bells`)
  await app.press(draft)
  as(app, 'role-analyst', 'Ana Lyst')
  assert.match((await app.press(draft, 'undo'))!.title, /can’t remove draft orders/)
  assert.equal(app.commerce.draftOrders.filter(({ madeOn }) => madeOn).length, 1)
})

test('a button is held to the plan the account has by now', async () => {
  const app = await open()
  app.asks('Products', 'commerce')
  const card = await app.say('Put the Glide 350 at $429')
  await app.goTo('2000292')
  assert.equal((await app.press(card))!.sub, 'Nothing was changed.')
  assert.equal(app.product(GLIDE).price, '449.00')
  assert.match((await app.say('Put the Glide 350 at $429')).text, /so I can’t change prices here/)
  await app.goTo('2000290')
  app.asks('Products')
})

test('unpublishing a refill says what it stops', async () => {
  const app = await open()
  assert.match((await app.say('Unpublish the Unwind Refill')).text, /can’t renew while it is a draft/)
})

test('changes of the demo company are kept by the day each was made', async (t) => {
  mock.timers.enable({ apis: ['Date'], now: new Date(2026, 11, 26, 11) })
  t.after(() => mock.timers.reset())
  let app = await open()
  await app.press(await app.say('Put the Glide 350 at $429'))
  await nextTick()
  mock.timers.setTime(new Date(2026, 11, 27, 9).getTime())
  await app.press(await app.say('Hide the Commuter Max from the store'))
  await nextTick()
  app = await open({ keep: true })
  assert.deepEqual([app.product(GLIDE).price, app.product(1004).hiddenFromStorefront], ['449.00', true])
})

test('a change of one product leaves one alone that was given to a store', async () => {
  const app = await open()
  const p = app.product(1005)
  app.commerce.saveProductForm(1005, { name: p.name, sku: p.sku, category: p.category, vendor: p.vendor, inventory: p.inventory, type: 'product', publishStatus: 'Draft', price: '777.00', compareAtPrice: '', channelIds: ['vitaheal-demo'], variants: 1 } as never, 'Guest')
  await nextTick()
  // Another tab puts a price on something else.
  const kept = JSON.stringify({ [GLIDE]: { price: '429.00', compareAtPrice: '514.80', publishStatus: 'Published', hidden: false, day: `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}-${String(new Date().getDate()).padStart(2, '0')}` } })
  memory.set('mp.commerce.sample-products.v1', kept)
  window.dispatchEvent(Object.assign(new Event('storage'), { key: 'mp.commerce.sample-products.v1', newValue: kept }))
  await nextTick()
  assert.deepEqual([app.product(1005).price, app.product(1005).publishStatus, app.product(GLIDE).price], ['777.00', 'Draft', '429.00'])
})
