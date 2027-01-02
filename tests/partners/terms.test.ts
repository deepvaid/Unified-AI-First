// What a partner reads of its terms (src/partners/terms.ts): what counts now, and what a version to sign would make of it.
// And where else its own terms and a suspension change a line: its tier's benefits and its profile.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { profileState } from '../../src/partners/profile.ts'
import { ALL_PARTNERS, seedRecord } from '../../src/partners/seeds.ts'
import { termsNow, termsOffered } from '../../src/partners/terms.ts'
import { ownBenefits } from '../../src/partners/tiers.ts'

const TODAY = '2027-01-02'
const partner = (id: string) => ALL_PARTNERS.find((one) => one.id === id)!
const texts = (rows: { label: string; text: string; note?: string }[]) => rows.map((row) => [row.label, row.text, row.note])

test('the agreement says what a partner earns now, and whose terms they are', () => {
  assert.deepEqual(texts(termsNow(partner('quillmark'), null, '')), [
    ['Commission', '20% as long as they stay', 'Of what each customer you bring pays a month. Standard at Premier.'],
    ['Your part of app sales', 'All of the first $1 million, then 90%', 'Counted once, over all your apps and all years. The same at every tier.'],
  ])
  assert.deepEqual(texts(termsNow(partner('hearthside'), { commission: 0.15, months: null }, '2026-10-06')), [
    ['Commission', '15% as long as they stay', 'Your own terms since October 2026. Plus has 10% as long as they stay.'],
  ])
})

test('new terms say what they replace, and from when they count', () => {
  const { rows, counts } = termsOffered(partner('pennant-rye'), { commission: 0.15, months: null }, null, TODAY, false)
  assert.deepEqual(texts(rows), [['Commission', '15% as long as they stay', 'Now 10% for 12 months']])
  assert.equal(counts, 'These terms count from the month you sign, January 2027, and stay the same at every tier. Earlier months do not change.')
})

test('only what changes is in them, and with half of it changed nothing is said about tiers', () => {
  const half = termsOffered(partner('quillmark'), { share: 0.05 }, null, TODAY, false)
  assert.deepEqual(texts(half.rows), [['Your part of app sales', 'All of the first $1 million, then 95%', 'Now all of the first $1 million, then 90%']])
  const first = termsOffered(partner('quillmark'), { share: 0.05 }, null, TODAY, true)
  assert.deepEqual(first.rows.map((row) => row.label), ['Commission', 'Your part of app sales'], 'who signs for the first time reads all of it')
  assert.equal(first.counts, 'These terms count from the month you sign, January 2027.')
})

test('back to the standard terms says so the same way', () => {
  const { rows, counts } = termsOffered(partner('hearthside'), null, { commission: 0.15, months: null }, TODAY, false)
  assert.deepEqual(texts(rows), [['Commission', '10% as long as they stay', 'Now 15% as long as they stay']])
  assert.equal(counts, 'These terms count from the month you sign, January 2027, and your commission changes with your tier. Earlier months do not change.')
})

test('a Trusted Advisor’s standard terms do not promise to grow with the tier', () => {
  assert.doesNotMatch(termsOffered(partner('pennant-rye'), null, { commission: 0.15, months: null }, TODAY, false).counts, /tier/)
})

test('beside the tiers, its own terms take the place of the rows they replace', () => {
  assert.deepEqual(ownBenefits(partner('hearthside'), { commission: 0.15, months: null }), { 'Commission on customers you bring': '15% as long as they stay, at every tier' })
  assert.deepEqual(ownBenefits(partner('hollowmere'), { share: 0.05 }), { 'Your part of app sales': 'All of the first $1 million, then 95%, at every tier' })
  assert.deepEqual(ownBenefits(partner('quillmark'), null), {})
})

test('the line of a suspended agency’s profile does not speak of a directory it is not in', () => {
  const profile = seedRecord('quillmark', new Date(2027, 0, 2, 10)).profile!
  const line = (more: Partial<typeof profile>, suspended: boolean) => profileState({ ...profile, ...more }, (day) => day, suspended).line
  assert.match(line({ status: 'Published' }, false), /^In the agency directory\. Last approved /)
  assert.match(line({ status: 'Published' }, true), /^Last approved /)
  assert.match(line({ status: 'Pending approval' }, false), /^Maropost is reading it\. The directory still shows /)
  assert.equal(line({ status: 'Pending approval' }, true), 'Maropost is reading it')
})
