// The guided tour's rules (src/tour/tour.ts): which tour a link names, the steps, where a
// tab is in one, and what the tab keeps.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  B2B_TOUR, TOUR_KEY, backward, currentStep, forward, offered, readTour, resized, started, stepCount, tourFor, tourFromQuery, writeTour,
} from '../../src/tour/tour.ts'
import type { TourProgress } from '../../src/tour/tour.ts'
import { TORQLINE_CHANNEL_ID, TORQLINE_TRADE_DISCOUNT_PCT, TORQLINE_TRADE_SETTINGS } from '../../src/storefront/torqlineDemo.ts'

function tab() {
  const data = new Map<string, string>()
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => { data.set(key, value) },
    removeItem: (key: string) => { data.delete(key) },
  }
}

const blocked = {
  getItem: (): string | null => { throw new Error('blocked') },
  setItem: () => { throw new Error('blocked') },
  removeItem: () => { throw new Error('blocked') },
}

test('a link names the tour with ?tour=b2b, however it is typed; anything else names none', () => {
  assert.equal(tourFromQuery('b2b'), 'b2b')
  assert.equal(tourFromQuery('B2B'), 'b2b')
  assert.equal(tourFromQuery(' b2b '), 'b2b')
  assert.equal(tourFromQuery(['b2b', 'other']), 'b2b')
  for (const other of ['', 'b2c', 'toString', 'constructor', '__proto__', '<b>b2b</b>', null, undefined, 7, {}]) {
    assert.equal(tourFromQuery(other), null, String(other))
  }
})

test('the B2B tour runs on the parts store, in seven steps that cross between the storefront and the admin', () => {
  assert.equal(tourFor('b2b'), B2B_TOUR)
  assert.equal(B2B_TOUR.channelId, TORQLINE_CHANNEL_ID)
  assert.deepEqual(B2B_TOUR.steps.map((step) => [step.id, step.page, step.side]), [
    ['store', 'store-home', 'Storefront'],
    ['apply', 'store-apply', 'Storefront'],
    ['review', 'admin-application', 'Admin'],
    ['prices', 'store-product', 'Storefront'],
    ['quick-order', 'store-quick-order', 'Storefront'],
    ['checkout', 'store-checkout', 'Storefront'],
    ['order', 'admin-order', 'Admin'],
  ])
  assert.equal(new Set(B2B_TOUR.steps.map((step) => step.id)).size, 7)
  for (const step of B2B_TOUR.steps) {
    assert.ok(step.title.length <= 40, `${step.id}: a short title`)
    assert.ok(step.body.length <= 190, `${step.id}: two sentences or so (${step.body.length})`)
  }
})

test('what the steps say about the store is what the store is seeded with', () => {
  const said = B2B_TOUR.steps.map((step) => step.body).join(' ')
  assert.ok(said.includes(`${TORQLINE_TRADE_DISCOUNT_PCT}% less`))
  assert.ok(said.includes(`$${TORQLINE_TRADE_SETTINGS.minOrder}`))
  assert.equal(TORQLINE_TRADE_SETTINGS.bankTransfer, true)
})

test('offered, then started, then step by step to the closing card; back from there to the last step', () => {
  let at: TourProgress = offered('b2b')
  assert.deepEqual(at, { id: 'b2b', status: 'offered', step: 0, small: false })
  assert.equal(currentStep(at), null)
  assert.equal(forward(at), at, 'an offer has no next step')
  assert.equal(backward(at), at)

  at = started(at)
  assert.equal(currentStep(at)?.id, 'store')
  assert.equal(stepCount(at), '1 of 7')
  assert.equal(backward(at).step, 0, 'the first step stays')

  const seen: string[] = []
  while (at.status === 'running') {
    seen.push(currentStep(at)!.id)
    at = forward(at)
  }
  assert.deepEqual(seen, B2B_TOUR.steps.map((step) => step.id))
  assert.deepEqual([at.status, at.step], ['finished', 6])
  assert.equal(currentStep(at), null)
  assert.equal(forward(at), at)

  at = backward(at)
  assert.deepEqual([at.status, currentStep(at)?.id], ['running', 'order'])
  assert.equal(backward(at).step, 5)
})

test('a shrunk card opens again when the step changes', () => {
  const small = resized(started(offered('b2b')), true)
  assert.equal(small.small, true)
  assert.equal(forward(small).small, false)
  assert.equal(backward(forward(small)).small, false)
  assert.equal(resized(small, false).small, false)
})

test('the tab keeps where the tour is, and forgets it when it ends', () => {
  const storage = tab()
  assert.equal(readTour(storage), null)
  const at = forward(started(offered('b2b')))
  writeTour(storage, at)
  assert.deepEqual(readTour(storage), at)
  assert.ok(storage.data.has(TOUR_KEY))
  writeTour(storage, null)
  assert.equal(readTour(storage), null)
  assert.equal(storage.data.has(TOUR_KEY), false)
})

test('a saved value that is not a step of a tour is not read back', () => {
  const storage = tab()
  for (const saved of [
    'nonsense', '{}', 'null', '[]',
    JSON.stringify({ id: 'b2c', status: 'running', step: 0, small: false }),
    JSON.stringify({ id: 'b2b', status: 'paused', step: 0, small: false }),
    JSON.stringify({ id: 'b2b', status: 'running', step: 7, small: false }),
    JSON.stringify({ id: 'b2b', status: 'running', step: -1, small: false }),
    JSON.stringify({ id: 'b2b', status: 'running', step: 1.5, small: false }),
    JSON.stringify({ id: 'b2b', status: 'running', step: 1, small: 'yes' }),
    JSON.stringify({ id: 'constructor', status: 'running', step: 0, small: false }),
  ]) {
    storage.data.set(TOUR_KEY, saved)
    assert.equal(readTour(storage), null, saved)
  }
  // Only the fields the tour knows are kept.
  storage.data.set(TOUR_KEY, JSON.stringify({ id: 'b2b', status: 'running', step: 2, small: true, extra: '<script>' }))
  assert.deepEqual(readTour(storage), { id: 'b2b', status: 'running', step: 2, small: true })
})

test('a browser that blocks storage, or has none, keeps nothing and does not throw', () => {
  assert.equal(readTour(blocked), null)
  assert.doesNotThrow(() => writeTour(blocked, offered('b2b')))
  assert.doesNotThrow(() => writeTour(blocked, null))
  assert.equal(readTour(undefined), null)
  assert.doesNotThrow(() => writeTour(undefined, offered('b2b')))
})
