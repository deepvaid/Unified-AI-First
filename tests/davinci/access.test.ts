import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cloudsNamed, metaAccess, routeAccess, type Subscriptions } from '../../src/router/access.ts'
import type { SubscriptionKey } from '../../src/stores/useAccounts.ts'

const account = (...held: SubscriptionKey[]): Subscriptions => ({
  hasSubscription: (key) => held.includes(key),
  hasAnySubscription: (keys) => keys.some((key) => held.includes(key)),
})

// The app's router, as far as the rule reads it: a named route resolves to its meta, anything else to no page.
const META: Record<string, object> = {
  Dashboard: {},
  SalesChannels: { requires: 'commerce' },
  SalesOrders: { requiresAny: ['commerce', 'retail'] },
  PosPreview: { requires: 'retail' },
}
const router = {
  resolve(target: string | { name: string }) {
    const name = typeof target === 'string' ? target.replace(/^\//, '') : target.name
    if (name === 'Throws') throw new Error('No match')
    const meta = META[name]
    return { matched: meta ? [{}] : [], meta: meta ?? {} }
  },
} as never

test('a page with no gate is open to every account', () => {
  assert.deepEqual(routeAccess(router, account(), { name: 'Dashboard' }), { open: true, missing: [] })
})

test('a page is closed to an account without its subscription, and says which would open it', () => {
  assert.deepEqual(routeAccess(router, account('marketing'), { name: 'SalesChannels' }), { open: false, missing: ['commerce'] })
  assert.deepEqual(routeAccess(router, account('retail'), { name: 'SalesChannels' }), { open: false, missing: ['commerce'] })
  assert.equal(routeAccess(router, account('commerce'), { name: 'SalesChannels' }).open, true)
})

test('a page that any of several subscriptions opens names them all when none is held', () => {
  assert.deepEqual(routeAccess(router, account('marketing'), { name: 'SalesOrders' }), { open: false, missing: ['commerce', 'retail'] })
  assert.equal(routeAccess(router, account('retail'), { name: 'SalesOrders' }).open, true)
  assert.equal(routeAccess(router, account('commerce'), '/SalesOrders').open, true)
})

test('what a menu asks for beside the route’s own gate is checked after it', () => {
  // The route is open; the menu item is for Service accounts.
  assert.deepEqual(routeAccess(router, account('marketing'), { name: 'Dashboard' }, 'service'), { open: false, missing: ['service'] })
  assert.deepEqual(routeAccess(router, account('marketing'), { name: 'Dashboard' }, ['commerce', 'retail']), { open: false, missing: ['commerce', 'retail'] })
  assert.equal(routeAccess(router, account('retail'), { name: 'Dashboard' }, ['commerce', 'retail']).open, true)
  // The route's gate answers first.
  assert.deepEqual(routeAccess(router, account('service'), { name: 'PosPreview' }, 'service'), { open: false, missing: ['retail'] })
})

test('a target that is no page of the app is not open, and nothing is missing for it', () => {
  assert.deepEqual(routeAccess(router, account('commerce'), { name: 'Nowhere' }), { open: false, missing: [] })
  assert.deepEqual(routeAccess(router, account('commerce'), { name: 'Throws' }), { open: false, missing: [] })
})

test('the gate checks "any of" before "this one", as the router always has', () => {
  const both = { requiresAny: ['commerce', 'retail'], requires: 'service' } as never
  assert.deepEqual(metaAccess(both, account('service')), { open: false, missing: ['commerce', 'retail'] })
  assert.deepEqual(metaAccess(both, account('retail')), { open: false, missing: ['service'] })
  assert.deepEqual(metaAccess(both, account('retail', 'service')), { open: true, missing: [] })
})

test('subscriptions are named as the plans page names them', () => {
  assert.equal(cloudsNamed(['commerce']), 'Commerce Cloud')
  assert.equal(cloudsNamed(['commerce', 'retail']), 'Commerce Cloud or Retail Cloud')
  assert.equal(cloudsNamed(['service']), 'Service Cloud')
  assert.equal(cloudsNamed(['davinci']), 'Da Vinci')
})
