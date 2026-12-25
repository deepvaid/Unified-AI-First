import { test } from 'node:test'
import assert from 'node:assert/strict'
import { segmentSpecFor } from '../../src/davinci/segmentRequest.ts'
import { contactsInOwnSegment, type OwnContact } from '../../src/segments/ownCount.ts'

const TODAY = '2026-12-25'
const never: OwnContact = { email: 'a@oak.example', createdAt: '2026-12-20', subscribed: true, orders: [] }
const once: OwnContact = { email: 'b@gmail.com', createdAt: '2026-06-01', subscribed: true, orders: [{ date: '2026-07-01', total: 900 }] }
const twice: OwnContact = { email: 'c@oak.example', createdAt: '2026-10-01', subscribed: true, orders: [{ date: '2026-12-01', total: 40 }, { date: '2026-12-10', total: 60 }] }

const count = (request: string, contacts: OwnContact[]) => {
  const { spec } = segmentSpecFor(request, new Date(2026, 11, 25))
  assert.ok(spec, request)
  return contactsInOwnSegment({ nextGen: spec.model }, contacts, TODAY).length
}

test('a segment holds the contacts that fit it, not a share of them', () => {
  const everyone = [never, once, twice]
  const expected: [string, number][] = [
    ['Create a segment of customers who spent over $700', 1],
    ['Create a segment of customers who spent over $1,000', 0],
    ['Create a segment of repeat customers', 1],
    ['Create a segment of people who bought twice in the last 60 days', 1],
    ['Create a segment of customers who haven’t ordered in 90 days', 1],
    ['Create a segment of people with a gmail address', 1],
    ['Create a segment of people who joined in the last 30 days', 1],
    ['Create a segment of subscribers who haven’t opened an email in 45 days', 3],
    ['Create a segment of people who opened an email in the last 30 days', 0],
    ['Build a VIP customer segment', 0],
  ]
  for (const [request, size] of expected) assert.equal(count(request, everyone), size, request)
})

test('nobody who never bought is in a segment of buyers', () => {
  const three = [never, { ...never, email: 'd@oak.example' }, { ...never, email: 'e@oak.example' }]
  for (const request of ['Create a segment of customers who spent over $700', 'Build a VIP customer segment', 'Create a segment of repeat customers', 'Create a segment of people with a gmail address']) {
    assert.equal(count(request, three), 0, request)
  }
})
