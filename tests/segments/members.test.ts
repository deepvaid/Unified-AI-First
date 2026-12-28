import { test } from 'node:test'
import assert from 'node:assert/strict'
import { contactFacts } from '../../src/business/contacts.ts'
import { answerSegmentRequest } from '../../src/davinci/segmentRequest.ts'
import { demoMembers, fitting, listMembers, segmentMembers, type DemoContact } from '../../src/segments/members.ts'
import { seedSegments } from '../../src/segments/seeds.ts'

const TODAY = '2026-12-28'
const dayKey = (daysAgo: number) => new Date(Date.parse(TODAY) - daysAgo * 86_400_000).toISOString().slice(0, 10)
const contacts: DemoContact[] = contactFacts().map((fact) => ({ ...fact, revenue: fact.revenue.toFixed(2), createdAt: dayKey(fact.createdDaysAgo), lastActive: dayKey(fact.lastActiveDaysAgo) }))
const byId = new Map(contacts.map((contact) => [contact.id, contact]))
const members = demoMembers(contacts, new Map(), dayKey(60))
const who = (ids: number[]) => ids.map((id) => byId.get(id)!)

test('each of the sample segments holds as many contacts as it says, and nobody twice', () => {
  for (const segment of seedSegments()) {
    const ids = segmentMembers(segment, members, TODAY)
    assert.equal(ids.length, segment.count, segment.name)
    assert.equal(new Set(ids).size, ids.length, segment.name)
  }
})

test('everyone in a segment is who the segment says they are', () => {
  const [high, lapsed, , , vip, joined, repeat, sms, bounced, quiet] = seedSegments().map((segment) => who(segmentMembers(segment, members, TODAY)))
  assert.ok(high!.every((c) => Number(c.revenue) > 500))
  assert.ok(lapsed!.every((c) => c.lastActive < dayKey(90) && c.status === 'Subscribed'))
  assert.ok(vip!.every((c) => c.tags.includes('VIP') || c.tags.includes('Loyal')))
  assert.ok(joined!.every((c) => c.createdAt >= dayKey(30)))
  assert.ok(repeat!.every((c) => c.orders >= 2))
  assert.ok(sms!.every((c) => c.phone && c.status === 'Subscribed'))
  assert.ok(bounced!.every((c) => c.status === 'Bounced'))
  assert.ok(quiet!.every((c) => c.lastActive < dayKey(120)))
})

test('a segment asked for in words holds people who fit it, never more than were said', () => {
  const fits: Array<[string, (c: DemoContact) => boolean]> = [
    ['customers who spent over $1,000', (c) => Number(c.revenue) > 1000],
    ['customers who haven’t ordered in 120 days', (c) => c.lastActive < dayKey(60)],
    ['people with a gmail address', (c) => c.email.endsWith('@gmail.com')],
    ['subscribers who haven’t opened an email in 45 days', (c) => c.lastActive < dayKey(45)],
    ['people who joined in the last 14 days', (c) => c.createdAt >= dayKey(14)],
  ]
  for (const [said, isOne] of fits) {
    const { spec, size } = answerSegmentRequest(`Create a segment of ${said}`, [], 45_231)
    assert.ok(spec, said)
    const people = who(segmentMembers({ nextGen: spec.model, count: size }, members, TODAY))
    assert.ok(people.length > 0 && people.length <= size, `${said}: ${people.length} of ${size}`)
    assert.ok(people.every(isOne), said)
  }
})

test('“everyone who …” is everyone who does, subscribed or not, as the contacts themselves say', () => {
  for (const [said, isOne] of [['spent over $2,000', (c) => Number(c.revenue) > 2000], ['spent over $500', (c) => Number(c.revenue) > 500], ['joined in the last 14 days', (c) => c.createdAt >= dayKey(14)]] as Array<[string, (c: DemoContact) => boolean]>) {
    const { spec } = answerSegmentRequest(`Create a segment of people who ${said}`, [], 45_231)
    assert.deepEqual(new Set(fitting(spec!.model, members, TODAY)), new Set(contacts.filter(isOne).map(({ id }) => id)), said)
  }
})

test('those who are known to be on a list are on it, whoever else is', () => {
  const known = contacts.filter(({ orders }) => !orders).slice(0, 3).map(({ id }) => id)
  const ids = listMembers({ id: 904, name: 'Torqline customers', count: 100 }, members, TODAY, new Set(known))
  assert.deepEqual([ids.length, new Set(ids).size, known.every((id) => ids.includes(id))], [100, 100, true])
})

test('a list does not change with the tags of today', () => {
  const [vip] = listMembers({ id: 3, name: 'VIP Customer Circle', count: 312 }, members, TODAY)
  const later = contacts.map((contact) => (contact.id === vip ? { ...contact, tags: [] } : contact))
  assert.ok(listMembers({ id: 3, name: 'VIP Customer Circle', count: 312 }, demoMembers(later, new Map(), dayKey(60), ({ id }) => byId.get(id)!.tags), TODAY).includes(vip!))
})

test('a list holds as many as it says; the VIP list and the VIP segment are the same people', () => {
  const vips = listMembers({ id: 3, name: 'VIP Customer Circle', count: 312 }, members, TODAY)
  assert.equal(vips.length, 312)
  assert.ok(who(vips).every((c) => c.tags.includes('VIP')))
  const [torqline, northfold] = [904, 903].map((id) => listMembers({ id, name: `${id} customers`, count: 2000 }, members, TODAY))
  assert.equal(torqline!.length, 2000)
  assert.notDeepEqual(torqline, northfold)
  assert.ok(who(torqline!).every((c) => c.orders > 0 && c.status === 'Subscribed'))
  assert.ok(who(listMembers({ id: 7, name: 'Global Suppression', type: 'Suppressed', count: 1470 }, members, TODAY)).every((c) => c.status !== 'Subscribed'))
  assert.equal(listMembers({ id: 1, name: 'Master Subscriber List', count: 45_231 }, members, TODAY).length, 45_231)
})
