// What Da Vinci says in an account someone has just signed up for: its own records, never the demo company's.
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
Object.assign(globalThis, { localStorage, sessionStorage: localStorage, window: Object.assign(new EventTarget(), { localStorage, sessionStorage: localStorage }) })

const { createApp, nextTick } = await import('vue')
const { createPinia } = await import('pinia')
const { default: router } = await import('@/router')
const { useAccountsStore } = await import('@/stores/useAccounts')
const { useCommerceStore } = await import('@/stores/useCommerce')
const { useContactsStore } = await import('@/stores/useContacts')
const { useDemoStores } = await import('@/stores/useDemoStores')
const { usePlgStore } = await import('@/stores/usePlg')
const { useAccountRecords } = await import('@/composables/useAccountRecords')
const { useDaVinciContext } = await import('@/composables/useDaVinciContext')
const { useDaVinciIntents } = await import('@/composables/useDaVinciIntents')

/** Da Vinci in an account: the demo company's (`2000290`), or one signed up for as `useEnterWorkspace` leaves it. */
async function openIn(account: 'demo' | 'new') {
  memory.clear()
  const app = createApp({})
  app.use(createPinia()).use(router)
  let id = '2000290'
  if (account === 'new') {
    id = usePlgStore().createTrialAccount({ firstName: '', lastName: '', email: 'sam@example.com', companyName: 'Birch Supply', ownerName: null })
    useAccountsStore().switchTo(id)
    useDemoStores().createTrialStore(id, 'Birch Supply')
  }
  await router.push({ name: 'SalesOrders', params: { accountId: id } })
  await nextTick()
  return app.runWithContext(() => {
    const intents = useDaVinciIntents()
    const { orders, products } = useAccountRecords(id)
    return {
      id, intents, job: (text: string) => intents.doJob(text), facts: useDaVinciContext().contextBlock, commerce: useCommerceStore(),
      holds: { orders: orders.value.length, products: products.value.length },
    }
  })
}
/** An order like the demo company's first, made today in the account with this number. */
function sell(commerce: ReturnType<typeof useCommerceStore>, accountId: string, total: string) {
  const today = new Date()
  const date = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  commerce.orders.unshift({ ...commerce.orders[0]!, id: 990001, orderNumber: '#BIRCH-1', total, date, accountId, channelId: undefined, status: 'Completed', paymentStatus: 'Paid' })
}

const DEMO = /Boltline|Halocap|Northlane|Olivia|\$123,|38,1\d\d|Cyber Monday|VIP/

test('a new account has none of the demo company’s records, and Da Vinci says so', async () => {
  const { intents, job, holds, facts } = await openIn('new')
  assert.equal(holds.orders, 0)
  for (const question of ['How’s revenue this week?', 'How many orders did we get today?', 'Revenue last month', 'How much did we spend on ads this month?', 'What was our profit last month?', 'How much did we refund last month?']) {
    const answer = intents.handle(question)
    assert.match(answer.reply, /no orders in this account yet/i, question)
    assert.deepEqual(answer.cards, [], question)
    if (!holds.products) assert.ok(!answer.quickReplies?.some(({ value }) => /product|revenue/i.test(value)), question)
    assert.doesNotMatch(answer.speech ?? '', /\$\d/, question)
  }
  for (const request of ['Where is order 128785?', 'Show me Olivia Murphy’s orders', 'Where is my latest order?', 'Refund order 128785', 'Refund an order', 'Cancel order 128785']) {
    const answer = job(request)
    assert.match(answer.reply, /no orders in this account yet/i, request)
    assert.deepEqual(answer.cards, [], request)
  }
  assert.match(facts.value, /Orders: none yet/)
  assert.match(facts.value, /are samples\. Never give their names or figures/)
  assert.doesNotMatch(facts.value, DEMO)
})

test('stock, descriptions and segments are the new account’s own', async () => {
  const { intents, job, holds } = await openIn('new')
  const stock = job('Which products are running low?')
  assert.doesNotMatch(JSON.stringify(stock), DEMO)
  if (!holds.products) assert.match(stock.reply, /no products in this account yet/i)
  assert.doesNotMatch(JSON.stringify(intents.handle('Draft a product description')), DEMO)
  const segment = intents.handle('Create a segment of customers who spent over $700')
  assert.match(segment.reply, /No contact matches it yet/)
  assert.equal(segment.cards[0]?.type === 'segment' && segment.cards[0].props.estimatedSize, 0)
})

test('a segment of a new account is counted from its contacts, and saved as its own', async () => {
  const { intents } = await openIn('new')
  const contacts = useContactsStore()
  for (const name of ['ann', 'ben', 'cal']) contacts.addContact({ firstName: name, email: `${name}@oak.example`, status: 'Subscribed', optedInEmail: true })
  const size = (question: string) => {
    const [card] = intents.handle(question).cards
    return card?.type === 'segment' ? card.props.estimatedSize : null
  }
  assert.equal(size('Create a segment of customers who spent over $700'), 0)
  assert.equal(size('Create a segment of people with a gmail address'), 0)
  assert.equal(size('Create a segment of people who joined in the last 30 days'), 3)

  // The demo company has a "Repeat Buyers" sample of 5,621 contacts: it is not this account's.
  const before = contacts.segments.length
  const [card] = intents.handle('Create a segment of repeat customers').cards
  assert.ok(card?.type === 'segment')
  const saved = await intents.performCardAction(card, 'save')
  assert.match(saved?.title ?? '', /created/)
  assert.equal(contacts.segments.length, before + 1)
  assert.equal(contacts.segments.find(({ id }) => id === card.props.savedSegmentId)?.count, 0)
  // Asked for again, it is there already.
  assert.match(intents.handle('Create a segment of repeat customers').reply, /You already have this one/)
})

test('what a new account sells is counted, and nothing else', async () => {
  const { id, intents, facts, commerce } = await openIn('new')
  sell(commerce, id, '42.50')
  await nextTick()
  const revenue = intents.handle('Revenue today')
  assert.match(revenue.reply, /\$43 across 1 order\b/)
  assert.match(intents.handle('What was our profit this month?').reply, /can’t work that out for this account yet\. So far it has 1 order, worth \$42\.50/)
  assert.match(intents.handle('Compare revenue this month and last month').reply, /Last month there were no orders\./)
  assert.match(intents.handle('What was the best sales day last month?').reply, /^There were no orders last month/)
  assert.match(intents.handle('Average revenue per day in the last 30 days').reply, /\$1\.42 a day/)
  assert.match(intents.noCharts().reply, /Ask me for revenue over any dates/)
  assert.match(facts.value, /across 1 orders/)
  assert.doesNotMatch(facts.value, /38,/)
})

test('the demo company still gets its own figures', async () => {
  const { intents, job, holds, facts } = await openIn('demo')
  assert.ok(holds.orders > 30_000)
  assert.match(intents.handle('How’s revenue this week?').reply, /Revenue is .* across \d+ orders/)
  assert.match(job('Which products are running low?').reply, /products are running low/)
  assert.match(facts.value, /Top sellers \(30 days\): /)
  assert.match(facts.value, /segments incl\. /)
  assert.doesNotMatch(facts.value, /samples/)
})

test('a sale in a new account is in none of the demo company’s figures', async () => {
  const { intents, commerce } = await openIn('demo')
  const other = usePlgStore().createTrialAccount({ firstName: '', lastName: '', email: 'sam@example.com', companyName: 'Birch Supply', ownerName: null })
  useAccountsStore().switchTo('2000290')
  sell(commerce, other, '5000.00')
  await nextTick()
  const gross = /Revenue today \([^)]*\) is (\$[\d,]+)/.exec(intents.handle('Revenue today').reply)?.[1]
  assert.ok(gross, intents.handle('Revenue today').reply)
  assert.ok(intents.handle('Net revenue today').reply.includes(`${gross} in sales`), intents.handle('Net revenue today').reply)
})
