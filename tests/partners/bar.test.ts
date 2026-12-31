// The partner portal's top bar (src/partners/): what its search finds, on both sides, and what the bell tells.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { activityOf, newsOf } from '../../src/partners/activity.ts'
import type { PortalPlace } from '../../src/partners/activity.ts'
import { adminMenu, pagesFor, partnerMenu } from '../../src/partners/menu.ts'
import type { PartnerCompany } from '../../src/partners/model.ts'
import type { SearchIndex } from '../../src/partners/search.ts'
import { adminIndex, find, partnerIndex } from '../../src/partners/search.ts'
import { ALL_PARTNERS, seedRecord } from '../../src/partners/seeds.ts'
import { seedApplications } from '../../src/partners/seedsOffice.ts'
import { isPortalBook, newBook } from '../../src/partners/storage.ts'
import { firstSteps, partnerTasks } from '../../src/partners/tasks.ts'
import { localDateKey } from '../../src/utils/localDate.ts'

const NOW = new Date(2026, 11, 31, 10)
const DAY = localDateKey(NOW)
const company = (id: string): PartnerCompany => ALL_PARTNERS.find((one) => one.id === id)!
const record = (id: string) => seedRecord(id, NOW)
const index = (id = 'quillmark', locked = false) => partnerIndex(company(id), record(id), locked)
const maropost = (): SearchIndex => adminIndex({
  companies: ALL_PARTNERS, applications: seedApplications(NOW),
  apps: ALL_PARTNERS.flatMap((one) => record(one.id).apps.map((app) => ({ app, company: one }))),
  themes: ALL_PARTNERS.flatMap((one) => record(one.id).themes.map((theme) => ({ theme, company: one }))),
  referrals: ALL_PARTNERS.flatMap((one) => record(one.id).referrals.map((referral) => ({ referral, company: one }))),
})
const titles = (text: string, from = index()) => find(text, from).map((one) => one.title)

/* ── Search ── */

test('before anything is typed, the search offers what the partner can start', () => {
  assert.deepEqual(titles(''), ['Add an app', 'Send in a theme', 'Refer a customer', 'Create a sandbox account', 'Invite someone to your team'])
  assert.deepEqual(titles('', index('pennant-rye')), ['Refer a customer', 'Create a sandbox account', 'Invite someone to your team'])
  assert.deepEqual(titles('', index('dovetide', true)), ['Add an app', 'Invite someone to your team'], 'nothing is sent before the agreement is signed')
  assert.equal(titles('', maropost())[0], 'Overview', 'Maropost starts nothing there: its pages')
})

test('it finds pages by the words people use, and records by name or number', () => {
  assert.equal(titles('payouts')[0], 'Earnings')
  assert.equal(titles('bank account')[0], 'Settings')
  assert.equal(titles('users')[0], 'Team')
  assert.equal(titles('contract')[0], 'Partner agreement')
  assert.deepEqual(titles('fitline'), ['Fitline Sizes'])
  assert.deepEqual(titles('1042'), ['Slotwise Delivery'])
  assert.equal(titles('refer a customer').includes('Refer a customer'), true)
  assert.deepEqual(titles('zzz'), [])
  assert.deepEqual(titles('my apps', index('pennant-rye')), [], 'not a page the partner does not have')
})

test('Maropost finds every partner’s records', () => {
  const rows = find('quillmark', maropost())
  assert.equal(rows.some((one) => one.title === 'Quillmark Labs' && one.sectionLabel === 'Partners'), true)
  assert.equal(rows.filter((one) => one.sectionLabel === 'Apps').length, 3, 'the first three of each kind')
  assert.equal(find('approve', maropost())[0]!.title, 'Apps')
})

test('every page has words to be found by, and every row leads to a route that exists', () => {
  const router = fs.readFileSync(new URL('../../src/router/index.ts', import.meta.url), 'utf8')
  const all = [...ALL_PARTNERS.map((one) => index(one.id)), maropost()]
  for (const { pages } of all) for (const page of pages) assert.equal(page.about.length > 0 && page.words.length > 0, true, page.path)
  const places: PortalPlace[] = [
    ...all.flatMap(({ starts, records }) => [...starts, ...records.flatMap((shelf) => shelf.rows)].map((row) => row.to as PortalPlace)),
    ...ALL_PARTNERS.flatMap((one) => [...partnerTasks(record(one.id)).map((task) => task.to), ...firstSteps(one, record(one.id)).map((step) => step.to), ...activityOf(record(one.id)).map((news) => news.to)]),
  ]
  for (const name of new Set(places.map((place) => place.name))) assert.equal(router.includes(`name: '${name}'`), true, name)
})

test('only Home, and Maropost’s Overview, are lit on their own page alone', () => {
  assert.deepEqual(partnerMenu(company('quillmark')).groups.filter((group) => group.exact).map((group) => group.title), ['Home'])
  assert.deepEqual(adminMenu({}).groups.filter((group) => group.exact).map((group) => group.title), ['Overview'])
  assert.equal(pagesFor(company('quillmark')).length, 10)
})

/* ── The bell ── */

test('the bell tells what somebody else did, and the last week of it is new until it is read', () => {
  const activity = activityOf(record('quillmark'))
  const news = newsOf(activity, [], DAY)
  const said = news.map((one) => one.text)
  assert.equal(said.includes('Fitline Sizes needs changes'), true)
  assert.equal(said.some((text) => /was added|was sent for review|You referred|was created/.test(text)), false, 'not what the partner did itself')
  const fresh = news.filter((one) => !one.read)
  assert.equal(fresh.length > 0 && fresh.length < news.length, true)
  assert.equal(newsOf(activity, fresh.map((one) => one.id), DAY).every((one) => one.read), true)
  assert.deepEqual(activityOf(seedRecord('quillmark', new Date(2027, 0, 1, 10))).map((one) => one.id).sort(), activity.map((one) => one.id).sort(), 'what was read stays read the next day')
  assert.equal(newsOf(activityOf(record('dovetide')), [], DAY).some((one) => /waits for your signature/.test(one.text)), true)
})

test('what was read is kept with the rest, and an older book without it still opens', () => {
  assert.equal(isPortalBook({ ...newBook(), read: { quillmark: ['app-1046-3'] } }), true)
  assert.equal(isPortalBook(newBook()), true)
  assert.equal(isPortalBook({ ...newBook(), read: { quillmark: [3] } }), false)
})
