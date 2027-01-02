// The partner portal's rules (src/partners/): what an app and an agency profile need before they are sent,
// the statuses they go through, referrals, earnings, what Home asks for, the sample companies and what
// the browser keeps.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { PartnerApp } from '../../src/partners/apps.ts'
import {
  APP_CATEGORIES, LISTING_PARTS, accessLocked, agentChecks, appNameProblem, appSalesAt, appSlug, canSubmit, listingGaps, listingLocked, liveKey, maskedKey,
  appLater, newApp, nextAppId, priceFrom, publishApp, sandboxKey, storesAt, submitApp, withdrawApp,
} from '../../src/partners/apps.ts'
import { APP_DRAWINGS, pictureSrc } from '../../src/partners/appArt.ts'
import { EARLIER, commissionOf, earnedThisYear, monthsAfter, monthsTo, nextPayout, payoutDay, payoutMonths, shareLine, soldBy, sourcesOf, statementsFor } from '../../src/partners/earnings.ts'
import { saveDetails } from '../../src/partners/office.ts'
import { termsOf } from '../../src/partners/rates.ts'
import { ratingOf, ratingSplit, refersCustomers, sellsApps, siteHost, typesText, withReply } from '../../src/partners/model.ts'
import { INDUSTRIES, LANGUAGES, COUNTRIES, MAROPOST_PRODUCTS, SERVICES, canSubmitProfile, hasNewVersion, newProfile, profileGaps, saveProfile, submitProfile, withdrawProfile } from '../../src/partners/profile.ts'
import { blankReferral, isCustomer, newReferral, nextReferralId, referralProblems, sameCustomer, stageDate } from '../../src/partners/referrals.ts'
import { ALL_PARTNERS, PARTNER_COMPANIES, seedRecord } from '../../src/partners/seeds.ts'
import { seedApplications, seedApprovals } from '../../src/partners/seedsOffice.ts'
import { isPortalBook, newBook, usableBook } from '../../src/partners/storage.ts'
import { appNext, firstSteps, partnerTasks } from '../../src/partners/tasks.ts'
import { startingInstalls } from '../../src/partners/visitor.ts'
import { localDateKey } from '../../src/utils/localDate.ts'

const TODAY = new Date(2026, 11, 31, 10)
const DAY = localDateKey(TODAY)
const seeds = () => seedRecord('quillmark', TODAY)
const app = (name: string): PartnerApp => seeds().apps.find((one) => one.name === name)!

test('a new app needs only a name and a category, and says what is left', () => {
  const draft = newApp('1048', '  Till Roll ', 'Inventory', '', DAY)
  assert.equal(draft.name, 'Till Roll')
  assert.equal(draft.status, 'Draft')
  const gaps = listingGaps(draft)
  assert.equal(gaps.length, LISTING_PARTS - 2, 'everything but the name and the category is missing')
  assert.equal(listingGaps({ ...draft, category: '' }).some((gap) => gap.id === 'category'), true, 'a category is never chosen for you')
  assert.equal(canSubmit(draft), false)
  assert.equal(submitApp(draft, DAY), draft, 'an unfinished app is not sent')
})

test('a price plan needs a name and a price of 0 or more', () => {
  const live = app('Slotwise Delivery')
  const plans = (plan: Partial<PartnerApp['plans'][number]>) => listingGaps({ ...live, plans: [...live.plans, { id: 'new', name: 'Extra', price: 5, includes: '', ...plan }] }).map((gap) => gap.label)
  assert.deepEqual(plans({}), [])
  assert.deepEqual(plans({ name: ' ' }), ['Give every price plan a name'])
  assert.equal(plans({ price: -5 }).length, 1)
})

test('changes go back with the partner’s own word on them, which both sides read', () => {
  const asked = app('Fitline Sizes')
  const done = { ...asked, requests: asked.requests.map((request) => ({ ...request, done: true })) }
  assert.equal(submitApp(done, DAY).events[0]!.note, 'Sent back with the changes')
  assert.equal(submitApp(done, DAY, ' Escape closes it now. ').events[0]!.note, 'Sent back with the changes: Escape closes it now.')
  assert.deepEqual(submitApp(done, DAY).requests.map((request) => request.done), asked.requests.map(() => true), 'what was asked for stays until it is approved')
})

test('two apps of a company never share a name, and no two apps share a number', () => {
  const { apps } = seeds()
  assert.match(appNameProblem('', apps), /name/)
  assert.match(appNameProblem(' slotwise delivery ', apps), /already/)
  assert.equal(appNameProblem('Till Roll', apps), '')
  assert.match(appNameProblem('punchcard  club!', apps, [{ name: 'Punchcard Club' }]), /Another partner/, 'it would have the same address in the app store')
  assert.equal(nextAppId(apps.map((one) => one.id)), '1048')
  assert.equal(nextAppId([]), '1001')
})

test('an app goes from draft to submitted and back, and waits with its listing locked', () => {
  const ready: PartnerApp = { ...app('Packline Labels'), status: 'Draft' }
  const sent = submitApp(ready, DAY)
  assert.equal(sent.status, 'Submitted')
  assert.equal(sent.events[0]!.date, DAY)
  assert.equal(listingLocked(sent), true)
  assert.equal(withdrawApp(sent, DAY).status, 'Draft')
  const reading = app('Tallyback Returns')
  assert.equal(withdrawApp(reading, DAY), reading, 'once a person reads it, it stays with Maropost')
})

test('requested changes must all be done before an app is sent back', () => {
  const asked = app('Fitline Sizes')
  assert.equal(canSubmit(asked), false)
  const done = { ...asked, requests: asked.requests.map((request) => ({ ...request, done: true })) }
  assert.equal(submitApp(done, DAY).status, 'Submitted')
  assert.equal(withdrawApp(submitApp(done, DAY), DAY).status, 'Changes requested', 'what was asked for is not forgotten')
})

test('only an approved app goes live, and only then has a live key', () => {
  const approved = app('Packline Labels')
  assert.equal(publishApp(approved, DAY).status, 'Live')
  const draft = app('Shelfnote Alerts')
  assert.equal(publishApp(draft, DAY), draft)
  assert.equal(liveKey(draft), null)
  assert.ok(liveKey(approved))
})

test('a sandbox key stays the same until it is replaced, and is masked on screen', () => {
  const one = app('Slotwise Delivery')
  assert.equal(sandboxKey(one), sandboxKey(one))
  assert.notEqual(sandboxKey(one), sandboxKey({ ...one, keyVersion: 2 }))
  assert.notEqual(sandboxKey(one), sandboxKey(app('Giftwell Notes')))
  assert.match(maskedKey(sandboxKey(one)), /^sandbox_•{8}.{4}$/)
})

test('the store data an app uses only changes before a review', () => {
  assert.equal(accessLocked(app('Shelfnote Alerts')), false)
  assert.equal(accessLocked(app('Fitline Sizes')), false)
  assert.equal(accessLocked(app('Slotwise Delivery')), true)
})

test('the price check names a plan called Free once', () => {
  const price = (names: [string, number][]) => agentChecks({ ...seedRecord('quillmark', TODAY).apps[0]!, plans: names.map(([name, amount]) => ({ id: name, name, price: amount, includes: '' })) }).find((check) => check.id === 'price')!.detail
  assert.deepEqual([price([['Free', 0], ['Plus', 9]]), price([['Starter', 0]])], ['Free, Plus $9 a month.', 'Starter Free.'])
})

test('the review agent hands edits and personal data to a person', () => {
  const by = (one: PartnerApp) => Object.fromEntries(agentChecks(one).map((check) => [check.id, check.result]))
  assert.deepEqual(by(app('Tallyback Returns')), { listing: 'passed', links: 'passed', price: 'passed', edit: 'person', personal: 'person' })
  const quiet = { ...app('Slotwise Delivery'), access: { ...app('Slotwise Delivery').access, orders: 'view' as const, storefront: 'none' as const } }
  assert.equal(by(quiet).edit, 'passed')
  assert.equal(by(quiet).personal, 'passed')
})

test('the price line says what a store pays at least', () => {
  assert.equal(priceFrom([]), 'No price yet')
  assert.equal(priceFrom(app('Slotwise Delivery').plans), 'From $19 a month')
  assert.equal(priceFrom(app('Giftwell Notes').plans), 'Free plan available')
  assert.equal(priceFrom(app('Packline Labels').plans), '$29 a month')
})

/** What a Premier app partner and agency earns. */
const PREMIER = termsOf({ types: ['app', 'agency'], tier: 'Premier' })
const cents = (amount: number) => Math.round(amount * 100) / 100

test('earnings add up: a month is its lines, app sales less the share, and a commission on customers', () => {
  const work = seeds()
  const statements = statementsFor(work, TODAY, () => PREMIER)
  assert.equal(statements.length, 12)
  for (const one of statements) {
    const lines = one.lines.reduce((total, line) => total + line.earned, 0)
    assert.ok(Math.abs(lines - one.total) < 0.011, one.month.label)
    assert.ok(Math.abs(one.sales - one.maropostShare - one.apps) < 0.011, one.month.label)
  }
  const now = statements.at(-1)!
  assert.equal(now.sales, 118 * 19 + 41 * 49 + 96 * 9)
  assert.deepEqual([now.apps, now.maropostShare], [now.sales, 0], 'its apps have not sold for a million yet')
  const monthly = work.referrals.filter(isCustomer).reduce((total, one) => total + one.monthly, 0) + work.earlier!.monthly
  assert.ok(Math.abs(now.commission - monthly * PREMIER.commission) < 0.02)
  assert.equal(earnedThisYear(statements, TODAY), cents(statements.reduce((total, one) => total + one.total, 0)))
})

test('Maropost keeps nothing of the first million stores pay for a partner’s apps, and its part of what comes after', () => {
  const brindle = seedRecord('brindle', TODAY)
  const terms = termsOf({ types: ['app'], tier: 'Platinum' })
  const statements = statementsFor(brindle, TODAY, () => terms)
  const sold = (ago: number) => soldBy(brindle, ago)
  const reached = statements.find((one) => sold(one.month.ago) > 1_000_000)!
  assert.ok(reached.month.ago > 0 && reached.month.ago < 11, 'in one of the months the page shows')
  for (const one of statements) {
    const line = shareLine(brindle, one.month.ago, terms)
    if (one.month.ago > reached.month.ago) assert.deepEqual([one.maropostShare, line], [0, 'Under $1 million'])
    if (one.month.ago < reached.month.ago) assert.deepEqual([line, Math.abs(one.maropostShare - one.sales * 0.1) < 0.02], ['10%', true])
  }
  assert.equal(shareLine(brindle, reached.month.ago, terms), '10% above $1 million')
  assert.ok(Math.abs(reached.maropostShare - (sold(reached.month.ago) - 1_000_000) * 0.1) < 0.02)
  // In that month every app gives the same part of what it sold.
  const parts = reached.lines.map((line) => line.earned / line.sales!)
  assert.ok(Math.abs(parts[0]! - parts[1]!) < 0.0001)
  assert.ok(Math.abs(statements.reduce((total, one) => total + one.maropostShare, 0) - (sold(0) - 1_000_000) * 0.1) < 0.05)
  assert.equal(soldBy({ apps: [] }), 0)
  // What an app sold before the months it knows counts, too.
  for (const { id } of ALL_PARTNERS) {
    const record = seedRecord(id, TODAY)
    const older = record.apps.some((app) => appSalesAt(app, 11) && app.events.some((event) => event.status === 'Live' && event.date < '2026-01-01'))
    assert.equal(!!record.soldEarlier, older, id)
  }
})

test('what a month came from is all of it, the most first, beside the month before', () => {
  const record = seedRecord('quillmark', TODAY)
  const [last, now] = statementsFor(record, TODAY, () => PREMIER).slice(-2)
  const sources = sourcesOf(now!, last)
  assert.equal(Math.round(sources.reduce((sum, one) => sum + one.earned, 0) * 100), Math.round(now!.total * 100))
  assert.equal(sources.at(-1)!.id, EARLIER, 'many customers in one line are last')
  const named = sources.slice(0, -1).map((one) => one.earned)
  assert.deepEqual(named, [...named].sort((a, b) => b - a))
  assert.ok(sourcesOf(now!).every((one) => one.before === 0), 'without a month before, everything is new')
  const change = (list: typeof sources) => cents(list.reduce((sum, one) => sum + one.earned - one.before, 0))
  assert.equal(change(sources), cents(now!.total - last!.total))
  // An app no store pays for any more is still named: the fall has a reason.
  const giftwell = now!.lines.find((line) => line.name === 'Giftwell Notes')!
  const without = { ...now!, lines: now!.lines.filter((line) => line !== giftwell), total: cents(now!.total - giftwell.earned) }
  const fell = sourcesOf(without, last)
  assert.deepEqual(fell.filter((one) => one.name === 'Giftwell Notes').map(({ earned, sales }) => [earned, sales]), [[0, 0]])
  assert.equal(change(fell), cents(without.total - last!.total))
})

test('the next payout has every month that waited for its day, and is none once all is paid', () => {
  const advisor = seedRecord('pennant-rye', TODAY)
  const terms = () => termsOf({ types: ['advisor'], tier: 'Select' })
  assert.deepEqual(payoutMonths(statementsFor(advisor, TODAY, terms)).map((one) => one.month.key), ['2026-12'])
  const waited = { ...advisor, paused: [{ from: '2026-11-01', until: '2027-01-02' }] }
  assert.deepEqual(payoutMonths(statementsFor(waited, new Date(2027, 0, 3), terms)).map((one) => one.month.key), ['2026-10', '2026-11', '2026-12'])
  const after = statementsFor(advisor, new Date(2027, 10, 20), terms)
  assert.ok(after.some((one) => one.total > 0))
  assert.deepEqual([nextPayout(after), payoutMonths(after)], [undefined, []], 'its 12 months are over, and paid')
})

test('a referred customer earns from the month it was won, and one that is not won never does', () => {
  const { referrals } = seeds()
  const florist = referrals.find((one) => one.company === 'Juniper Row Florist')!
  const [november, december] = statementsFor({ apps: [], referrals: [florist] }, TODAY, () => PREMIER).slice(-2)
  assert.equal(florist.dates.Won!.slice(0, 7), '2026-12')
  assert.equal(november!.commission, 0)
  assert.equal(december!.commission, cents(749 * PREMIER.commission))
  const lost = { ...florist, stage: 'Not won' as const, dates: { ...florist.dates, 'Not won': DAY } }
  assert.equal(statementsFor({ apps: [], referrals: [lost] }, TODAY, () => PREMIER).every((one) => one.total === 0), true)
})

test('at the first tier each customer earns for 12 months, later as long as it stays', () => {
  const won = { ...seeds().referrals.find((one) => one.company === 'Juniper Row Florist')!, dates: { Submitted: '2025-12-01', Won: '2026-02-10' } }
  const paying = (tier: 'Select' | 'Plus', earlier?: { customers: number; monthly: number }) => (today: Date) =>
    statementsFor({ apps: [], referrals: [won], earlier }, today, () => termsOf({ types: ['agency'], tier })).filter((one) => one.commission > 0).map((one) => one.month.key)
  assert.deepEqual([paying('Select')(new Date(2027, 0, 20)).at(-1), paying('Select')(new Date(2027, 1, 20)).at(-1)], ['2027-01', '2027-01'], 'its 12th month is the last')
  assert.equal(paying('Plus')(new Date(2027, 1, 20)).at(-1), '2027-02')
  assert.equal(paying('Select', { customers: 3, monthly: 900 })(TODAY)[0], '2026-02', 'customers from before the portal are past their 12 months')
  assert.equal(paying('Plus', { customers: 3, monthly: 900 })(TODAY)[0], '2026-01')
  const select = termsOf({ types: ['agency'], tier: 'Select' })
  assert.deepEqual([commissionOf(won, select, '2027-01-31'), commissionOf(won, select, '2027-02-01')], [cents(749 * 0.05), 0], 'and every page stops counting it')
})

test('when a month turns, a kept app’s sales stay in the month they were made', () => {
  const live = app('Slotwise Delivery')
  const sales = (one: PartnerApp) => statementsFor({ apps: [one], referrals: [] }, new Date(2027, 1, 3), () => PREMIER).map((month) => [month.month.key, month.sales])
  const december = statementsFor({ apps: [live], referrals: [] }, TODAY, () => PREMIER).at(-1)!
  assert.deepEqual(sales(appLater(live, 2)).slice(-3), [['2026-12', december.sales], ['2027-01', december.sales], ['2027-02', december.sales]])
  assert.equal(appLater(live, 0), live)
  assert.equal(monthsAfter('2026-12-31', '2027-02'), 2)
})

test('a payout with something missing is on hold, from the day it went missing', () => {
  const { details } = seeds()
  const statuses = (missing: typeof details, today: Date) => statementsFor({ ...seeds(), details: missing }, today, () => PREMIER).slice(-3).map((one) => one.status)
  assert.deepEqual(statuses(details, TODAY), ['Sent to bank', 'Sent to bank', 'Upcoming'])
  const lost = saveDetails(details, { ...details, taxNumber: '' }, DAY)
  assert.deepEqual(statuses(lost, TODAY), ['Sent to bank', 'Sent to bank', 'On hold'])
  assert.deepEqual(statuses(lost, new Date(2027, 0, 20)), ['Sent to bank', 'On hold', 'On hold'], 'no page says it went to the bank')
  assert.deepEqual(statuses({ ...details, taxNumber: '' }, TODAY), ['On hold', 'On hold', 'On hold'], 'never there, never paid')
  assert.equal(saveDetails(lost, { ...lost, city: '' }, '2027-01-02').missingSince, DAY, 'the first day counts')
  assert.equal(saveDetails(lost, details, '2027-01-02').missingSince, undefined)
})

test('a month is paid on the 15th of the next one', () => {
  const [october, november, december] = monthsTo(TODAY, 3)
  assert.deepEqual([october!.key, november!.key, december!.key], ['2026-10', '2026-11', '2026-12'])
  assert.equal(payoutDay(december!), '2027-01-15')
  const statusOn = (day: Date) => statementsFor(seeds(), day, () => PREMIER).slice(-2).map((one) => one.status)
  assert.deepEqual(statusOn(TODAY), ['Sent to bank', 'Upcoming'])
  assert.deepEqual(statusOn(new Date(2026, 11, 14)), ['Upcoming', 'Upcoming'])
  assert.deepEqual(statusOn(new Date(2026, 11, 16)), ['In transit', 'Upcoming'])
  assert.equal(nextPayout(statementsFor(seeds(), TODAY, () => PREMIER))!.month.key, '2026-12')
  assert.equal(nextPayout(statementsFor({ apps: [], referrals: [] }, TODAY, () => PREMIER)), undefined)
})

test('the last day of a long month does not skip a short one', () => {
  assert.deepEqual(monthsTo(new Date(2027, 2, 31), 3).map((month) => month.key), ['2027-01', '2027-02', '2027-03'])
})

test('a referral is refused when it is incomplete or already sent, however the website is typed', () => {
  const { referrals } = seeds()
  assert.deepEqual(Object.keys(referralProblems(blankReferral(), referrals)).sort(), ['company', 'contact', 'email', 'products', 'website'])
  const form = { company: 'Tidepool Prints', website: 'www.tidepool.example', contact: 'Ada Field', email: 'ada@tidepool.example', products: ['Commerce Cloud'], note: '' }
  assert.deepEqual(referralProblems(form, referrals), {})
  assert.match(referralProblems({ ...form, website: 'https://www.SaltmarshSurf.example/shop' }, referrals).website!, /already referred.*Saltmarsh Surf/)
  assert.equal(sameCustomer(referrals, 'bluebirdbaby.example'), undefined, 'one that was not won can be sent again')
  const sent = newReferral(nextReferralId(referrals), form, DAY)
  assert.equal(sent.id, 'R-1025')
  assert.equal(sent.website, 'tidepool.example')
  assert.equal(stageDate(sent), DAY)
  assert.equal(siteHost('not a site'), '')
})

test('a changed profile is a new draft, and the approved one stays in the directory', () => {
  const published = seeds().profile!
  assert.equal(hasNewVersion(published), false)
  assert.equal(canSubmitProfile(published), false)
  const edited = saveProfile(published, { ...published.fields, summary: 'Something new' })
  assert.equal(edited.status, 'Draft')
  assert.equal(edited.listed!.summary, published.listed!.summary)
  const sent = submitProfile(edited, DAY)
  assert.equal(sent.status, 'Pending approval')
  assert.equal(saveProfile(sent, published.fields), sent, 'locked while Maropost reads it')
  assert.equal(withdrawProfile(sent, DAY).status, 'Draft')
  assert.equal(saveProfile(edited, published.fields).status, 'Published', 'put back as it was')
})

test('a profile Maropost sent back keeps what was asked for', () => {
  const back = seedRecord('fennimoor', TODAY).profile!
  const edited = saveProfile(back, { ...back.fields, description: 'We design stores for food and drink brands.' })
  assert.equal(edited.status, 'Changes requested')
  assert.equal(withdrawProfile(submitProfile(edited, DAY), DAY).status, 'Changes requested')
  assert.equal(profileGaps(newProfile().fields).length, 9)
})

test('ratings come from the reviews, and a reply can be written, changed and taken away', () => {
  const { reviews } = app('Giftwell Notes')
  assert.deepEqual(ratingOf(reviews), { average: 4.2, count: 5 })
  assert.equal(ratingOf([]), null)
  assert.equal(ratingSplit(reviews).reduce((total, row) => total + row.count, 0), reviews.length)
  const id = reviews[1]!.id
  const replied = withReply(reviews, id, ' Fixed today. ', DAY)
  assert.deepEqual(replied[1]!.reply, { text: 'Fixed today.', date: DAY })
  assert.equal('reply' in withReply(replied, id, ' ', DAY)[1]!, false)
})

test('Home asks for the urgent things first, and for nothing when there is nothing', () => {
  const record = seeds()
  const ids = partnerTasks(record).map((task) => task.id)
  assert.deepEqual(ids, ['changes-1046', 'theme-changes-503', 'live-1044', 'reviews-1042', 'reviews-1043', 'account-a5', 'draft-1047'])
  assert.equal(partnerTasks(record).find((task) => task.id === 'draft-1047')!.to.query!.tab, 'listing')
  assert.deepEqual(partnerTasks(record).map((task) => task.group), ['now', 'now', 'ready', 'later', 'later', 'later', 'later'])
  const done = { ...record, apps: [], themes: [], accounts: [], profile: null }
  assert.deepEqual(partnerTasks(done), [])
  assert.deepEqual(partnerTasks(seedRecord('fennimoor', TODAY)).map((task) => task.id), ['agreement', 'profile-changes'])
  const untaxed = seedRecord('fennimoor', TODAY)
  assert.equal(partnerTasks({ ...untaxed, details: { ...untaxed.details, taxNumber: '' } })[1]!.title, 'Add your tax number')
  // Someone who has not signed is asked to in the first steps, not twice.
  assert.deepEqual(partnerTasks(seedRecord('dovetide', TODAY)), [])
})

test('every app says what happens next', () => {
  assert.deepEqual(seeds().apps.map((app) => appNext(app)), ['1 review to answer', '1 review to answer', 'Put it live when you like', 'A person is testing it', '2 changes to make', '5 things left to fill in'])
  for (const { id } of ALL_PARTNERS) for (const one of seedRecord(id, TODAY).apps) assert.equal(appNext(one).length > 0, true, one.name)
})

test('the first steps follow what a partner does, and are ticked off by its records', () => {
  const steps = (id: string) => firstSteps(ALL_PARTNERS.find((one) => one.id === id)!, seedRecord(id, TODAY))
  assert.deepEqual(steps('dovetide').map((step) => [step.id, step.done]), [['agreement', false], ['details', false], ['team', false], ['account', false], ['app', false]])
  assert.equal(steps('quillmark').every((step) => step.done), true)
  assert.deepEqual(steps('pennant-rye').map((step) => step.id), ['agreement', 'details', 'team', 'referral'])
})

test('the sample companies are whole: what is with Maropost is complete, and dates run forward to today', () => {
  const numbers = new Set<string>()
  const addresses = new Set<string>()
  const sent = new Set<string>()
  for (const company of ALL_PARTNERS) {
    const { apps, profile, referrals } = seedRecord(company.id, TODAY)
    assert.equal(!!apps.length && !sellsApps(company), false, `${typesText(company)} without apps`)
    assert.equal(!!referrals.length && !refersCustomers(company), false)
    assert.equal(!!profile, company.types.includes('agency'))
    for (const one of apps) {
      assert.ok(APP_CATEGORIES.includes(one.category), one.category)
      assert.ok(!numbers.has(one.id), one.id)
      numbers.add(one.id)
      assert.ok(!addresses.has(appSlug(one)), one.name)
      addresses.add(appSlug(one))
      for (const plan of Object.keys(one.stores)) assert.ok(one.plans.some((known) => known.id === plan), `${one.name}: ${plan}`)
      if (one.status !== 'Draft') assert.deepEqual(listingGaps(one), [], one.name)
      assert.equal(one.events[0]!.status, one.status, one.name)
      const dates = one.events.map((event) => event.date)
      assert.deepEqual(dates, [...dates].sort().reverse(), one.name)
      assert.ok(dates.concat(one.reviews.map((review) => review.date)).every((date) => date <= DAY))
      assert.equal(storesAt(one) > 0, one.status === 'Live', one.name)
      assert.equal(appSalesAt(one) > 0, one.status === 'Live', one.name)
      for (const picture of one.pictures) assert.ok((APP_DRAWINGS as readonly string[]).includes(picture.slice(4)), picture)
    }
    for (const one of referrals) {
      assert.ok(!sent.has(one.id), one.id)
      sent.add(one.id)
      const dates = Object.values(one.dates)
      assert.deepEqual(dates, [...dates].sort(), one.company)
      assert.equal(isCustomer(one), one.monthly > 0, one.company)
      assert.ok(one.products.every((product) => MAROPOST_PRODUCTS.includes(product)))
    }
    if (profile) {
      const { services, products, industries, countries, languages } = profile.fields
      const known = [...SERVICES, ...MAROPOST_PRODUCTS, ...INDUSTRIES, ...COUNTRIES, ...LANGUAGES]
      assert.ok([...services, ...products, ...industries, ...countries, ...languages].every((value) => known.includes(value)))
      for (const { store, date } of profile.reviews) {
        const customer = referrals.find((one) => one.company === store)
        if (customer) assert.ok(date >= (customer.dates.Live ?? customer.dates.Won ?? '9999'), `${store} wrote before its store was there`)
      }
    }
  }
})

test('an app’s pictures are drawings in its colour, or the partner’s own', () => {
  assert.match(pictureSrc('art:calendar', 'blue'), /^data:image\/svg\+xml,/)
  assert.notEqual(pictureSrc('art:calendar', 'blue'), pictureSrc('art:calendar', 'green'))
  assert.equal(pictureSrc('data:image/jpeg;base64,xyz', 'blue'), 'data:image/jpeg;base64,xyz')
})

test('the browser keeps what was changed, and a hand-edited value is refused', () => {
  assert.equal(isPortalBook(newBook()), true)
  const book = { ...newBook(), companyId: 'fennimoor', changed: Object.fromEntries(ALL_PARTNERS.map((one) => [one.id, seedRecord(one.id, TODAY)])), tiers: { fennimoor: 'Platinum' }, installs: startingInstalls(TODAY) }
  const kept = JSON.parse(JSON.stringify(book))
  assert.equal(isPortalBook(kept), true)
  assert.equal(isPortalBook({ ...kept, companyId: 'nobody' }), false)
  assert.equal(isPortalBook(null), false)
  // Kept before agencies had a price and work to show: the sample data shows instead of a broken page.
  const { work: _work, ...older } = seeds().profile!.fields
  assert.equal(isPortalBook({ ...newBook(), changed: { quillmark: { ...seeds(), profile: { ...seeds().profile!, fields: older } } } }), false)
  assert.equal(isPortalBook({ ...kept, tiers: { fennimoor: 'Gold' } }), false)
  assert.equal(isPortalBook({ ...kept, installs: { 1042: { planId: 3 } } }), false)
  assert.equal(isPortalBook({ companyId: kept.companyId, changed: {} }), false, 'one from before the other sides were built')
  assert.equal(PARTNER_COMPANIES.length, 4)
  kept.changed.quillmark.apps[0].status = 'Sold'
  assert.equal(isPortalBook(kept), false)
})

test('a kept record that does not fit costs only itself, never the rest of the work', () => {
  const broken = { ...seeds(), apps: seeds().apps.map((one, at) => (at ? one : { ...one, plans: [{ id: 'p', name: 'Standard', price: '' }] })) }
  const book = { ...newBook(), tiers: { fennimoor: 'Premier' }, changed: { quillmark: broken, fennimoor: seedRecord('fennimoor', TODAY) } }
  assert.equal(isPortalBook(book), false)
  const opened = usableBook(JSON.parse(JSON.stringify(book)))!
  assert.deepEqual([Object.keys(opened.changed), opened.tiers.fennimoor], [['fennimoor'], 'Premier'])
  assert.equal(usableBook(newBook())!.companyId, newBook().companyId)
  const torn = { ...book, companyId: 'nobody', tiers: { fennimoor: 'Premier', quillmark: 'Gold' }, applications: [...seedApplications(TODAY), { id: 3 }], approvals: [...seedApprovals(TODAY), { id: 'x' }] }
  const mended = usableBook(JSON.parse(JSON.stringify(torn)))!
  assert.deepEqual([mended.companyId, mended.tiers, mended.applications!.length, mended.approvals!.length, Object.keys(mended.changed)], [newBook().companyId, { fennimoor: 'Premier' }, seedApplications(TODAY).length, seedApprovals(TODAY).length, ['fennimoor']])
  for (const value of [null, 3, 'text', {}, { changed: 4 }]) assert.equal(usableBook(value), null)
})

test('what an earlier version kept reads as it is said now', () => {
  const kept = { ...newBook(), approvals: seedApprovals(TODAY).map((one) => (one.id === 'a6' ? { ...one, companyId: 'hollowmere', terms: { share: 0.12 }, on: '2026-12-31' } : one)), changed: { larkfield: seedRecord('larkfield', TODAY) } }
  kept.changed.larkfield.profile!.events[0]!.note = 'In the partner directory'
  const now = usableBook(JSON.parse(JSON.stringify(kept)))!
  const request = now.approvals!.find((one) => one.id === 'a6')!
  assert.deepEqual([request.companyId, request.terms, request.on, now.approvals!.length], ['dovetide', { share: 0.05 }, '2026-12-31', kept.approvals.length], 'the sample request nobody could sign')
  assert.equal(now.changed.larkfield!.profile!.events[0]!.note, 'In the agency directory')
  const decided = { ...kept, approvals: kept.approvals.map((one) => (one.id === 'a6' ? { ...one, answer: { as: 'Declined', by: 'you', on: '2027-01-02', note: 'No.' } } : one)) }
  assert.equal(usableBook(JSON.parse(JSON.stringify(decided)))!.approvals!.find((one) => one.id === 'a6')!.companyId, 'hollowmere', 'not one that somebody decided')
  const fifteen = { ...newBook(), approvals: seedApprovals(TODAY).map((one) => (one.id === 'a6' ? { ...one, terms: { share: 0.15 } } : one)) }
  assert.deepEqual(usableBook(JSON.parse(JSON.stringify(fifteen)))!.approvals!.find((one) => one.id === 'a6')!.terms, { share: 0.05 }, 'nor does it offer less than the standard')
})
