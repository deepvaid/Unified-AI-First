// The partner portal's top bar (src/partners/): what its search finds, on both sides, and what the bell tells.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { applicantCompany, applicantRecord } from '../../src/partners/applications.ts'
import { submitApp, withdrawApp } from '../../src/partners/apps.ts'
import { activityOf, newsOf } from '../../src/partners/activity.ts'
import type { PortalPlace } from '../../src/partners/activity.ts'
import { adminMenu, pagesFor, partnerMenu } from '../../src/partners/menu.ts'
import { approveProfile, setHidden } from '../../src/partners/maropost.ts'
import type { PartnerCompany } from '../../src/partners/model.ts'
import type { SearchIndex } from '../../src/partners/search.ts'
import { adminIndex, find, partnerIndex } from '../../src/partners/search.ts'
import { ALL_PARTNERS, seedRecord } from '../../src/partners/seeds.ts'
import { seedApplications } from '../../src/partners/seedsOffice.ts'
import { isPortalBook, newBook } from '../../src/partners/storage.ts'
import { firstSteps, partnerTasks } from '../../src/partners/tasks.ts'
import { withVisitorReview } from '../../src/partners/visitor.ts'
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
  accounts: ALL_PARTNERS.flatMap((one) => record(one.id).accounts.map((account) => ({ account, company: one }))),
})
const titles = (text: string, from = index()) => find(text, from).map((one) => one.title)

/* ── Search ── */

test('before anything is typed, the search offers what the partner can start', () => {
  assert.deepEqual(titles(''), ['Add an app', 'Send in a theme', 'Refer a customer', 'Ask for access to an account', 'Create a sandbox account', 'Invite someone to your team'])
  assert.deepEqual(titles('', index('pennant-rye')), ['Refer a customer', 'Ask for access to an account', 'Create a sandbox account', 'Invite someone to your team'])
  assert.deepEqual(titles('', index('dovetide', true)), ['Add an app', 'Invite someone to your team'], 'nothing is sent before the agreement is signed')
  assert.equal(titles('', maropost())[0], 'Overview', 'Maropost starts nothing there: its pages')
})

test('it finds pages by the words people use, and things to start by what their buttons say', () => {
  assert.equal(titles('payouts')[0], 'Earnings')
  assert.equal(titles('bank account')[0], 'Settings')
  assert.equal(titles('users')[0], 'Team')
  assert.equal(titles('contract')[0], 'Partner agreement')
  for (const [asked, start] of [['Add app', 'Add an app'], ['Create account', 'Create a sandbox account'], ['refer customer', 'Refer a customer'], ['send theme', 'Send in a theme'], ['upload theme', 'Send in a theme'], ['new referral', 'Refer a customer']] as const) {
    assert.equal(find(asked, index()).some((one) => one.kind === 'action' && one.title === start), true, asked)
  }
  assert.equal(titles('agency profiles', maropost())[0], 'Agency partners', 'what the page was called before')
  assert.deepEqual(titles('zzz'), [])
  assert.deepEqual(titles('my apps', index('pennant-rye')), [], 'not a page the partner does not have')
})

/** The one record a search is for, and where it leads. */
const lead = (text: string, from: SearchIndex, title: string) => find(text, from).find((one) => one.kind === 'nav' && one.title === title)?.to

test('a partner finds each kind of its records, by name or number', () => {
  assert.deepEqual(lead('fitline', index(), 'Fitline Sizes'), { name: 'PartnerApp', params: { appId: '1046' } })
  assert.deepEqual(titles('1042'), ['Slotwise Delivery'])
  assert.deepEqual(lead('fernbank', index(), 'Fernbank'), { name: 'PartnerTheme', params: { themeId: record('quillmark').themes.find((one) => one.name === 'Fernbank')!.id } })
  const { referrals, accounts } = record('quillmark')
  assert.deepEqual(lead(referrals[0]!.id, index(), referrals[0]!.company), { name: 'PartnerReferrals', query: { open: referrals[0]!.id } })
  assert.deepEqual(lead('workshop', index(), 'Quillmark workshop'), { name: 'PartnerAccounts', query: { open: accounts.find((one) => one.name === 'Quillmark workshop')!.id } })
  assert.equal(titles('fable and fern').includes('Fable & Fern Toys'), true, '"and" finds "&"')
  assert.equal(titles('fable & fern').includes('Fable & Fern Toys'), true)
})

test('Maropost finds every partner’s records, but no draft', () => {
  const all = maropost()
  assert.deepEqual(lead('quillmark', all, 'Quillmark Labs'), { name: 'PartnerAdminPartner', params: { companyId: 'quillmark' } })
  assert.deepEqual(lead('gable and main', all, 'Gable & Main'), { name: 'PartnerAdminPartners', query: { tab: 'applied', open: seedApplications(NOW).find((one) => one.business === 'Gable & Main')!.id } })
  assert.deepEqual(lead('fitline', all, 'Fitline Sizes'), { name: 'PartnerAdminApp', params: { appId: '1046' } })
  assert.equal((lead('fernbank', all, 'Fernbank') as PortalPlace).name, 'PartnerAdminThemes')
  assert.equal((lead('juniper row', all, 'Juniper Row Florist') as PortalPlace).name, 'PartnerAdminSubmissions')
  assert.deepEqual(lead('quillmark workshop', all, 'Quillmark workshop'), { name: 'PartnerAdminAccounts', query: { find: 'Quillmark workshop' } })
  assert.equal(find('approve', all)[0]!.title, 'Apps')
  const draft = record('quillmark').apps.find((app) => app.status === 'Draft')!
  assert.deepEqual([find(draft.name, all).length, find(draft.id, all).length], [0, 0], 'a draft stays with its partner')
})

test('the first three of a kind show, those with the name first', () => {
  const partners = find('par', maropost()).filter((one) => one.sectionLabel === 'Partners')
  assert.equal(partners.length, 3)
  assert.equal(partners[0]!.title, 'Parcel & Pine', 'before the partners whose kind holds the word')
  assert.equal(find('moor', maropost()).filter((one) => one.sectionLabel === 'Submissions')[0]!.title, 'Fenwick & Moor')
})

test('every page has words to be found by, and every row leads somewhere that exists', () => {
  const read = (file: string) => fs.readFileSync(new URL(`../../src/${file}`, import.meta.url), 'utf8')
  const router = read('router/index.ts')
  const settings = read('views/PartnerPortal/PartnerSettings.vue')
  const all = [...ALL_PARTNERS.map((one) => index(one.id)), maropost()]
  for (const { pages, starts } of all) {
    for (const page of pages) {
      assert.equal(page.about.length > 0 && page.words.length > 0, true, page.path)
      const [path, tab] = page.path.split('?tab=')
      const child = path!.replace(/^\/(partners|partner-admin)\/?/, '')
      assert.equal(router.includes(`path: '${child}'`) && (!tab || settings.includes(`key: '${tab}'`)), true, page.path)
    }
    for (const start of starts) assert.deepEqual((start.to as PortalPlace).query, { new: '1' }, start.title)
  }
  const places: PortalPlace[] = [
    ...all.flatMap(({ starts, records }) => [...starts, ...records.flatMap((shelf) => shelf.rows)].map((row) => row.to as PortalPlace)),
    ...ALL_PARTNERS.flatMap((one) => [...partnerTasks(record(one.id)).map((task) => task.to), ...firstSteps(one, record(one.id)).map((step) => step.to), ...activityOf(record(one.id)).map((news) => news.to)]),
  ]
  for (const name of new Set(places.map((place) => place.name))) assert.equal(router.includes(`name: '${name}'`), true, name)
})

test('only Home, and Maropost’s Overview, are lit on their own page alone', () => {
  assert.deepEqual(partnerMenu(company('quillmark')).groups.filter((group) => group.exact).map((group) => group.title), ['Home'])
  assert.deepEqual(adminMenu({}).groups.filter((group) => group.exact).map((group) => group.title), ['Overview'])
  assert.equal(pagesFor(company('quillmark')).length, 11)
})

/* ── The bell ── */

const news = (id: string, read: string[] = [], from = record(id)) => newsOf(activityOf(from), read, DAY)

test('the bell tells what somebody else did, all of it and nothing else', () => {
  assert.deepEqual(news('fennimoor').map((one) => one.text), [
    'Agency profile: Maropost asked for changes', 'Account Little Orchard Cider has a merchant who signed up', 'Tern Street Bakery is talking to our sales team',
    'Version 2 of the partner agreement waits for your signature', 'Little Orchard Cider signed with Maropost',
  ])
  assert.deepEqual(news('dovetide').map((one) => one.text), ['Version 1 of the partner agreement waits for your signature'], 'not that its founder joined')
  const said = news('quillmark').map((one) => one.text)
  for (const text of ['Fitline Sizes needs changes', 'Packline Labels is approved', 'Fernbank needs changes', 'Account Saltmarsh Surf could not be created', 'Fable & Fern Toys came through your autumn-webinar link', 'Harbour Lane Books gave your agency 5 stars', 'Agency profile: in the partner directory']) assert.equal(said.includes(text), true, text)
  assert.equal(said.some((text) => /was added|was sent for review|You referred|You took|was created|was offered|was invited|store$/.test(text)), false, 'not what the partner did itself')
  assert.equal(activityOf(record('quillmark')).some((one) => /was sent for review/.test(one.text)), true, 'Home tells that too')
})

test('the last week is new until it is read, and what is older than 60 days is gone', () => {
  const on = (days: number) => ({ id: `${days}`, icon: '', text: '', to: { name: '' }, date: localDateKey(new Date(2026, 11, 31 - days)) })
  assert.deepEqual(newsOf([on(0), on(7), on(8), on(60), on(61)], [], DAY).map((one) => [one.id, one.read]), [['0', false], ['7', false], ['8', true], ['60', true]])
  const fresh = news('quillmark').filter((one) => !one.read).map((one) => one.id)
  assert.equal(news('quillmark', fresh).every((one) => one.read), true)
  const ids = activityOf(record('quillmark')).map((one) => one.id)
  assert.equal(new Set(ids).size, ids.length)
  assert.deepEqual(activityOf(seedRecord('quillmark', new Date(2027, 0, 1, 10))).map((one) => one.id).sort(), [...ids].sort(), 'what was read stays read the next day')
})

test('an agency hears what Maropost does with its profile', () => {
  const sent = record('fennimoor')
  const approved = approveProfile({ ...sent.profile!, status: 'Pending approval' }, DAY)
  assert.equal(news('fennimoor', [], { ...sent, profile: approved })[0]!.text, 'Agency profile: in the partner directory')
  assert.equal(news('fennimoor', [], { ...sent, profile: setHidden(approved, true, DAY) })[0]!.text, 'Agency profile: taken out of the directory')
})

test('what a partner sends and takes back is no news to it', () => {
  const own = record('quillmark')
  const asked = own.apps.find((app) => app.status === 'Changes requested')!
  const back = withdrawApp(submitApp({ ...asked, requests: asked.requests.map((one) => ({ ...one, done: true })) }, DAY), DAY)
  const after = { ...own, apps: own.apps.map((app) => (app.id === asked.id ? back : app)) }
  assert.deepEqual(news('quillmark', [], after).map((one) => one.text), news('quillmark').map((one) => one.text))
  assert.equal(activityOf(after)[0]!.text, `You took ${asked.name} back`)
})

test('each review of one store is read by itself, and a changed one is new again', () => {
  const own = record('quillmark')
  const reviewed = (rating: number, reviews = own.apps[0]!.reviews) => withVisitorReview(reviews, rating, 'They came when they said they would.', DAY)
  const first = { ...own, apps: own.apps.map((app, at) => (at ? app : { ...app, reviews: reviewed(5) })), profile: { ...own.profile!, reviews: reviewed(1, own.profile!.reviews) } }
  const mine = (from: typeof own, read: string[] = []) => news('quillmark', read, from).filter((one) => one.text.startsWith('Scooter Village'))
  const [one, other] = mine(first)
  assert.notEqual(one!.id, other!.id)
  assert.deepEqual(mine(first, [one!.id]).map((row) => row.read), [true, false])
  const changed = { ...first, apps: first.apps.map((app, at) => (at ? app : { ...app, reviews: reviewed(2, app.reviews) })) }
  assert.deepEqual(mine(changed, [one!.id, other!.id]).map((row) => [row.text.endsWith('2 stars'), row.read]).sort(), [[false, true], [true, false]])
})

test('what happens in one day is told newest first', () => {
  const own = record('fennimoor')
  const referral = { ...own.referrals[0]!, id: 'R-2000', company: 'March Fair Tea', via: 'spring-tasting', stage: 'Live' as const, dates: { Submitted: DAY, 'In talks': DAY, Won: DAY, Live: DAY } }
  const today = (order: string[] = []) => activityOf({ ...own, referrals: [referral, ...own.referrals] }, order).filter((one) => one.date === DAY).map((one) => one.text)
  assert.deepEqual(today(), ['March Fair Tea is live', 'March Fair Tea signed with Maropost', 'March Fair Tea is talking to our sales team', 'March Fair Tea came through your spring-tasting link'])
  assert.equal(today(['R-2000-Live', 'R-2000-Submitted'])[0], 'March Fair Tea came through your spring-tasting link', 'the order it happened in, when that is known')
})

test('a new partner that asked for other terms hears of them on the day Maropost says yes, and one that accepted the standard ones has signed', () => {
  const applied = { ...seedApplications(NOW)[0]!, applied: localDateKey(new Date(2026, 10, 2)), status: 'Approved' as const, answered: DAY }
  assert.equal(applicantCompany(applied).tier, 'Select')
  assert.deepEqual(news('', [], applicantRecord({ ...applied, ownTerms: { commission: 0.1 } })).map((one) => [one.date, one.read]), [[DAY, false]])
  assert.deepEqual(news('', [], applicantRecord(applied)), [])
})

test('what was read is kept with the rest, and an older book without it still opens', () => {
  assert.equal(isPortalBook({ ...newBook(), read: { quillmark: ['app-1046-3'] } }), true)
  assert.equal(isPortalBook(newBook()), true)
  assert.equal(isPortalBook({ ...newBook(), read: { quillmark: [3] } }), false)
  const own = record('quillmark')
  const kept = (changed: unknown) => isPortalBook({ ...newBook(), changed: { quillmark: { ...own, ...(changed as object) } } })
  assert.equal(kept({}), true)
  assert.equal(kept({ referrals: own.referrals.map((one) => ({ ...one, dates: { ...one.dates, Submitted: null } })) }), false, 'a date that is no date would stop every page')
  assert.equal(kept({ profile: { ...own.profile, events: [{ date: DAY, status: 'Draft', note: 3 }] } }), false)
})
