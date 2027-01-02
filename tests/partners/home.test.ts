// What the portal's Home and tier page say first (src/partners/): the one task with its button and its words, what stores
// say, where an agency stands, and what the next tier takes.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { saidOfUs } from '../../src/partners/activity.ts'
import { listedAgencies, placeOf } from '../../src/partners/directory.ts'
import { ALL_PARTNERS, seedRecord } from '../../src/partners/seeds.ts'
import { firstSteps, firstThing, needsReply, partnerTasks } from '../../src/partners/tasks.ts'
import { addsMoney, addsProposed, changesAt, missingText, pathsTo, tierAbove } from '../../src/partners/tiers.ts'

const TODAY = new Date(2026, 11, 31, 10)
const company = (id: string) => ALL_PARTNERS.find((one) => one.id === id)!
const quillmark = seedRecord('quillmark', TODAY)

test('every task says what its button does; the first one says what was asked, word for word', () => {
  for (const { id } of ALL_PARTNERS) for (const task of partnerTasks(seedRecord(id, TODAY))) assert.ok(task.button, `${id}: ${task.id}`)
  const [first] = partnerTasks(quillmark)
  assert.equal(first!.id, 'changes-1046')
  assert.deepEqual(first!.lines, quillmark.apps.find((app) => app.id === '1046')!.requests.map((request) => request.text))
  const answer = partnerTasks(quillmark).find((task) => task.id === 'reviews-1043')!
  assert.match(answer.lines![0]!, /^“The message was cut off .*” Lumos Home$/)
  assert.equal(answer.button, 'Answer it')
})

test('what stores say is the newest first, without the reviews that wait for an answer', () => {
  const said = saidOfUs(quillmark)
  assert.equal(said.length, 3)
  assert.ok(said.every(({ review }) => !needsReply(review)))
  assert.deepEqual(said.map(({ review }) => review.date), said.map(({ review }) => review.date).sort().reverse())
  assert.ok(said.some(({ about }) => about === 'Your agency'))
  assert.deepEqual(saidOfUs(seedRecord('dovetide', TODAY)), [])
})

test('an agency’s place is where it stands in the directory, and a higher tier moves it up', () => {
  const all = ALL_PARTNERS.flatMap((one) => { const { profile, suspended } = seedRecord(one.id, TODAY); return profile ? [{ company: { ...one, suspended: !!suspended }, profile }] : [] })
  const now = placeOf(all, 'quillmark')
  assert.ok(now > 1 && now <= listedAgencies(all).length)
  const then = placeOf(all.map((one) => (one.company.id === 'quillmark' ? { ...one, company: { ...one.company, tier: 'Platinum' as const } } : one)), 'quillmark')
  assert.ok(then < now, `${now} -> ${then}`)
  assert.equal(placeOf(all, 'fennimoor'), 0, 'not in the directory')
})

test('what is missing for a tier reads as a sentence', () => {
  const [agency, app] = pathsTo('Platinum', company('quillmark'), quillmark)
  assert.equal(missingText(agency!), '1 more customer')
  assert.equal(missingText(app!), '519 more installs and an average rating of 4.5 for your apps, and to answer 2 low reviews')
})

test('a new partner sees its next step first, unless Maropost waits for it or an app can go live', () => {
  const dovetide = seedRecord('dovetide', TODAY)
  const next = firstSteps(company('dovetide'), dovetide).find((step) => !step.done)!
  assert.equal(firstThing(partnerTasks(dovetide), next), next)
  const app = { ...quillmark.apps.find((one) => one.id === '1044')! }
  assert.equal(firstThing(partnerTasks({ ...dovetide, apps: [app] }), next)!.id, 'live-1044')
  const signed = { ...quillmark, apps: [], themes: [], accounts: [], profile: null, details: { ...quillmark.details, taxNumber: '' } }
  assert.equal(partnerTasks(signed)[0]!.id, 'payouts')
  assert.equal(firstThing(partnerTasks(signed), next), next, 'what a payout needs is one of the steps')
  assert.equal(firstThing(partnerTasks(signed))!.id, 'payouts')
  assert.equal(firstThing([]), undefined)
})

test('an app with nothing left to change asks to be sent back; a theme says what was asked', () => {
  const fixed = { ...quillmark, apps: quillmark.apps.map((app) => ({ ...app, requests: app.requests.map((request) => ({ ...request, done: true })) })) }
  assert.equal(partnerTasks(fixed)[0]!.title, 'Send Fitline Sizes back')
  assert.ok(partnerTasks(quillmark).find((task) => task.id === 'theme-changes-503')!.lines![0]!.length > 20)
})

test('the next tier says it pays the same only where it does', () => {
  const adds = (id: string) => changesAt(company(id), tierAbove(company(id).tier)!)
  assert.ok(addsMoney(adds('dovetide')) && addsProposed(adds('dovetide')), 'also for one that has sold nothing yet')
  assert.ok(addsMoney(adds('fennimoor')) && !addsProposed(adds('fennimoor')))
  assert.ok(!addsMoney(adds('pennant-rye')))
})
