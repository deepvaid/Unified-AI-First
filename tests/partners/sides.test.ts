// The other sides of the partner portal (src/partners/): the app store, the agency directory, the merchant's
// apps and reviews, and Maropost's reviews, submissions and funnels.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { PartnerApp } from '../../src/partners/apps.ts'
import { agentChecks, storesAt, submitApp } from '../../src/partners/apps.ts'
import { appAt, everyApp, findApps, inAppStore, othersLike, storeCategories } from '../../src/partners/appStore.ts'
import type { AgencyQuery } from '../../src/partners/directory.ts'
import { AGENCIES_A_PAGE, agencyAt, agencyPage, filterChoices, findAgencies, fitsNeeds, listedAgencies, needsIn, noChoice, orderNote } from '../../src/partners/directory.ts'
import { commissionOf, statementsFor, sumOf } from '../../src/partners/earnings.ts'
import { termsOf } from '../../src/partners/rates.ts'
import {
  approveApp, approveProfile, approvedByAgent, askForChanges, askProfileChanges, canApprove, changedParts, checkState, daysBetween, daysText, daysToWin, moveReferral, personChecks,
  pipeline, profileChanges, profileQueue, referralFunnel, rejectProfile, reviewFigures, sentOn, setHidden, setSeen, startTesting, suggestedRequests, waitsOf, withMaropost,
} from '../../src/partners/maropost.ts'
import type { Sender } from '../../src/partners/model.ts'
import { SENDERS, ratingOf, refersCustomers, senderOf, slugOf } from '../../src/partners/model.ts'
import { inDirectory, lastAnswer, profileState, saveProfile, submitProfile, withdrawProfile } from '../../src/partners/profile.ts'
import { ALL_PARTNERS, seedRecord } from '../../src/partners/seeds.ts'
import { VISITOR, monthlyCharge, planOf, reviewProblems, startingInstalls, visitorReview, withStore, withVisitorReview } from '../../src/partners/visitor.ts'
import { partnerTasks } from '../../src/partners/tasks.ts'
import { localDateKey } from '../../src/utils/localDate.ts'

const TODAY = new Date(2026, 11, 31, 10)
const DAY = localDateKey(TODAY)
const everyone = ALL_PARTNERS.map((company) => ({ company, record: seedRecord(company.id, TODAY) }))
const made = everyone.flatMap(({ company, record }) => record.apps.map((app) => ({ app, company })))
const agencies = everyone.flatMap(({ company, record }) => (record.profile ? [{ company, profile: record.profile }] : []))
const app = (name: string): PartnerApp => made.find((one) => one.app.name === name)!.app
/** The directory with nothing asked yet. */
const everyAgency = (): AgencyQuery => ({ text: '', chosen: noChoice(), sort: 'recommended' })
const names = (list: { app: PartnerApp }[]) => list.map((one) => one.app.name)

/* ── App store ── */

test('the app store holds live apps only, most used first', () => {
  const all = findApps(made, everyApp())
  assert.equal(all.length, inAppStore(made).length)
  assert.ok(all.length >= 9)
  assert.ok(all.every(({ app: one }) => one.status === 'Live'))
  assert.equal(names(all)[0], 'Starling Reviews')
  assert.ok(!names(all).includes('Packline Labels'), 'approved is not live yet')
})

test('a search reads names, makers and what an app does, and filters add up', () => {
  assert.deepEqual(names(findApps(made, { ...everyApp(), text: 'gift message' })), ['Giftwell Notes'])
  assert.deepEqual(names(findApps(made, { ...everyApp(), text: 'quillmark' })).sort(), ['Giftwell Notes', 'Slotwise Delivery'])
  const free = findApps(made, { ...everyApp(), category: 'Shipping and delivery', free: true })
  assert.deepEqual(names(free), ['Parcelwatch Tracking'])
  assert.deepEqual(findApps(made, { ...everyApp(), text: 'zzz' }), [])
  assert.equal(names(findApps(made, { ...everyApp(), sort: 'newest' }))[0], 'Winback Letters')
})

test('categories come from the apps in the store, and add up to them', () => {
  const categories = storeCategories(made)
  assert.equal(categories.reduce((total, one) => total + one.count, 0), inAppStore(made).length)
  assert.ok(categories.every((one) => one.count > 0))
})

test('an app has an address of its own, and suggests others that are near it', () => {
  const found = appAt(made, 'slotwise-delivery')!
  assert.equal(found.app.id, '1042')
  assert.equal(appAt(made, 'packline-labels'), undefined, 'not in the store')
  const near = names(othersLike(made, found))
  assert.equal(near[0], 'Giftwell Notes')
  assert.ok(near.includes('Parcelwatch Tracking'))
  assert.ok(!near.includes('Slotwise Delivery'))
  assert.ok(!names(othersLike(made, found, { 1043: {} })).includes('Giftwell Notes'), 'the store has it')
  assert.equal(slugOf('Cobble & Quay'), 'cobble-quay')
})

test('every app in the store is suggested somewhere, and none is suggested everywhere', () => {
  const live = inAppStore(made)
  const times = new Map(live.map((one) => [one.app.name, 0]))
  for (const one of live) {
    const near = othersLike(made, one)
    assert.equal(near.length, 3, one.app.name)
    for (const { app: { name } } of near) times.set(name, times.get(name)! + 1)
  }
  for (const [name, count] of times) assert.ok(count > 0 && count < live.length - 1, `${name}: ${count}`)
})

/* ── The merchant ── */

test('installing and removing an app moves the store count and the bill', () => {
  const before = app('Slotwise Delivery')
  const with1 = withStore(before, 'growth', 1)
  assert.equal(storesAt(with1), storesAt(before) + 1)
  assert.equal(storesAt(with1, 1), storesAt(before, 1), 'last month stays as it was')
  assert.equal(storesAt(withStore(with1, 'growth', -1)), storesAt(before))
  const fresh = withStore(app('Packline Labels'), 'standard', 1)
  assert.equal(storesAt(fresh), 1, 'an app nobody had')
  const now = (one: PartnerApp) => statementsFor({ apps: [one], referrals: [] }, TODAY, () => termsOf({ types: ['app'], tier: 'Select' })).at(-1)!
  assert.equal(now(with1).sales - now(before).sales, 49)
})

test('the bill is the plans of the installed apps', () => {
  const installs = startingInstalls(TODAY)
  const apps = made.map((one) => one.app)
  assert.equal(monthlyCharge(apps, installs), 33)
  for (const [id, install] of Object.entries(installs)) assert.ok(planOf(apps.find((one) => one.id === id)!, install), id)
  assert.equal(monthlyCharge(apps, { ...installs, 1042: { planId: 'growth', since: DAY } }), 82)
})

test('a store writes one review, which can be changed, and a changed one waits for a new reply', () => {
  assert.deepEqual(Object.keys(reviewProblems(0, 'short')), ['rating', 'text'])
  assert.deepEqual(reviewProblems(4, 'Does what we hoped it would do.'), {})
  const first = withVisitorReview(app('Giftwell Notes').reviews, 5, ' Lovely cards, our customers tell us so. ', DAY)
  assert.equal(first.length, app('Giftwell Notes').reviews.length + 1)
  assert.equal(visitorReview(first)!.text, 'Lovely cards, our customers tell us so.')
  const answered = first.map((review) => (review.store === VISITOR.store ? { ...review, reply: { text: 'Thanks', date: DAY } } : review))
  const second = withVisitorReview(answered, 2, 'The last batch of cards was cut off.', DAY)
  assert.equal(second.length, first.length)
  assert.equal(visitorReview(second)!.rating, 2)
  assert.equal('reply' in visitorReview(second)!, false)
  assert.ok(made.every((one) => !visitorReview(one.app.reviews)), 'it has written none at first')
})

/* ── The directory ── */

test('the directory shows approved agencies: the highest tier first, then by rating and number of reviews', () => {
  const all = findAgencies(agencies, everyAgency())
  assert.deepEqual(all.map(({ company }) => company.name), ['Larkfield Digital', 'Wrenhollow', 'Saltbriar Commerce', 'Quillmark Labs', 'Stonecrop Studio', 'Hearthside Digital', 'Ternbridge', 'Paper Lantern Works'])
  const average = (name: string) => ratingOf(all.find(({ company }) => company.name === name)!.profile.reviews)!
  assert.deepEqual([average('Wrenhollow'), average('Larkfield Digital')], [{ average: 5, count: 2 }, { average: 4.8, count: 4 }], 'a 5.0 from two reviews does not stand above a 4.8 from four')
  assert.ok(all.every(({ profile }) => inDirectory(profile)))
  const absent = ['Fennimoor Studio', 'Cobble & Quay']
  assert.ok(all.every(({ company }) => !absent.includes(company.name)), 'not approved yet')
  const hearthside = agencyAt(agencies, 'hearthside-digital')!
  assert.ok(!hearthside.fields.services.includes('B2B stores'), 'a new version does not show before it is approved')
  assert.equal(agencyAt(agencies, 'cobble-quay'), undefined)
})

test('directory filters: any value within one, something in each of several', () => {
  const by = (chosen: Partial<ReturnType<typeof noChoice>>) => findAgencies(agencies, { ...everyAgency(), chosen: { ...noChoice(), ...chosen } }).map((one) => one.company.name)
  assert.deepEqual(by({ countries: ['Australia', 'India'] }).sort(), ['Hearthside Digital', 'Paper Lantern Works'])
  assert.deepEqual(by({ countries: ['Canada', 'United Kingdom'], services: ['Theme design'] }), ['Larkfield Digital', 'Stonecrop Studio'])
  assert.deepEqual(by({ tiers: ['Platinum'], countries: ['India'] }), [])
})

test('the directory understands a sentence, and says what of it an agency meets', () => {
  const ask = (text: string) => findAgencies(agencies, { ...everyAgency(), text })
  const who = (text: string) => ask(text).map((one) => one.company.name)
  const text = 'a redesign for a fashion shop in Canada'
  assert.deepEqual(needsIn(text).map((need) => need.value), ['Theme design', 'Fashion and apparel', 'Canada'])
  assert.deepEqual(who(text), ['Larkfield Digital'], 'the country and the service both count')
  assert.deepEqual(fitsNeeds(ask(text)[0]!, text), ['Theme design', 'Fashion and apparel', 'Canada'])
  assert.deepEqual(who('move my store from Shopify'), ['Larkfield Digital', 'Quillmark Labs'])
  assert.deepEqual(who('theme for a wine shop in Germany'), ['Stonecrop Studio'])
  assert.deepEqual(who('Quillmark'), ['Quillmark Labs'], 'a name still finds its agency')
  assert.deepEqual(who('Ashgrove'), ['Larkfield Digital'], 'and so does a store it built')
  assert.deepEqual(needsIn('help us sell more').length, 0, '"us" is not a country')
  assert.deepEqual(needsIn('agencies in the US').map((need) => need.value), ['United States'])
  for (const words of ['a store in the US', 'a store in the usa', 'a store in america']) assert.deepEqual(who(words), ['Larkfield Digital', 'Quillmark Labs'], `${words}: "us" is in "business" too, the country has to fit`)
  assert.deepEqual(who('zzz'), [])
  // Filters beside the search count the same agencies.
  assert.equal(filterChoices(agencies, { ...everyAgency(), text }, 'services').every((choice) => choice.count === 1), true)
})

test('the directory says who comes first, unless the order speaks for itself', () => {
  assert.equal(orderNote(everyAgency()), 'Highest tier first, then rating and number of reviews. Maropost sets the tier.')
  assert.equal(orderNote({ ...everyAgency(), text: 'a redesign' }), 'Best match first, then tier, then rating and number of reviews.')
  assert.equal(orderNote({ ...everyAgency(), sort: 'rating' }), 'By rating and number of reviews.', 'a 4.8 can stand above a 5.0')
  for (const sort of ['price', 'name'] as const) assert.equal(orderNote({ ...everyAgency(), sort }), '')
  const text = 'training for a fashion shop'
  const first = (typed: string) => findAgencies(agencies, { ...everyAgency(), text: typed })[0]!.company.name
  assert.deepEqual(['works', 'hea', 'quill'].map(first), ['Paper Lantern Works', 'Hearthside Digital', 'Quillmark Labs'], 'a name that was typed is the best match, whatever its tier')
  const met = findAgencies(agencies, { ...everyAgency(), text }).map((one) => fitsNeeds(one, text).length)
  assert.deepEqual(met, [...met].sort((a, b) => b - a), 'who meets more of it stands above a higher tier')
  assert.ok(new Set(met).size > 1)
})

test('of two agencies rated alike, the one with more reviews comes first', () => {
  const [one] = listedAgencies(agencies)
  const rated = (name: string, count: number, rating = 4) => ({ company: { ...one!.company, id: name, name }, profile: { ...one!.profile, reviews: Array.from({ length: count }, () => ({ ...one!.profile.reviews[0]!, rating })) } })
  const two = [rated('A', 1), rated('B', 50)]
  for (const sort of ['recommended', 'rating'] as const) assert.deepEqual(findAgencies(two, { ...everyAgency(), sort }).map(({ company }) => company.name), ['B', 'A'], sort)
})

test('each tier has a heading while nothing is asked, and only then', () => {
  const headings = (query: AgencyQuery) => agencyPage(findAgencies(agencies, query), query, 1).map(({ tier, agencies: shown }) => [tier?.name, tier?.count, shown.length])
  assert.deepEqual(headings(everyAgency()), [['Platinum', 3, 3], ['Premier', 2, 2], ['Plus', 2, 2], ['Select', 1, 1]])
  assert.deepEqual(headings({ ...everyAgency(), sort: 'price' }), [[undefined, undefined, 8]])
  assert.deepEqual(headings({ ...everyAgency(), text: 'training' }).map(([tier]) => tier), [undefined])
  assert.deepEqual(headings({ ...everyAgency(), chosen: { ...noChoice(), countries: ['India'] } }), [['Select', 1, 1]])
})

test('thousands of agencies stand a page at a time, each once and in the same order', () => {
  const many = Array.from({ length: 2000 }, (_, index) => {
    const one = listedAgencies(agencies)[index % 8]!
    return { ...one, company: { ...one.company, id: `${one.company.id}-${index}`, name: `${one.company.name} ${index}` } }
  })
  const found = findAgencies(many, everyAgency())
  assert.equal(found.length, 2000)
  const pages = Array.from({ length: 2000 / AGENCIES_A_PAGE }, (_, index) => agencyPage(found, everyAgency(), index + 1))
  assert.deepEqual(pages.flatMap((groups) => groups.flatMap((group) => group.agencies)), found)
  assert.deepEqual(pages[0]!.map(({ tier, agencies: shown }) => [tier, shown.length]), [[{ name: 'Platinum', count: 750 }, AGENCIES_A_PAGE]], 'the heading counts every page')
  assert.deepEqual(pages[37]!.map(({ tier, agencies: shown }) => [tier!.name, shown.length]), [['Platinum', 10], ['Premier', 10]], 'a page can hold the end of one tier and the start of the next')
  assert.deepEqual(agencyPage(found, everyAgency(), 101), [])
})

test('agencies can be put in order of price, the ones that do not say last', () => {
  const prices = findAgencies(agencies, { ...everyAgency(), sort: 'price' }).map((one) => one.fields.projectsFrom || Infinity)
  assert.deepEqual(prices, [...prices].sort((a, b) => a - b))
})

test('a filter says how many agencies each value would show, and keeps a chosen one that finds nobody', () => {
  const query = { ...everyAgency(), chosen: { ...noChoice(), countries: ['India'] } }
  const services = filterChoices(agencies, query, 'services')
  assert.deepEqual(services.map((one) => one.value).sort(), ['Store set-up', 'Theme design', 'Training'])
  assert.ok(services.every((one) => one.count === 1))
  const countries = filterChoices(agencies, query, 'countries')
  assert.ok(countries.find((one) => one.value === 'Canada')!.count > 0, 'other countries can still be added')
  const nobody = { ...query, chosen: { ...query.chosen, tiers: ['Platinum'] } }
  assert.deepEqual(filterChoices(agencies, nobody, 'countries').find((one) => one.value === 'India'), { value: 'India', count: 0 })
  assert.deepEqual(filterChoices(agencies, everyAgency(), 'tiers').map((one) => one.value), ['Platinum', 'Premier', 'Plus', 'Select'])
  assert.equal(listedAgencies(agencies).length, findAgencies(agencies, everyAgency()).length)
})

/* ── Maropost: apps ── */

test('a person starts testing, ticks what the agent left, and only then approves', () => {
  const sent = app('Cartwheel Upsells')
  assert.deepEqual(personChecks(sent).map((check) => check.id), ['edit'])
  assert.equal(approveApp(sent, DAY), sent)
  const testing = startTesting(sent, DAY)
  assert.equal(testing.status, 'In review')
  assert.equal(canApprove(testing), false)
  const seen = setSeen(testing, 'edit', true)
  assert.equal(checkState(seen, agentChecks(seen).find((check) => check.id === 'edit')!), 'seen')
  assert.equal(canApprove(setSeen(seen, 'edit', false)), false)
  const approved = approveApp(seen, DAY)
  assert.equal(approved.status, 'Approved')
  assert.equal(approved.events[0]!.date, DAY)
})

test('the agent approves by itself only what leaves nothing to a person', () => {
  const plain = app('Till Talk Surveys')
  const returned = { ...plain, requests: [{ id: 'r1', text: 'Say what it costs', done: true }] }
  assert.equal(approvedByAgent(returned, DAY), returned, 'what a person asked for, a person reads')
  assert.deepEqual(personChecks(plain), [])
  assert.equal(approvedByAgent(plain, DAY).status, 'Approved')
  const edits = app('Cartwheel Upsells')
  assert.equal(approvedByAgent(edits, DAY), edits)
  const draft = app('Shelfnote Alerts')
  assert.equal(approvedByAgent(draft, DAY), draft)
})

test('asking for changes needs something to ask, and clears what a person had ticked when it comes back', () => {
  const testing = setSeen(app('Palette Swatches'), 'edit', true)
  assert.equal(askForChanges(testing, ['  '], DAY), testing)
  const asked = askForChanges(testing, ['Add a second picture.', ' ', 'Say how to undo it.'], DAY)
  assert.equal(asked.status, 'Changes requested')
  assert.deepEqual(asked.requests.map((request) => request.text), ['Add a second picture.', 'Say how to undo it.'])
  const back = submitApp({ ...asked, requests: asked.requests.map((request) => ({ ...request, done: true })) }, DAY)
  assert.equal(back.status, 'Submitted')
  assert.deepEqual(back.seen, [])
  assert.ok(suggestedRequests(app('Bundlewright')).some((text) => text.includes('before the app changes it')))
  assert.deepEqual(suggestedRequests({ ...app('Till Talk Surveys'), pictures: ['art:chart', 'art:list'] }), [])
})

test('the pipeline holds every app but drafts, the longest waiting first', () => {
  const stages = pipeline(made, DAY)
  assert.deepEqual(stages.map((stage) => stage.status), ['Submitted', 'In review', 'Changes requested', 'Approved', 'Frozen', 'Live'])
  assert.equal(stages.reduce((total, stage) => total + stage.cards.length, 0), made.filter((one) => one.app.status !== 'Draft').length)
  for (const stage of stages) {
    const days = stage.cards.map((card) => card.days)
    assert.deepEqual(days, [...days].sort((a, b) => (stage.status === 'Live' ? a - b : b - a)), stage.status)
  }
  const { withUs, longest, daysToApprove } = reviewFigures(made, made.filter(({ app }) => withMaropost(app)), DAY)
  assert.equal(withUs, 4)
  assert.equal(longest, 8, 'counted from the day it was sent, not from its last step')
  assert.ok(daysToApprove! > 0)
  assert.equal(reviewFigures([], [], DAY).daysToApprove, null)
  assert.equal(daysBetween('2026-10-20', '2026-11-05'), 16, 'over a change of the clocks')
})

/* ── Maropost: profiles ── */

test('an approved profile goes into the directory, with what changed named first', () => {
  const waiting = agencies.find((one) => one.company.id === 'hearthside')!.profile
  assert.deepEqual(changedParts(waiting), ['One-line summary', 'Services', 'Industries'])
  const approved = approveProfile(waiting, DAY)
  assert.equal(approved.status, 'Published')
  assert.equal(approved.listedOn, DAY)
  assert.ok(approved.listed!.services.includes('B2B stores'))
  assert.deepEqual(changedParts(approved), [])
  assert.equal(approveProfile(approved, DAY), approved)
})

test('a changed price and new work are said in words', () => {
  const profile = agencies.find((one) => one.company.name === 'Quillmark Labs')!.profile
  const work = { store: 'Tidemark', what: 'A first store', picture: 'art:storefront', hue: 'sky' as const }
  const changes = profileChanges({ ...profile, fields: { ...profile.fields, projectsFrom: 0, work: [...profile.fields.work.slice(1), work] } })
  assert.deepEqual(changes.map((change) => change.label), ['Price of a project', 'Work'])
  assert.deepEqual(changes[0]!.lines.map((line) => line.text), ['From $4,000', 'Not said'])
  assert.deepEqual(changes[1]!.lines, [{ says: 'Added', text: 'Tidemark: A first store' }, { says: 'Removed', text: 'Harbour Lane Books: 14,000 titles moved over a weekend' }])
})

test('a profile goes back or is refused with a reason, and the listed version stays', () => {
  const waiting = agencies.find((one) => one.company.id === 'hearthside')!.profile
  assert.equal(askProfileChanges(waiting, ' ', DAY), waiting)
  const back = askProfileChanges(waiting, 'Name the B2B stores you built.', DAY)
  assert.equal(back.status, 'Changes requested')
  assert.equal(back.note, 'Name the B2B stores you built.')
  assert.equal(inDirectory(back), true)
  const first = agencies.find((one) => one.company.id === 'cobble-quay')!.profile
  const refused = rejectProfile(first, 'Not an agency.', DAY)
  assert.equal(refused.status, 'Rejected')
  assert.equal(inDirectory(refused), false)
})

test('a profile taken out of the directory comes back as it was, and edits do not sneak it in', () => {
  const published = agencies.find((one) => one.company.id === 'larkfield')!.profile
  const out = setHidden(published, true, DAY)
  assert.equal(inDirectory(out), false)
  assert.equal(profileState(out, (day) => day).status, 'Unpublished')
  assert.equal(inDirectory(setHidden(out, false, DAY)), true)
  const edited = saveProfile(out, { ...out.fields, summary: 'Changed' })
  assert.equal(inDirectory(edited), false)
  assert.equal(profileState(edited, (day) => day).status, 'Draft')
  assert.equal(inDirectory(approveProfile(submitProfile(edited, DAY), DAY)), true, 'approved again')
  assert.equal(profileQueue(agencies)[0]!.profile.status, 'Pending approval')
})

/* ── Maropost: what waits ── */

test('what waits is worked through by how late it is, each by its own clock', () => {
  const since = (days: number) => localDateKey(new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate() - days))
  const waits = waitsOf([{ id: 'a', name: 'On time', since: since(6) }, { id: 'b', name: 'Late', since: since(5), most: 3 }, { id: 'c', name: 'Just late', since: since(7) }, { id: 'd', name: 'New', since: DAY }], DAY)
  assert.deepEqual(waits.map((one) => [one.name, one.days, one.late]), [['Late', 5, true], ['Just late', 7, true], ['On time', 6, false], ['New', 0, false]])
  assert.deepEqual([daysText(0), daysText(1), daysText(9)], ['today', '1 day', '9 days'])
})

test('a new version waits from the day it was sent, whatever Maropost does with the page meanwhile', () => {
  const { profile } = seedRecord('hearthside', TODAY)
  const sent = sentOn(profile!)
  assert.equal(sentOn(setHidden(profile!, true, DAY)), sent)
})

test('a refused theme reads why on Home, and one with a newer version waiting is still in the store', () => {
  const own = seedRecord('quillmark', TODAY)
  const quayside = own.themes.find((one) => one.name === 'Quayside')!
  assert.deepEqual([quayside.status, quayside.live], ['In review', '1.2.0'])
  const refused = { ...quayside, status: 'Rejected' as const, note: 'The menu does not open with the keyboard.' }
  const task = partnerTasks({ ...own, themes: [refused] }).find((one) => one.id === `theme-refused-${quayside.id}`)
  assert.deepEqual([task?.title, task?.detail], ['Your theme Quayside was not accepted', 'The menu does not open with the keyboard.'])
})

test('a refused agency reads why on Home', () => {
  const own = seedRecord('fennimoor', TODAY)
  const refused = rejectProfile({ ...own.profile!, status: 'Pending approval' }, 'We look for agencies that have built a store.', DAY)
  const task = partnerTasks({ ...own, profile: refused }).find((one) => one.id === 'profile-changes')
  assert.deepEqual([task?.title, task?.detail, task?.group], ['Your agency profile was not accepted', 'We look for agencies that have built a store.', 'now'])
})

test('a refusal stands until the next answer, also after a change and a take-back', () => {
  const own = seedRecord('fennimoor', TODAY).profile!
  const refused = rejectProfile({ ...own, status: 'Pending approval' }, 'We look for agencies that have built a store.', DAY)
  const changed = saveProfile(refused, { ...refused.fields, phone: '+44 117 555 0101' })
  assert.deepEqual([changed.status, lastAnswer(changed)], ['Draft', 'Rejected'])
  const back = withdrawProfile(submitProfile(changed, DAY), DAY)
  assert.deepEqual([back.status, lastAnswer(back)], ['Draft', 'Rejected'], 'nobody asked for changes')
  assert.equal(withdrawProfile(submitProfile({ ...own, status: 'Changes requested' }, DAY), DAY).status, 'Changes requested')
})

/* ── Maropost: submissions ── */

test('a submission moves one step at a time, and a customer needs what it pays', () => {
  const { referrals } = seedRecord('quillmark', TODAY)
  const fresh = referrals.find((one) => one.stage === 'Submitted')!
  assert.equal(moveReferral(fresh, 'Won', DAY, 500), fresh)
  const talks = moveReferral(fresh, 'In talks', DAY)
  assert.equal(talks.dates['In talks'], DAY)
  assert.equal(moveReferral(talks, 'Won', DAY), talks)
  const won = moveReferral(talks, 'Won', DAY, 500)
  const premier = termsOf({ types: ['agency'], tier: 'Premier' })
  assert.equal(commissionOf(won, premier, DAY), 100)
  assert.equal(statementsFor({ apps: [], referrals: [won] }, TODAY, () => premier).at(-1)!.commission, 100)
  const live = moveReferral(won, 'Live', DAY)
  assert.equal(live.monthly, 500)
  assert.equal(moveReferral(live, 'Not won', DAY), live)
})

test('the funnel counts who got at least that far', () => {
  const all = everyone.flatMap((one) => one.record.referrals)
  const funnel = referralFunnel(all)
  assert.equal(funnel[0]!.count, all.length)
  assert.equal(funnel[0]!.share, null)
  for (let step = 1; step < funnel.length; step++) assert.ok(funnel[step]!.count <= funnel[step - 1]!.count)
  assert.equal(funnel[2]!.share, Math.round((funnel[2]!.count / funnel[1]!.count) * 100))
  assert.ok(daysToWin(all)! > 0)
  assert.deepEqual(referralFunnel([]).map((step) => step.share), [null, 0, 0, 0])
})

test('agencies and Trusted Advisors have a funnel of their own, and every customer is in one of them', () => {
  const of = (key: Sender) => everyone.filter(({ company }) => refersCustomers(company) && senderOf(company) === key)
  const [agency, advisor] = SENDERS.map(({ key }) => of(key).flatMap(({ record }) => record.referrals))
  assert.equal(agency!.length + advisor!.length, everyone.flatMap(({ record }) => record.referrals).length)
  assert.ok(advisor!.length >= 10 && referralFunnel(advisor!).every((step) => step.count > 0))
  const both = ALL_PARTNERS.find(({ types }) => types.includes('agency') && types.includes('advisor'))!
  assert.equal(senderOf(both), 'agency', 'it earns as one')
  for (const { company, record } of of('advisor')) assert.deepEqual([termsOf(company).commission, termsOf(company).months, record.profile], [0.1, 12, null], company.name)
})

test('what Maropost owes its partners is the sum of their statements', () => {
  const month = everyone.map(({ company, record }) => statementsFor(record, TODAY, () => termsOf(company)).at(-1)!)
  assert.ok(Math.abs(sumOf(month, 'sales') - sumOf(month, 'maropostShare') - sumOf(month, 'apps')) < 0.011)
  assert.ok(Math.abs(sumOf(month, 'apps') + sumOf(month, 'commission') - sumOf(month, 'total')) < 0.011)
})
