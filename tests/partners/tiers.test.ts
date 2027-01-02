// What each tier gives a partner, and what it takes (src/partners/tiers.ts).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { findAgencies, noChoice } from '../../src/partners/directory.ts'
import { daysBetween, moveReferral } from '../../src/partners/maropost.ts'
import type { PartnerCompany, PartnerTier } from '../../src/partners/model.ts'
import { PARTNER_TIERS } from '../../src/partners/model.ts'
import { ratesNote, termsOf, tierInMonth } from '../../src/partners/rates.ts'
import { ALL_PARTNERS, seedRecord } from '../../src/partners/seeds.ts'
import { TIER_BENEFITS, TIER_MARKS, benefitsAt, benefitsFor, changesAt, figuresOf, pathsTo, readyFor, reviewDays, standing, tierAbove, tierTable } from '../../src/partners/tiers.ts'
import { localDateKey } from '../../src/utils/localDate.ts'

const NOW = new Date(2026, 11, 31, 10)
const DAY = localDateKey(NOW)
const company = (id: string): PartnerCompany => ALL_PARTNERS.find((one) => one.id === id)!
const record = (id: string) => seedRecord(id, NOW)
const rows = TIER_BENEFITS.flatMap((group) => group.rows)
const kinds: PartnerCompany[] = (['app', 'agency', 'advisor'] as const).map((type) => ({ ...company('quillmark'), types: [type] }))

test('every tier adds something for every kind of partner, and takes nothing away', () => {
  for (const one of kinds) for (const tier of PARTNER_TIERS.slice(1)) assert.equal(changesAt(one, tier).length >= 3, true, `${one.types} at ${tier}`)
  for (const row of rows) {
    const from = row.values.findIndex((value) => value !== false)
    assert.equal(row.values.slice(from).includes(false), false, `${row.title}: what a tier gives, the next one gives too`)
  }
  for (const one of kinds) assert.equal(benefitsAt(one, 'Select').length > 0, true, `${one.types}: the first tier is worth having`)
  assert.equal(benefitsAt(kinds[0]!, 'Platinum').length, benefitsFor(kinds[0]!).flatMap((group) => group.rows).length)
})

test('a partner reads only what concerns its kind', () => {
  const titles = (id: string) => benefitsFor(company(id)).flatMap((group) => group.rows.map((row) => row.title))
  assert.equal(titles('fennimoor').includes('App and theme review'), false)
  assert.equal(titles('dovetide').includes('Place in the agency directory'), false)
  assert.equal(benefitsFor(company('pennant-rye')).some((group) => !group.rows.length), false)
})

test('the benefits say what the portal does', () => {
  assert.deepEqual(PARTNER_TIERS.map(reviewDays), [7, 5, 4, 3])
  assert.deepEqual(rows.find((row) => row.title === 'App and theme review')!.values, ['7 days', '5 days', '4 days', '3 days'], 'the same clock Maropost’s side is late by')
  const listed = findAgencies(ALL_PARTNERS.flatMap((one) => { const { profile } = record(one.id); return profile ? [{ company: one, profile }] : [] }), { text: '', chosen: noChoice(), sort: 'recommended' })
  const ranks = listed.map((one) => PARTNER_TIERS.indexOf(one.company.tier))
  assert.deepEqual(ranks, [...ranks].sort((a, b) => b - a), 'a higher tier stands above a lower one in the directory')
})

test('the sample reviews took no longer than the tier promises', () => {
  for (const one of ALL_PARTNERS) for (const app of record(one.id).apps) {
    const day = (status: string) => app.events.find((event) => event.status === status)?.date
    const answered = day('Approved') ?? day('Changes requested')
    if (answered && day('Submitted')) assert.equal(daysBetween(day('Submitted')!, answered) <= reviewDays(one.tier), true, `${app.name}, ${one.tier}`)
  }
})

test('no mark asks less than the one before', () => {
  for (const type of ['app', 'agency', 'advisor'] as const) {
    const steps = (['Plus', 'Premier', 'Platinum'] as const).map((tier) => TIER_MARKS[tier][type])
    for (const key of ['customers', 'installs', 'appRating', 'agencyRating'] as const) {
      const asked = steps.map((step) => step[key] ?? 0)
      assert.deepEqual(asked, [...asked].sort((a, b) => a - b), `${type}: ${key}`)
    }
    for (const step of steps) assert.equal(Object.keys(step).filter((key) => key !== 'waiting').length <= 2, true, 'two figures at most')
  }
})

test('every sample partner has what its own tier takes', () => {
  for (const one of ALL_PARTNERS) if (one.tier !== 'Select') assert.equal(pathsTo(one.tier, one, record(one.id)).some((path) => path.met), true, one.name)
})

test('how far a partner is, for each of its kinds: one is enough, and the nearest comes first', () => {
  const paths = pathsTo('Platinum', company('quillmark'), record('quillmark'))
  assert.deepEqual(paths.map((path) => [path.type, path.met]), [['agency', false], ['app', false]])
  assert.deepEqual(paths[0]!.marks.map((mark) => [mark.value, mark.note, mark.met]), [['49', '1 to go', false], ['4.8', 'needs 4.5', true]], 'an agency needs 50 customers and a 4.5, and nothing else')
  assert.deepEqual(paths[0]!.act, { label: 'Refer a customer', to: { name: 'PartnerReferrals', query: { new: '1' } } })
  assert.deepEqual(paths[1]!.marks.map((mark) => [mark.value, mark.note, mark.met]), [['481', '519 to go', false], ['4.3', 'needs 4.5', false], ['2 without your answer', '', false]])
})

test('the way on leads somewhere from where the partner stands', () => {
  const act = (id: string, tier: PartnerTier, from = record(id)) => pathsTo(tier, company(id), from)[0]!.act?.label
  assert.equal(act('fennimoor', 'Premier'), 'Refer a customer')
  assert.equal(act('dovetide', 'Plus'), 'Add your first app')
  assert.equal(act('oxbow', 'Premier'), 'See your apps')
  const many = { customers: 60, monthly: 9000 }
  assert.equal(act('fennimoor', 'Platinum', { ...record('fennimoor'), earlier: many }), 'Finish your agency profile', 'nobody can review an agency that is not in the directory')
  const larkfield = record('larkfield')
  assert.equal(act('larkfield', 'Platinum', { ...larkfield, profile: { ...larkfield.profile!, reviews: [] } }), 'Ask a customer for a review')
  const brindle = record('brindle')
  const low = { ...brindle.apps[0]!.reviews[0]!, id: 'low', rating: 3, reply: undefined }
  const waiting = { ...brindle, apps: brindle.apps.map((app, index) => (index ? app : { ...app, reviews: [low, ...app.reviews] })) }
  assert.deepEqual(pathsTo('Platinum', company('brindle'), waiting)[0]!.act, { label: 'Answer your reviews', to: { name: 'PartnerApp', params: { appId: '1011' }, query: { tab: 'reviews' } } }, 'who makes apps answers every low review first')
  assert.equal(standing({ ...company('brindle'), tier: 'Premier' }, waiting), 'For Platinum you still need to answer 1 low review.')
  const agency = { ...larkfield, profile: { ...larkfield.profile!, reviews: [low, ...larkfield.profile!.reviews] } }
  assert.equal(figuresOf(agency).waiting, 0, 'a low review of an agency is no mark of an app partner')
})

test('a partner that has what the next tier takes is shown to Maropost, which decides', () => {
  assert.deepEqual(ALL_PARTNERS.filter((one) => readyFor(one, record(one.id))).map((one) => one.name), ['Oxbow & Daughters'])
  const own = record('quillmark')
  const won = { ...own, referrals: own.referrals.map((one) => (one.company === 'Northgate Cycles' ? moveReferral(one, 'Won', DAY, 749) : one)) }
  assert.equal(readyFor(company('quillmark'), own), undefined, 'one customer short of 50')
  assert.equal(readyFor(company('quillmark'), won), 'Platinum')
  assert.equal(standing(company('quillmark'), won), 'You have what Platinum takes. The partner team decides when it looks next.')
  assert.equal(readyFor({ ...company('quillmark'), tier: 'Platinum' }, won), undefined)
  const rated = (rating: number) => ({ ...won, profile: { ...won.profile!, reviews: won.profile!.reviews.map((review) => ({ ...review, rating })) } })
  assert.equal(readyFor(company('quillmark'), rated(4)), undefined, '50 customers are not enough without a 4.5')
})

test('one sentence says what is still missing', () => {
  const says = (id: string) => standing(company(id), record(id))
  assert.equal(says('fennimoor'), 'For Premier you still need 13 more customers.')
  assert.equal(says('dovetide'), 'For Plus you still need 100 more installs.')
  assert.equal(says('pennant-rye'), 'For Plus you still need 2 more customers.')
  assert.equal(says('quillmark'), 'For Platinum you still need 1 more customer.')
  assert.equal(standing({ ...company('fennimoor'), tier: 'Platinum' }, record('fennimoor')), 'This is the highest tier.')
  assert.equal(standing({ ...company('fennimoor'), tier: 'Premier' }, record('fennimoor')), 'For Platinum you still need 42 more customers and an average rating of 4.5 for your agency.')
  assert.equal(tierAbove('Platinum'), undefined)
  assert.deepEqual(pathsTo('Select', company('quillmark'), record('quillmark')), [])
})

/* ── What a tier is worth in money ── */

test('an agency’s commission is the one in the partner agreement: 1 to 5 active clients, 6 to 20, 21 or more', () => {
  const at = (tier: PartnerTier) => termsOf({ types: ['agency'], tier })
  assert.deepEqual(PARTNER_TIERS.map((tier) => [at(tier).commission, at(tier).months]), [[0.05, 12], [0.1, null], [0.2, null], [0.2, null]])
  assert.deepEqual([TIER_MARKS.Plus.agency.customers, TIER_MARKS.Premier.agency.customers], [6, 21])
  const row = (id: string) => tierTable(company(id)).flatMap((group) => group.rows).filter((one) => /^(Commission|Active)/.test(one.title)).map((one) => one.values)
  assert.deepEqual(row('fennimoor'), [
    ['Any number', '6 or more', '21 or more', '50 or more, rated 4.5 or better'],
    ['5% for 12 months', '10% as long as they stay', '20% as long as they stay', '20% as long as they stay'],
  ])
})

test('a Trusted Advisor earns the same at every tier, and an agency that is one too earns as an agency', () => {
  for (const tier of PARTNER_TIERS) assert.deepEqual([termsOf({ types: ['advisor'], tier }).commission, termsOf({ types: ['advisor'], tier }).months], [0.1, 12])
  assert.equal(termsOf({ types: ['agency', 'advisor'], tier: 'Plus' }).months, null)
  assert.equal(benefitsFor(company('paper-lantern')).flatMap((group) => group.rows).filter((row) => row.title.startsWith('Commission')).length, 1)
  assert.deepEqual(pathsTo('Plus', company('paper-lantern'), record('paper-lantern')).map((path) => path.type), ['agency'], 'and climbs as one')
})

test('the part of app sales is the same at every tier, and a partner reads its own rates', () => {
  assert.deepEqual(PARTNER_TIERS.map((tier) => termsOf({ types: ['app'], tier }).share), [0.1, 0.1, 0.1, 0.1])
  assert.equal(ratesNote(company('quillmark')), 'At Premier you earn 20% of what your customers pay each month, as long as they stay. You keep all of the first $1 million stores pay for your apps, and 90% after that.')
  assert.equal(ratesNote(company('quillmark'), null, 'apps'), 'You keep all of the first $1 million stores pay for your apps, and 90% after that.')
  assert.equal(ratesNote(company('quillmark'), { commission: 0.225, share: 0.05 }), 'By your own terms you earn 22.5% of what your customers pay each month, as long as they stay. You keep all of the first $1 million stores pay for your apps, and 95% after that, by your own terms.')
  assert.match(ratesNote(company('quillmark'), { share: 0.05 }), /^At Premier you earn 20%.* and 95% after that, by your own terms\.$/, 'the other half follows the tier')
  assert.equal(ratesNote(company('pennant-rye')), 'As a Trusted Advisor you earn 10% of what your customers pay each month, for the first 12 months of each.')
})

test('what was paid keeps the tier it was earned at, however often the tier changes', () => {
  const changes = [{ month: '2026-12', before: 'Plus' as const }, { month: '2027-01', before: 'Premier' as const }]
  assert.deepEqual(['2026-10', '2026-11', '2026-12', '2027-01', '2027-02'].map((month) => tierInMonth('Platinum', changes, month)), ['Plus', 'Plus', 'Premier', 'Platinum', 'Platinum'])
  assert.equal(tierInMonth('Select', undefined, '2026-01'), 'Select')
})
