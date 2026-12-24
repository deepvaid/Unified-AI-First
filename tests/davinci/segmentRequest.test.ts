import { test } from 'node:test'
import assert from 'node:assert/strict'
import { answerSegmentRequest as answerFor, segmentSpecFor as specFor, windowDays, type ExistingSegment, type SegmentKind } from '../../src/davinci/segmentRequest.ts'
import { isCriterionComplete, standardFieldType, summarizeCriterion } from '../../src/segments/model.ts'
import { seedSegments } from '../../src/segments/seeds.ts'

const AUDIENCE = 45_231
const TODAY = new Date(2026, 11, 23)
const segmentSpecFor = (text: string) => specFor(text, TODAY).spec!
const answerSegmentRequest = (text: string, existing: ExistingSegment[]) => answerFor(text, existing, AUDIENCE, TODAY)

// The demo account's segments (src/stores/useContacts.ts) — the counts Da Vinci must agree with.
const SEGMENTS: ExistingSegment[] = [
  { id: 1, name: 'High Value Customers', description: 'Contacts with LTV > $500', count: 1842 },
  { id: 2, name: 'Lapsed 90 Days', description: 'No activity in 90+ days', count: 4201 },
  { id: 3, name: 'Newsletter Subscribers', description: 'Opted in to weekly newsletter', count: 18432 },
  { id: 4, name: 'Abandoned Cart - 7 Days', description: 'Cart abandoned in last 7 days', count: 892 },
  { id: 5, name: 'VIP Members', description: 'Tagged as VIP or Loyalty tier', count: 312 },
  { id: 6, name: 'New Signups - 30 Days', description: 'Joined in the last 30 days', count: 2341 },
  { id: 7, name: 'Repeat Buyers', description: '2+ orders in any period', count: 5621 },
  { id: 10, name: 'Re-Engagement Targets', description: '120+ days inactive, still subscribed', count: 3102 },
]

test('windowDays reads the window a request names', () => {
  const table: Array<[string, number | null]> = [
    ["customers who haven't purchased in 90 days", 90],
    ['no order in the last 3 months', 90],
    ['signed up in the past six weeks', 42],
    ['bought nothing this quarter', 90],
    ['inactive for a year', 365],
    ['120+ days inactive', 120],
    ['Build a VIP customer segment', null],
  ]
  for (const [text, days] of table) assert.equal(windowDays(text), days, text)
})

test('a request maps to the segment it describes — never a canned one', () => {
  const table: Array<[string, SegmentKind, string]> = [
    ["Create a segment of customers who haven't purchased in 90 days", 'lapsed', 'Lapsed buyers · 90 days'],
    ["Build a segment of people who haven't ordered in 60 days", 'lapsed', 'Lapsed buyers · 60 days'],
    ['Build a segment of lapsed customers', 'lapsed', 'Lapsed buyers · 90 days'],
    ["Create a segment of subscribers who haven't opened an email in 45 days", 'unengaged', 'Inactive subscribers · 45 days'],
    ['Build a segment of inactive subscribers', 'unengaged', 'Inactive subscribers · 120 days'],
    ['Create a segment of customers who abandoned their cart', 'cart', 'Cart abandoners · 7 days'],
    ['Make a segment of new customers from the last 30 days', 'new', 'New customers · 30 days'],
    ['Create a segment of people who signed up in the last 2 weeks', 'new', 'New signups · 14 days'],
    ['Build an audience of repeat buyers', 'repeat', 'Repeat buyers'],
    ['Build a VIP customer segment', 'vip', 'VIP customers'],
    ['Create a segment of my loyal customers', 'vip', 'VIP customers'],
    ['Create a segment of people who spent over $500', 'high-value', 'High-value customers'],
    ['Build a segment of my best customers', 'high-value', 'High-value customers'],
    ['Create a segment of engaged subscribers', 'engaged', 'Engaged subscribers'],
    ['Create a segment of subscribers engaged in the last 60 days', 'engaged', 'Engaged subscribers · 60 days'],
  ]
  for (const [text, kind, name] of table) {
    const spec = segmentSpecFor(text)
    assert.equal(spec.kind, kind, text)
    assert.equal(spec.name, name, text)
  }
})

test('the rules on the card are the ones the segment is saved with', () => {
  const lapsed = segmentSpecFor("customers who haven't purchased in 90 days")
  assert.deepEqual(lapsed.rules, ['Placed Orders · at least once · at any time', 'Placed Orders · not at all · in the past 90 days'])
  assert.equal(segmentSpecFor('people who spent more than $1,200').rules[0], 'Lifetime Value · greater than $1,200')
  assert.equal(segmentSpecFor('new subscribers this month').rules[0], 'created_at in the past 30 days')
  // The spoken name leaves the window out — "Lapsed buyers", not "Lapsed buyers dot 90 days".
  assert.equal(segmentSpecFor('lapsed customers').spokenName, 'Lapsed buyers')
  for (const spec of [lapsed, segmentSpecFor('customers who abandoned their cart'), segmentSpecFor('VIP customers')]) {
    const criteria = spec.model.rules.flatMap((rule) => rule.criteria)
    assert.deepEqual(criteria.map((c) => summarizeCriterion(c, standardFieldType(c.field))), spec.rules)
    assert.ok(criteria.every((c) => isCriterionComplete(c, standardFieldType(c.field))), 'it opens for editing, ready to save')
  }
})

test('a condition of its own is drafted as said: not as shoppers with no purchase yet', () => {
  const table: Array<[string, string, string[]]> = [
    ['Build a segment of people who bought twice in the last 60 days', 'Ordered twice · 60 days', ['Placed Orders · equal to 2 times · in the past 60 days']],
    ['Create a segment of customers who spent over $500 in the last 30 days', 'Ordered over $500 · 30 days', ['Placed Orders · at least once · in the past 30 days · monetary value greater than $500']],
    ['Create a segment of customers who spent less than $50', 'Lifetime value under $50', ['Lifetime Value · less than $50']],
    ['Create a segment of customers with more than 5 orders', 'Ordered over 5 times', ['Placed Orders · greater than 5 times · at any time']],
    ['Create a segment of customers with a gmail address', 'gmail.com addresses', ['domain name equals “gmail.com”']],
    ['Create a segment of people who clicked an SMS in the last 14 days', 'Clicked SMS · 14 days', ['Clicked SMS · at least once · in the past 14 days']],
    ['Create a segment of people who signed up in the last 2 weeks', 'New signups · 14 days', ['created_at in the past 14 days']],
    ['Make an audience of at-risk customers', 'At Risk contacts', ['RFM Group is At Risk']],
    ['Build a segment of people who opened 3 emails and ordered twice in the last 30 days', 'Opened email 3 times + Ordered twice · 30 days', ['Opened Emails · equal to 3 times · in the past 30 days', 'Placed Orders · equal to 2 times · in the past 30 days']],
  ]
  for (const [text, name, rules] of table) {
    const answer = answerSegmentRequest(text, seedSegments())
    assert.equal(answer.spec?.name, name, text)
    assert.deepEqual(answer.spec?.rules, rules, text)
    assert.deepEqual(answer.unused, [], text)
    assert.equal(answer.existing, null, `${text}: the account has no such segment`)
    assert.ok(answer.size >= 10 && answer.size < AUDIENCE, text)
  }
})

test('what it cannot read is named, and with nothing read there is no draft', () => {
  const nothing: Array<[string, string[]]> = [
    ['Create a segment of customers in Texas', ['Texas']],
    ['Create a segment of customers in Canada', ['Canada']],
    ['Create a segment of people with birthdays this month', ['birthdays this month']],
    ['Create a segment', []],
    ['Hey Da Vinci, can you build me an audience please?', []],
  ]
  for (const [text, unused] of nothing) {
    const answer = answerSegmentRequest(text, seedSegments())
    assert.equal(answer.spec, null, text)
    assert.equal(answer.existing, null, text)
    assert.deepEqual(answer.unused, unused, text)
  }
  const unwind = answerSegmentRequest('Create a segment of customers who bought Unwind', seedSegments())
  assert.deepEqual(unwind.spec?.rules, ['Placed Orders · at least once · at any time'])
  assert.equal(unwind.spec?.name, 'Ordered at least once')
  assert.deepEqual(unwind.unused, ['Unwind'])
  // Half a match is not the segment the account has.
  assert.equal(answerSegmentRequest('Create a segment of repeat buyers in Texas', seedSegments()).existing, null)
})

test('the same rules are the same segment, whatever it is called', () => {
  const { spec } = answerSegmentRequest('people who bought twice in the last 60 days', [])
  const saved = { id: 20, name: 'My regulars', description: '', count: 777, nextGen: spec!.model }
  const again = answerSegmentRequest('Build a segment of shoppers who ordered twice in the last 60 days', [saved, ...seedSegments()])
  assert.equal(again.existing?.name, 'My regulars')
  assert.equal(again.size, 777)
})

test('a segment the account already has is shown with its real count, not drafted again', () => {
  const table: Array<[string, string, number]> = [
    ["Create a segment of customers who haven't purchased in 90 days", 'Lapsed 90 Days', 4201],
    ['Build a VIP customer segment', 'VIP Members', 312],
    ['Create a segment of people who spent over $500', 'High Value Customers', 1842],
    ['Build an audience of repeat buyers', 'Repeat Buyers', 5621],
    ['Create a segment of customers who abandoned their cart', 'Abandoned Cart - 7 Days', 892],
    ['Make a segment of new signups from the last 30 days', 'New Signups - 30 Days', 2341],
    ['Build a segment of inactive subscribers', 'Re-Engagement Targets', 3102],
  ]
  for (const [text, name, count] of table) {
    const answer = answerSegmentRequest(text, SEGMENTS)
    assert.equal(answer.existing?.name, name, text)
    assert.equal(answer.size, count, text)
  }
})

test('a new window is estimated from its nearest relative, in the right direction', () => {
  const lapsed60 = answerSegmentRequest("customers who haven't purchased in 60 days", SEGMENTS)
  assert.equal(lapsed60.existing, null)
  assert.ok(lapsed60.size > 4201, 'more contacts have gone 60 days without an order than 90')

  const lapsed180 = answerSegmentRequest("customers who haven't purchased in 180 days", SEGMENTS)
  assert.ok(lapsed180.size < 4201, 'fewer have gone 180 days')

  const cart14 = answerSegmentRequest('customers who abandoned their cart in the last 14 days', SEGMENTS)
  assert.equal(cart14.existing, null)
  assert.ok(cart14.size > 892, 'two weeks of abandoned carts is more than one')

  // A different spend threshold is a different segment.
  assert.equal(answerSegmentRequest('people who spent over $2,000', SEGMENTS).existing, null)
})

test('an account with no segments still gets a size, and estimates are round numbers', () => {
  const empty = answerSegmentRequest('Build a VIP customer segment', [])
  assert.equal(empty.existing, null)
  assert.ok(empty.size > 0)
  assert.equal(answerSegmentRequest("customers who haven't purchased in 60 days", SEGMENTS).size % 10, 0)
})

test('a stricter segment never holds more than the one it narrows', () => {
  const size = (text: string) => answerSegmentRequest(text, SEGMENTS).size
  const spent = [500, 700, 800, 1000, 5000].map((amount) => size(`Create a segment of customers who spent over $${amount}`))
  for (let i = 1; i < spent.length; i++) assert.ok(spent[i]! < spent[i - 1]!, spent.join(' > '))
  const vip = size('Create a segment of my VIP customers')
  assert.ok(size('Create a segment of VIP customers who have not ordered in 90 days') < vip)
  assert.ok(size('Create a segment of customers who spent over $700 and ordered in the last 30 days') < size('Create a segment of customers who spent over $700'))
})

test('a segment takes the name it is given', () => {
  for (const [text, name] of [
    ['Create a segment named "Big Spenders" for customers who spent over $800', 'Big Spenders'],
    ['Create a segment called Winter buyers of people who ordered in the last 30 days', 'Winter buyers'],
    ['Build a segment of repeat buyers and call it Regulars', 'Regulars'],
    ['Create a segment of VIP customers who have not ordered in 90 days', 'VIP customers + No orders · 90 days'],
  ] as const) {
    const { spec, unused } = specFor(text, TODAY)
    assert.deepEqual([spec?.name, unused], [name, []], text)
  }
})
