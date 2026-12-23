// The card on Billing, and taking a cancellation back.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { register } from 'node:module'

register('../support/appImports.mjs', import.meta.url)

const { createPinia, setActivePinia } = await import('pinia')
const { usePlgStore } = await import('@/stores/usePlg')
const { cardFrom, cardProblems } = await import('@/plg/card')

test('a card needs its whole number and an expiry that has not passed', () => {
  const now = new Date(2026, 11, 23)
  assert.deepEqual(cardProblems('5555 5555 5555 4444', '12/26', now), { number: null, expiry: null })
  assert.deepEqual(cardProblems('4444', '11/26', now), { number: 'Enter the full card number', expiry: 'This card has expired' })
  assert.match(cardProblems('', '13/27', now).expiry!, /MM\/YY/)
  assert.deepEqual(cardFrom('5555 5555 5555 4444', ' 12 / 28 '), { last4: '4444', expiry: '12/28' })
})

test('a new card settles a failed payment', () => {
  setActivePinia(createPinia())
  const plg = usePlgStore()
  plg.applyDemoPreset('grace')
  plg.updateCard({ last4: '4444', expiry: '12/28' })
  assert.equal(plg.active.status, 'active')
  assert.equal(plg.active.card?.last4, '4444')
})

test('a cancelled plan can be resumed', () => {
  setActivePinia(createPinia())
  const plg = usePlgStore()
  plg.applyDemoPreset('grace')
  plg.updateCard({ last4: '4444', expiry: '12/28' })
  plg.cancelSubscription({ reason: 'Other' })
  assert.equal(plg.active.status, 'cancelled_pending')
  plg.resumeSubscription()
  assert.equal(plg.active.status, 'active')
  assert.equal(plg.active.cancelAt, undefined)
})
