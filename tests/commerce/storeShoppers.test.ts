// Who bought from a web store is in Contacts (src/stores/useContacts.ts recordStoreOrder): a checkout
// order makes its shopper's contact or adds to the one with that email, and an order that goes away
// (another account, a reset) takes back what it added.
// The stores import each other with '@/', so the resolve hook is registered first.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'
import { setMaxListeners } from 'node:events'

register('../support/appImports.mjs', import.meta.url)

const memory = new Map<string, string>()
const window = new EventTarget()
setMaxListeners(0, window)
Object.assign(globalThis, {
  localStorage: {
    getItem: (key: string) => memory.get(key) ?? null,
    setItem: (key: string, value: string) => { memory.set(key, String(value)) },
    removeItem: (key: string) => { memory.delete(key) },
    key: (index: number) => [...memory.keys()][index] ?? null,
    get length() { return memory.size },
    clear: () => memory.clear(),
  },
  window,
})

const { createPinia, setActivePinia } = await import('pinia')
const { useCommerceStore } = await import('@/stores/useCommerce')
const { useContactsStore } = await import('@/stores/useContacts')
const { useAccountsStore } = await import('@/stores/useAccounts')

function openTab() {
  setActivePinia(createPinia())
  const contacts = useContactsStore()
  const withEmail = (email: string) => contacts.contacts.filter((c) => c.email.toLowerCase() === email.toLowerCase())
  return { commerce: useCommerceStore(), contacts, withEmail }
}

function checkoutOrder(id: number, customer: { name: string; email: string; newsletter?: true }, total = '81.87', date = '2026-12-22') {
  return {
    id, orderNumber: `#${id}`, date, channelId: 'daybloom-demo', salesChannel: 'Daybloom (demo)',
    customer: { ...customer, address: { line1: '200 Market Street', city: 'San Francisco', region: 'CA', postalCode: '94105', country: 'United States' } },
    lineItems: [{ product: 'Clear Focus', sku: 'DB-1', qty: 1, price: total }],
    shipping: '0.00', total, currency: 'USD',
    payment: { provider: 'maropay' as const, paymentId: `pay_${id}`, paymentStatus: 'Paid' as const, paymentMethod: 'Visa •••• 4242' },
    timeline: [],
  }
}
/** Lets the store's watcher save to the browser. */
const settle = () => new Promise((resolve) => setTimeout(resolve, 10))
const SHOPPER = { name: 'Ava Brown', email: 'brett@example.com' }

test('a first order makes the shopper a contact, and a second adds to it', () => {
  const { commerce, contacts, withEmail } = openTab()
  const before = contacts.contacts.length
  commerce.createCheckoutOrder(checkoutOrder(900001, SHOPPER))
  const [made] = withEmail(SHOPPER.email)
  assert.deepEqual(
    [made?.firstName, made?.lastName, made?.location, made?.orders, made?.revenue, made?.createdAt, made?.lastActive],
    ['Ava', 'Brown', 'San Francisco, CA', 1, '81.87', '2026-12-22', '2026-12-22'],
  )
  assert.equal(contacts.contacts[0]!.id, made!.id, 'the newest contact is first in the list')

  commerce.createCheckoutOrder(checkoutOrder(900001, SHOPPER))
  assert.equal(withEmail(SHOPPER.email)[0]!.orders, 1, 'the same order is counted once')

  commerce.createCheckoutOrder(checkoutOrder(900002, { ...SHOPPER, email: 'Brett@Example.com' }, '18.13', '2026-12-23'))
  assert.equal(contacts.contacts.length, before + 1)
  const [again] = withEmail(SHOPPER.email)
  assert.deepEqual([again!.orders, again!.revenue, again!.lastActive], [2, '100.00', '2026-12-23'])
})

test('only the news and offers box subscribes a shopper', () => {
  const { commerce, withEmail } = openTab()
  commerce.createCheckoutOrder(checkoutOrder(900001, SHOPPER))
  assert.equal(withEmail(SHOPPER.email)[0]!.status, 'Unsubscribed')
  commerce.createCheckoutOrder(checkoutOrder(900002, { ...SHOPPER, newsletter: true }))
  assert.equal(withEmail(SHOPPER.email)[0]!.status, 'Subscribed')
  commerce.createCheckoutOrder(checkoutOrder(900003, SHOPPER))
  assert.equal(withEmail(SHOPPER.email)[0]!.status, 'Subscribed', 'an unticked box later takes nothing away')
})

test('orders that go away take back what they added, and can come again', () => {
  const { commerce, contacts, withEmail } = openTab()
  const before = contacts.contacts.length
  const known = contacts.contacts.find((c) => c.orders > 0 && c.email)!
  const [orders, revenue] = [known.orders, known.revenue]
  const input = [checkoutOrder(900001, SHOPPER), checkoutOrder(900002, SHOPPER), checkoutOrder(900003, { name: 'Someone', email: known.email }, '10.00')]

  for (let round = 0; round < 2; round++) {
    for (const order of input) commerce.createCheckoutOrder(order)
    assert.equal(withEmail(SHOPPER.email)[0]!.orders, 2)
    assert.equal(contacts.getContactById(known.id)!.orders, orders + 1)
    for (const order of input) commerce.clearPaymentSummary(order.id)
    assert.equal(withEmail(SHOPPER.email).length, 0)
    assert.deepEqual([contacts.getContactById(known.id)!.orders, contacts.getContactById(known.id)!.revenue], [orders, revenue])
    assert.equal(contacts.contacts.length, before)
  }
})

test('orders that come back newest first leave the contact as the first order made it', () => {
  const { commerce, withEmail } = openTab()
  commerce.createCheckoutOrder(checkoutOrder(900002, { name: 'A. Brown', email: 'Brett@Example.com', newsletter: true }, '18.13', '2026-12-23'))
  commerce.createCheckoutOrder(checkoutOrder(900001, SHOPPER))
  const [c] = withEmail(SHOPPER.email)
  assert.deepEqual(
    [c!.firstName, c!.email, c!.createdAt, c!.lastActive, c!.orders, c!.revenue, c!.status],
    ['Ava', 'brett@example.com', '2026-12-22', '2026-12-23', 2, '100.00', 'Subscribed'],
  )
})

test('a loyalty member who buys online and at a register is counted once, after a reload too', async () => {
  memory.clear()
  const order = checkoutOrder(900001, { name: 'Hannah Cole', email: 'hannah.cole@example.com' }, '100.00')
  const member = (tab: ReturnType<typeof openTab>) => tab.withEmail(order.customer.email)[0]!
  let tab = openTab()
  const [id, orders, revenue] = [member(tab).id, member(tab).orders, parseFloat(member(tab).revenue)]

  tab.commerce.createCheckoutOrder(order)
  tab.contacts.recordLoyaltyPurchase(id, 50)
  assert.deepEqual([member(tab).orders, member(tab).revenue], [orders + 2, (revenue + 150).toFixed(2)])
  await settle()

  for (let reload = 0; reload < 2; reload++) {
    tab = openTab()
    assert.deepEqual([member(tab).orders, member(tab).revenue], [orders + 1, (revenue + 50).toFixed(2)], 'only the register sale is kept')
    tab.commerce.createCheckoutOrder(order)
    assert.deepEqual([member(tab).orders, member(tab).revenue], [orders + 2, (revenue + 150).toFixed(2)])
    tab.contacts.updateContact(id, { phone: `+61 400 000 00${reload}` })
    await settle()
  }
  assert.equal(tab.contacts.contacts.filter((c) => c.id === id).length, 1)
  memory.clear()
})

test('switching account takes the store orders along and leaves the members as they were', () => {
  memory.clear()
  const { commerce, contacts, withEmail } = openTab()
  const accounts = useAccountsStore()
  const member = () => withEmail('hannah.cole@example.com')[0]!
  const [home, orders, revenue, count] = [accounts.activeId, member().orders, member().revenue, contacts.contacts.length]
  const input = [checkoutOrder(900001, { name: 'Hannah Cole', email: 'hannah.cole@example.com' }), checkoutOrder(900002, SHOPPER)]
  for (const order of input) commerce.createCheckoutOrder(order)

  // As Maropay does it: the account changes, then its orders go and the other account's come.
  accounts.switchTo('2000291')
  for (const order of input) commerce.clearPaymentSummary(order.id)
  assert.deepEqual([member().orders, member().revenue, withEmail(SHOPPER.email).length, contacts.contacts.length], [orders, revenue, 0, count])

  accounts.switchTo(home)
  for (const order of input) commerce.createCheckoutOrder(order)
  assert.deepEqual([member().orders, withEmail(SHOPPER.email)[0]!.orders, contacts.contacts.length], [orders + 1, 1, count + 1])
  memory.clear()
})
