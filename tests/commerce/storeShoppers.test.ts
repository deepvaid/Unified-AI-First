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
