// "Mark order 128874 as shipped" as the app runs it (src/composables/useDaVinciJobs.ts): what the card says, that nothing
// changes before its button is pressed, what the order says afterwards, and that Undo brings back exactly what was there.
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

const { createApp } = await import('vue')
const { createPinia } = await import('pinia')
const { default: router } = await import('@/router')
const { useCommerceStore } = await import('@/stores/useCommerce')
const { useCopilotStore } = await import('@/stores/useCopilot')
const { useRbacStore } = await import('@/stores/useRbac')
const { useAccountsStore } = await import('@/stores/useAccounts')
const { useDemoStores } = await import('@/stores/useDemoStores')
const { usePlgStore } = await import('@/stores/usePlg')
const { useDaVinciJobs } = await import('@/composables/useDaVinciJobs')
const { useDaVinciToday } = await import('@/composables/useDaVinciToday')
const { jobAsked } = await import('../../src/davinci/jobs/ask.ts')

async function open(account = '2000290') {
  memory.clear()
  const app = createApp({})
  app.use(createPinia()).use(router)
  await router.push({ name: 'SalesOrders', params: { accountId: account } })
  return app.runWithContext(() => {
    const jobs = useDaVinciJobs()
    const commerce = useCommerceStore()
    const copilot = useCopilotStore()
    const ask = (said: string) => {
      const job = jobAsked(said, new Date())
      assert.ok(job && job.job !== 'today', said)
      return jobs.prepare(job, said)
    }
    const cardOf = (answer: ReturnType<typeof ask>) => {
      const card = answer.cards[0]
      assert.equal(card?.type, 'job', answer.reply)
      return (card as { props: import('../../src/davinci/jobs/card.ts').JobCardProps }).props
    }
    /** An answer as it stands in the conversation, for "these" and "it" after it. */
    const showInChat = (answer: ReturnType<typeof ask>) => {
      copilot.messages.push({ id: `a${copilot.messages.length}`, role: 'assistant', text: answer.reply, about: answer.about, componentData: [{ type: 'intentCards', props: { cards: answer.cards } }] } as never)
    }
    return { jobs, commerce, copilot, rbac: useRbacStore(), today: useDaVinciToday(), ask, cardOf, showInChat }
  })
}
type App = Awaited<ReturnType<typeof open>>
const waiting = ({ commerce }: App, count: number) => commerce.orders.filter((o) => commerce.isToSend(o) && !o.trackingNumber && !commerce.fulfillments.some((f) => f.orderId === o.id)).slice(0, count)
const bare = (number: string) => number.replace('#', '')
/** Everything an order and its fulfillment say. */
const all = ({ commerce }: App, id: number) => JSON.stringify([commerce.getOrderById(id), commerce.fulfillments.find((f) => f.orderId === id) ?? null])

test('nothing changes until the button is pressed, then the order is as the card said, and Undo brings back what was there', async () => {
  const app = await open()
  const [order] = waiting(app, 1)
  // One in the fulfillment queue, one that was completed, and one of today's.
  const queued = app.commerce.fulfillments.map((f) => app.commerce.getOrderById(f.orderId)!).filter((o) => app.commerce.fulfillStateOf(o).allowed && !app.commerce.shownFulfillmentOf(o).tracking)
  assert.ok(queued.length >= 2)
  for (const { id, orderNumber } of [order!, ...queued]) {
    const before = all(app, id)
    const card = app.cardOf(app.ask(`Mark order ${bare(orderNumber)} as shipped with FedEx, tracking FX123456789`))
    assert.equal(all(app, id), before, 'asking changes nothing')
    assert.deepEqual(card.rows, [{ label: 'Carrier', value: 'FedEx' }, { label: 'Tracking', value: 'FX123456789' }])
    assert.equal(app.jobs.confirm(card), null)
    assert.equal(card.state, 'done')
    const { status, tracking } = app.commerce.shownFulfillmentOf(app.commerce.getOrderById(id)!)
    assert.deepEqual([status, tracking?.courier, tracking?.number], ['Shipped', 'FedEx', 'FX123456789'], orderNumber)
    assert.match(app.commerce.getOrderById(id)!.timeline.at(-1)!.text, /by Da Vinci for \S/)
    assert.equal(app.jobs.confirm(card), null, 'only once')
    assert.equal(app.jobs.undo(card), null)
    assert.equal(all(app, id), before, `${orderNumber} is as it was`)
  }
})

test('an order that changed since the card was made is left alone and named, also when it got another label', async () => {
  const app = await open()
  const [first, second, third] = waiting(app, 3)
  const several = app.cardOf(app.ask(`Mark orders ${[first, second, third].map((o) => bare(o!.orderNumber)).join(', ')} as shipped`))
  app.commerce.cancelOrder(second!.id)
  Object.assign(app.commerce.getOrderById(third!.id)!, { trackingNumber: 'DHL999', courier: 'DHL', fulfillmentStage: 'Label Created' })
  app.jobs.confirm(several)
  assert.equal(app.commerce.shownFulfillmentOf(first!).status, 'Shipped')
  assert.notEqual(app.commerce.shownFulfillmentOf(app.commerce.getOrderById(third!.id)!).status, 'Shipped')
  assert.match(several.result!, new RegExp(`${second!.orderNumber} \\(cancelled\\)`))
  assert.match(several.result!, new RegExp(`${third!.orderNumber} \\(has a dhl label now\\)`, 'i'))
  assert.deepEqual(several.undo && 'orders' in several.undo && several.undo.orders, [{ orderId: first!.id, number: first!.orderNumber, tracking: app.commerce.shownFulfillmentOf(first!).tracking!.number }])
})

test('the role is asked at every step: preparing, confirming and taking back', async () => {
  const app = await open()
  const [order] = waiting(app, 1)
  const owner = app.rbac.currentUserId
  const other = app.rbac.users.find((user) => !app.rbac.effectivePermissions(user.id).has('commerce.fulfillment.manage'))!
  const card = app.cardOf(app.ask(`Mark order ${bare(order!.orderNumber)} as shipped`))
  app.rbac.currentUserId = other.id
  assert.match(app.jobs.confirm(card)!.title, /Your role can’t/)
  assert.ok(app.commerce.isToSend(order!))
  assert.match(app.ask('Mark an order as shipped').reply, /Your role can’t/)
  app.rbac.currentUserId = owner
  app.jobs.confirm(card)
  app.rbac.currentUserId = other.id
  assert.match(app.jobs.undo(card)!.title, /Your role can’t/)
  assert.equal(app.commerce.shownFulfillmentOf(order!).status, 'Shipped')
})

test('"it", "these" and "the second one" are of the answer before; "it" after several is asked about', async () => {
  const app = await open()
  const orders = waiting(app, 3)
  app.showInChat(app.ask(`Mark orders ${orders.map((o) => bare(o.orderNumber)).join(', ')} as shipped`))
  const numbers = (said: string) => { const card = app.cardOf(app.ask(said)); return card.items?.map((item) => item.title.split(' ')[0]) ?? [card.title.replace('Order ', '')] }
  assert.deepEqual(numbers('mark these as shipped'), orders.map((o) => o.orderNumber))
  assert.deepEqual(numbers('mark the first two as shipped'), orders.slice(0, 2).map((o) => o.orderNumber))
  assert.deepEqual(numbers('mark the second one as shipped'), [orders[1]!.orderNumber])
  assert.match(app.ask('mark it as shipped').reply, /I showed 3 orders. Which one/)
  assert.match(app.ask('mark both as shipped').reply, /Which 2/)
  // With nothing shown, "them" is not the order whose page happens to be open. "It" is.
  app.copilot.messages.length = 0
  await router.push({ name: 'OrderDetail', params: { accountId: '2000290', orderId: String(orders[0]!.id) } })
  Object.assign(router.currentRoute.value.params, { orderId: String(orders[0]!.id) })
  assert.match(app.ask('mark them as shipped').reply, /Which orders/)
  assert.deepEqual(numbers('mark it as shipped'), [orders[0]!.orderNumber])
})

test('what is said beside the order has to fit it', async () => {
  const app = await open()
  const [order] = waiting(app, 1)
  const number = bare(order!.orderNumber)
  assert.match(app.ask(`Mark order ${number} for Zebedee Quux as shipped`).reply, new RegExp(`is from ${order!.customer.name}, and you said “Zebedee Quux”`))
  assert.equal(app.cardOf(app.ask(`Mark ${order!.customer.name}'s order ${number} as shipped`)).title, `Order ${order!.orderNumber}`)
  assert.match(app.ask(`Mark order ${number} as shipped with Royal Mail`).reply, /I don’t have Royal Mail as a carrier/)
  const american = app.commerce.orders.find((o) => app.commerce.isToSend(o) && o.country === 'United States' && !o.trackingNumber)!
  assert.match(app.ask(`Mark order ${bare(american.orderNumber)} as shipped with Budbee`).reply, /Budbee doesn’t deliver there/)
  const half = app.ask(`ship half of order ${number}`)
  assert.match(half.reply, /only mark a whole order/)
  assert.deepEqual(half.cards, [])
})

test('customers who share a first name are not called by one full name', async () => {
  const app = await open()
  const people = new Map<string, Set<string>>()
  for (const { customer } of app.commerce.orders.filter(app.commerce.isToSend)) { const first = customer.name.split(' ')[0]!; people.set(first, (people.get(first) ?? new Set()).add(customer.name)) }
  const [first, names] = [...people].find(([, all]) => all.size > 1)!
  const { reply } = app.ask(`Mark ${first}'s order as shipped`)
  assert.match(reply, new RegExp(`customers called ${first} have`))
  for (const name of names) assert.ok(!reply.includes(name), reply)
})

test('more than ten are marked on their page', async () => {
  const app = await open()
  const card = app.cardOf(app.ask('mark all orders as shipped'))
  assert.deepEqual(card.button?.act, { kind: 'open-page', routeName: 'SalesOrders', query: { show: 'to-ship' } })
})

test('a new trial has nothing of the demo company waiting, tickets included', async () => {
  await open()
  const id = usePlgStore().createTrialAccount({ firstName: '', lastName: '', email: 'sam@example.com', companyName: 'Birch Supply', ownerName: null })
  useAccountsStore().switchTo(id)
  useDemoStores().createTrialStore(id, 'Birch Supply')
  await router.push({ name: 'SalesOrders', params: { accountId: id } })
  assert.deepEqual(useDaVinciToday().rows.value, [])
})

test('what was said about the parcel stays: in the buttons under a question, and when the waiting card is asked for again', async () => {
  const app = await open()
  const [first, second] = waiting(app, 2)
  const [a, b] = [bare(first!.orderNumber), bare(second!.orderNumber)]
  const chips = (said: string) => app.ask(said).quickReplies?.map(({ value }) => value) ?? []
  assert.ok(chips(`Mark order ${a} as shipped tomorrow with DHL, tracking 555566667777`).every((value) => /with DHL, tracking 555566667777$/.test(value)))
  assert.deepEqual(chips(`Mark order ${a} as shipped with Royal Mail, tracking 555566667777`)[0], `Mark order #${a} as shipped with UPS, tracking 555566667777`)
  const both = app.ask(`Mark orders ${a}, ${b} as shipped with FedEx`)
  app.showInChat(both)
  const parcels = (said: string) => { const answer = app.ask(said); app.showInChat(answer); const act = app.cardOf(answer).button!.act; return act.kind === 'ship-orders' ? act.orders.map(({ number, parcel }) => `${bare(number)} ${parcel.carrier}`) : [] }
  assert.deepEqual(parcels(`mark them but not ${b} as shipped`), [`${a} FedEx`])
  assert.deepEqual(parcels(`Mark order ${a} as shipped, tracking 555566667777`), [`${a} FedEx`])
  assert.deepEqual(parcels(`Mark order ${a} as shipped with DHL`), [`${a} DHL`])
})

test('"cancel that" under a waiting card drops the card and leaves the order alone; "yes" changes nothing', async () => {
  const app = await open()
  const [order] = waiting(app, 1)
  const answer = app.ask(`Mark order ${bare(order!.orderNumber)} as shipped`)
  app.showInChat(answer)
  const card = app.copilot.messages.at(-1)!.componentData![0]!.props as { cards: Array<{ props: { state: string } }> }
  const before = all(app, order!.id)
  const yes = app.jobs.answerAtCard('yes')!()
  assert.match(yes.reply, /Press Mark as shipped on the card/)
  app.showInChat(yes) // still about the same card
  assert.match(app.jobs.answerAtCard('do it')!().reply, /Press Mark as shipped/)
  assert.match(app.jobs.answerAtCard('cancel that')!().reply, /Nothing was changed/)
  assert.equal(card.cards[0]!.props.state, 'closed')
  assert.equal(all(app, order!.id), before)
  // Something else was talked about since: "yes" is not about the card.
  app.copilot.messages.push({ id: 'x', role: 'assistant', text: 'Revenue is up.' } as never)
  assert.equal(app.jobs.answerAtCard('yes'), null)
})

test('an answer to "Which one is it?" never leaves the list', async () => {
  const app = await open()
  const list = waiting(app, 9).slice(-2) // not the shop's newest
  app.showInChat(app.ask(`Mark orders ${list.map((o) => bare(o.orderNumber)).join(', ')} as shipped`))
  assert.match(app.ask('ship the last one').reply, /the newest of them, or the one at the end/i)
  assert.equal(app.cardOf(app.ask('mark the newest one as shipped')).title, `Order ${list[0]!.orderNumber}`)
  // Asked which order a tracking number is for: the carrier of the card stays with it.
  app.showInChat(app.ask(`Mark orders ${list.map((o) => bare(o.orderNumber)).join(', ')} as shipped with FedEx`))
  const question = app.ask('Mark these as shipped, tracking 555566667777')
  assert.match(question.reply, /Which order is 555566667777 for/)
  assert.ok(question.quickReplies!.every(({ value }) => /with FedEx, tracking 555566667777$/.test(value)), JSON.stringify(question.quickReplies))
  assert.match(question.pending!.context.said!, /with FedEx, tracking 555566667777/)
})

test('who is left out is not offered, and is named', async () => {
  const app = await open()
  const byName = new Map<string, string[]>()
  for (const order of app.commerce.orders.filter(app.commerce.isToSend)) byName.set(order.customer.email, [...(byName.get(order.customer.email) ?? []), order.orderNumber])
  const [email, [one, other]] = [...byName].find(([, numbers]) => numbers.length === 2)!
  const name = app.commerce.orders.find((o) => o.customer.email === email)!.customer.name
  const answer = app.ask(`Mark ${name}'s orders as shipped except ${bare(one!)}`)
  assert.equal(app.cardOf(answer).title, `Order ${other}`)
  assert.match(answer.reply, new RegExp(`Not marked: ${one}`))
})

test('a newer card for the same orders takes the place of the older one', async () => {
  const app = await open()
  const [first, second] = waiting(app, 2)
  const older = app.ask(`Mark orders ${bare(first!.orderNumber)}, ${bare(second!.orderNumber)} as shipped`)
  app.showInChat(older)
  app.showInChat(app.ask(`Mark order ${bare(first!.orderNumber)} as shipped with DHL`))
  const cards = app.copilot.messages.flatMap((m) => (m.componentData?.[0]?.props as { cards: Array<{ props: { state: string } }> }).cards.map(({ props }) => props.state))
  assert.deepEqual(cards, ['closed', 'open'])
})

test('a name beside a number is checked word by word, one order named twice is one, and what waits for approval is said', async () => {
  const app = await open()
  const [order] = waiting(app, 1)
  const part = order!.customer.name.slice(1, 4)
  assert.match(app.ask(`Mark order ${bare(order!.orderNumber)} for ${part} as shipped`).reply, /Which order do you mean/)
  const queued = app.commerce.fulfillments.find((f) => f.id === 1)!
  assert.equal(app.cardOf(app.ask(`Mark FF-0001 and ${bare(queued.orderNumber)} as shipped`)).title, `Order ${queued.orderNumber}`)
  const unapproved = app.commerce.orders.find((o) => o.fulfillmentStatus === 'Unapproved' && app.commerce.isToSend(o) && o.status !== 'On Hold')
  if (unapproved) assert.match(app.ask(`Mark order ${bare(unapproved.orderNumber)} as shipped`).reply, /waits for approval/)
})

test('Undo takes back its own shipment only, and "cancel the coupon" finds the coupon', async () => {
  const app = await open()
  const [order, second] = waiting(app, 2)
  const card = app.cardOf(app.ask(`Mark order ${bare(order!.orderNumber)} as shipped with UPS, tracking 1Z999AA10123456784`))
  app.jobs.confirm(card)
  app.commerce.takeBackShipment(order!.id)
  app.commerce.markOrderFulfilled(order!.id, { carrier: 'DHL', service: 'Standard', trackingNumber: 'DHL5550001234' })
  assert.match(app.jobs.undo(card)!.title, /stays shipped/)
  assert.equal(app.commerce.shownFulfillmentOf(order!).tracking?.number, 'DHL5550001234')

  const coupon = app.ask('Create a 10% coupon')
  const shipment = app.ask(`Mark order ${bare(second!.orderNumber)} as shipped`)
  app.showInChat(coupon)
  app.showInChat(shipment)
  app.jobs.answerAtCard('cancel the coupon')!()
  const states = app.copilot.messages.flatMap((m) => (m.componentData?.[0]?.props as { cards: Array<{ props: { state: string } }> }).cards.map(({ props }) => props.state))
  assert.deepEqual(states, ['closed', 'open'])
})

test('a customer named beside several orders has to fit each of them', async () => {
  const app = await open()
  const [first] = waiting(app, 1)
  const other = waiting(app, 9).find((o) => o.customer.name !== first!.customer.name)!
  assert.match(app.ask(`Mark ${first!.customer.name}'s orders ${bare(first!.orderNumber)} and ${bare(other.orderNumber)} as shipped`).reply, new RegExp(`Order ${other.orderNumber} is from`))
})

