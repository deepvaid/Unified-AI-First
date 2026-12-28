// Draft orders as the app runs them (src/composables/useDaVinciDrafts.ts): who it is for, at which price, that nothing is
// saved before the button is pressed, and what Undo leaves alone. And what goes for every job here: a reload, a word that
// is no product, a card that waits, and an account with nothing to count.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { GLIDE, as, memory, nextTick, open } from './shopApp.ts'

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
  // The same product twice is one line, and what was settled stays settled while a later one is asked about.
  assert.match((await app.say('Make a draft order for Northside Tire with 2 cabin air filters, 1 cabin air filter and 1 oil filter')).text, /items match “oil filter”/)
  assert.match((await app.say('the cartridge one')).text, /4 items, /)
  assert.match((await app.say('Make a draft order for Northside Tire with 1 Glide 350')).text, /can’t find “Glide 350” at Torqline/)
  assert.match((await app.say('Make a draft order for olivia.murphy4@gmail.com with 1 brass bell and 1 cabin air filter')).text, /sold by different stores/)
  as(app, 'role-mcc-stock-counter')
  assert.match((await app.say('Make a draft order for Northside Tire')).text, /can’t see orders/)
})

test('a draft stays with the person it was made for, and keeps what was put in it since', async () => {
  const app = await open()
  // Two people buy for Northside Tire & Brake: the one who was named stays, through a question and a change.
  await app.say('Make a draft order for Avery Keene')
  const card = await app.say('2 cabin air filters')
  assert.match(card.card.subtitle!, /^Avery Keene · avery/)
  const free = await app.say('free shipping')
  assert.match(free.card.subtitle!, /^Avery Keene · avery/)
  await app.press(free)
  const [draft] = app.commerce.draftOrders
  assert.deepEqual([draft!.customer, draft!.phone, draft!.shippingMethod], ['Avery Keene', '', 'Free'], 'and nobody else’s phone number')
  // The business is on the draft, so it is found by that name too.
  assert.equal(app.trade.companyById(draft!.companyId!)?.name, 'Northside Tire & Brake')
  // A note since: Undo leaves it alone.
  app.commerce.updateDraftOrder(draft!.id, { ...JSON.parse(JSON.stringify(draft)), notes: 'Gate code 4471' })
  assert.match((await app.press(free, 'undo'))!.title, /has changed since/)
  assert.equal(app.commerce.draftOrders[0]!.notes, 'Gate code 4471')
})

test('a number given out again is another draft, and a shop of a business is its own', async () => {
  const app = await open()
  const said = 'Make a draft order for olivia.murphy4@gmail.com with 2 brass bells'
  const first = await app.say(said)
  await app.press(first)
  app.commerce.convertDraftToOrder(app.commerce.draftOrders[0]!.id)
  await app.press(await app.say(said))
  await app.press(first, 'undo')
  assert.equal(first.card.result, 'The draft is gone already.')
  assert.equal(app.commerce.draftOrders.filter(({ madeOn }) => madeOn).length, 1, 'the second one stays')

  const parent = app.trade.companies.find(({ name }) => name === 'Northside Tire & Brake')!
  const shop = app.trade.addShop(parent, 'Northside Newark', { line1: '10 Mill Street', city: 'Newark', region: 'OH', postalCode: '43055', country: 'United States' } as never, '')!
  await app.press(await app.say('Make a draft order for Northside Newark with 2 cabin air filters'))
  assert.equal(app.commerce.convertDraftToOrder(app.commerce.draftOrders[0]!.id)!.companyId, shop.id)
})

test('the same as last time: all of it, and what is not sold any more is said', async () => {
  const app = await open()
  const olivia = 'olivia.murphy4@gmail.com'
  const tee = app.product(3001)
  const black = tee.detail!.variantsList.find(({ title }) => title === 'Black / M')!
  await app.press(await app.say(`Make a draft order for ${olivia} with 2 ${tee.name} Black M`))
  app.commerce.convertDraftToOrder(app.commerce.draftOrders[0]!.id)
  const again = await app.say(`Make a draft order for ${olivia} with the same as last time plus 1 Canvas Market Tote`)
  assert.deepEqual(again.card.products!.map(({ name, qty, sku }) => [name, qty, sku ?? '']), [[tee.name, 2, black.sku], ['Canvas Market Tote', 1, '']])
  assert.match(again.text, /It is the same as their order of .*, with more\./)
  await app.press(again)
  app.commerce.convertDraftToOrder(app.commerce.draftOrders[0]!.id)
  app.commerce.products = app.commerce.products.filter(({ id }) => id !== tee.id)
  assert.match((await app.say(`Make a draft order for ${olivia} with the same as last time`)).text, /Organic Cotton Tee.* is not sold any more, so it is left out/)
})

test('what a draft cannot hold is said, and its total is the one that is saved', async () => {
  const app = await open()
  const each = await app.say('Make a draft order for Northside Tire with 4 cabin air filters at $15 each')
  assert.match(each.text, /Not in it: “\$15 each”\. A draft has the usual prices/)
  assert.match((await app.say('Make a draft order for Northside Tire with 12,000 cabin air filters')).text, /12,000 of Cabin Air Filter is more than one draft holds/)
  assert.match((await app.say('Make a draft order for Northside Tire with 1.5 cabin air filters')).text, /can’t work out “1\.5 Cabin Air Filter”/)
  assert.match((await app.say('Make a draft order for Northside Tire with 200 cabin air filters')).text, /There is not enough in stock: \d+ of Cabin Air Filter\./)
  const cents = await app.say('Make a draft order for olivia.murphy4@gmail.com with 5 “Halocap Urban Helmet - Matte Black”, 10% off')
  await app.press(cents)
  assert.equal(cents.card.total, `$${app.commerce.draftOrders[0]!.total}`)
  // Another number, and one thing less.
  await app.say('Make a draft order for Northside Tire with 4 cabin air filters')
  assert.equal((await app.say('make it 6')).card.products![0]!.qty, 6)
  // Said with the question, which it would be lost behind.
  assert.match((await app.say('Make a draft order for Northside Tire with 2 oil filters at $5 each')).text, /^Not in it: “\$5 each”\. .* Which one is it\?$/)
  // Left unanswered, nothing of it goes into the next one.
  assert.match((await app.say('Make a draft order for Northside Tire with 2 oil filters, express shipping')).text, /Which one is it/)
  const next = await app.say('Make a draft order for olivia.murphy4@gmail.com with 2 brass bells')
  assert.ok(next.card.rows!.some(({ value }) => /^Standard/.test(value)), JSON.stringify(next.card.rows))
})

test('the advisor puts a request in other words, and never an amount of its own', async (t) => {
  const app = await open()
  const offline = globalThis.fetch
  t.after(() => { globalThis.fetch = offline })
  const writes = (request: string) => { globalThis.fetch = (async () => new Response(JSON.stringify({ reply: 'Noted.', speech: 'Noted.', request }), { status: 200, headers: { 'Content-Type': 'application/json' } })) as typeof fetch }
  writes('Lower the price of the Glide 350 by 10%')
  assert.match((await app.say('could you make the glide thing somewhat cheaper for people')).text, /Glide 350 Electric Scooter costs \$449\. What should it cost\?/)
  writes('Put the Glide 350 at $429')
  assert.match((await app.say('el glide a 429 dólares por favor')).text, /goes from \$449 to \$429/)
  // Another product, or a place, that nobody named: their own words are looked up, or it is asked.
  writes('Move 12 units of Village Tyre Sealant from Florida to Bondi')
  assert.match((await app.say('bondi could use some more brass bells from florida, say a dozen')).text, /^12 units of Village Brass Handlebar Bell go from Main Warehouse - FL to Bondi Junction/)
  writes('Take 3 units of the Village Tyre Sealant off the stock in Bondi, damaged')
  assert.match((await app.say('las campanas en bondi, 3 se rompieron')).text, /^Do you mean Village Tyre Sealant 250ml\?$/)
  assert.match((await app.say('no')).text, /What is it called, then\?/)
  writes('Move 10 Glide 350 from Chadstone to Bondi')
  assert.match((await app.say('get ten more of the glide over to bondi')).text, /from Main Warehouse - FL to Bondi Junction\. You didn’t say from where/)
  writes('Make a draft order for Northside Tire with 4 cabin air filters')
  assert.match((await app.say('write up another four cabin filters for that tyre shop')).text, /^Who is it for\?/)
  // An example out of its instructions, and a claim about something that was not done.
  writes('Create a coupon for 20% off until December 31')
  assert.match((await app.say('offer the glide to our best ones, will you')).text, /How much/)
  globalThis.fetch = (async () => new Response(JSON.stringify({ reply: 'I have lowered the price of everything.', speech: 'Done.', request: 'Sprinkle some magic on it' }), { status: 200 })) as typeof fetch
  assert.match((await app.say('sprinkle some magic on it all')).text, /^I’m not sure what to do with that/)
  // It can only be a price, and more is in the name than a name: the app says so itself when the advisor has no better words.
  writes('')
  assert.match((await app.say('put the glide 350 for each of them at $429')).text, /can’t work out “glide 350 for each of them”/)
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
