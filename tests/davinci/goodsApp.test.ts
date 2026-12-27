// Prices, the store and stock as the app runs them (src/composables/useDaVinciGoods.ts): asking changes nothing, the button
// does what the card says and no more, Undo brings back what was there and never what somebody changed since, and a role
// that may not is told so.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { GLIDE, as, open } from './shopApp.ts'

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
  // A question of its own, asked instead of an answer.
  assert.match((await app.say('Change a price')).text, /Which product/)
  assert.match((await app.say('how many brass bells do we have?')).text, /304 units of Village Brass Handlebar Bell/)
  const which = await app.say('Put the urban helmet at $59')
  assert.match(which.text, /2 products match “urban helmet”\. Which one is it\?/)
  assert.equal(which.card.items!.length, 2)
  const sand = await app.say('the second one')
  await app.press(sand)
  assert.deepEqual([app.product(HELMET_SAND).price, app.product(HELMET_SAND - 1).price], ['59.00', '64.99'])
  // Pressing the name instead of saying it asks for the same.
  const [black] = (await app.say('Put the urban helmet at $49')).card.items!
  assert.ok(black!.act.kind === 'answer')
  assert.match((await app.say(black!.act.request)).text, /Matte Black goes from \$64\.99 to \$49/)
  // Left unanswered, nothing of it goes into the next request.
  await app.say('Put the urban helmet at $59')
  assert.match((await app.say('make the Commuter Max $20 cheaper')).text, /from \$699 to \$679/)
  // A size was asked for, and the next request is about something else: it is not held against those sizes.
  assert.match((await app.say('Set the price of the Weave Wool Rug to $299')).text, /Which size/)
  assert.match((await app.say('make the Commuter Max $20 cheaper')).text, /from \$699 to \$679/)
  // What the answer to "Which one is it?" would leave behind is said first.
  for (const [said, say] of [
    ['Put the urban helmet at $59 until Friday', /can’t work out “until Friday”/], ['Hide the urban helmet from Amazon', /only hide it from your web store/], ['Hide the urban helmet until Monday', /can’t set an end or a start/],
    ['Move 10 urban helmets to Bondi as soon as they arrive', /can’t wait for “as soon as they arrive”/], ['take 3 urban helmets off because of a party', /“a party” isn’t one of the reasons/], ['take 3 Glide 350 off because of a party', /“a party” isn’t one of the reasons/],
  ] as const) assert.match((await app.say(said)).text, say, said)
  // "Daily" is in its name, and no chart by day.
  assert.match((await app.say('Hide Daily Greens')).text, /2 products match “Daily Greens”/)
  assert.match((await app.say('How many Daily NAD+ do we have?')).text, /units of Daily NAD\+ in stock/)
  // Of two of one name, the one in the store that was said.
  assert.match((await app.say('Hide the Daily Greens from Daybloom')).text, /^Daily Greens Daybloom will be hidden/)
  // "Yes" is the one that was offered.
  assert.match((await app.say('put the boltline glide 350 scoter at 429')).text, /Did you mean Boltline Glide 350 Electric Scooter\?/)
  assert.match((await app.say('yes')).text, /Glide 350 Electric Scooter goes from \$449 to \$429/)
  // "No" is another one, and "never mind" none.
  await app.say('put the boltline glide 350 scoter at 429')
  assert.match((await app.say('no')).text, /What is it called, then\?/)
  await app.say('put the boltline glide 350 scoter at 429')
  assert.match((await app.say('never mind')).text, /Nothing was changed/)
})

test('hidden, shown again and unpublished: what shoppers see, and nothing else of the product', async () => {
  const app = await open()
  assert.match((await app.say('Hide the Men’s Canyon Hiking Boot in size 8 from the store')).text, /only hide .* as a whole, with all its 5 versions/)
  assert.match((await app.say('Hide the Organic Cotton Tee in black')).text, /only hide .* as a whole, with all its 15 versions/)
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
  // Texas never kept it, and is none of its places again.
  assert.deepEqual(app.stock(GLIDE), start)
  // Too many, a place that is not there, no place said.
  assert.match((await app.say('Move 500 Glide 350 from Florida to Texas')).text, /has 154 of .* so I can’t move 500/)
  assert.match((await app.say('Move 10 Glide 350 to Mars')).text, /don’t know a place called “Mars”/)
  assert.match((await app.say('Move 10 Glide 350 to Texas')).text, /go from Main Warehouse - FL to Retail Hub - TX\. You didn’t say from where/)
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
  // Goods can still come in, and a count cannot be written over what is waiting.
  assert.match((await app.say('add 5 Glide 350 in Bondi, correction')).text, /“Correction” doesn’t fit here while a request for it waits/)
  assert.match((await app.say('customer return')).text, /5 units .* are added at Bondi Junction/)
  // Whoever may approve hears that somebody has asked already.
  app.rbac.currentUserId = 'user-1'
  assert.match((await app.say('take 1 Glide 350 off in Bondi, damaged')).text, /Cara Counter asked to take 3 off at Bondi Junction, and that still waits for approval/)
  app.rbac.currentUserId = 'user-test'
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
