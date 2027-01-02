// Suspending a partner (src/partners/suspension.ts): what merchants see of it, what its apps do, which payouts wait, and
// how it comes back. Terms of a partner's own (office.ts, rates.ts): from which month they count. And who is in at once when
// it applies (applications.ts).
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { applicationChecks, applicationProblems, blankApplication, joinsAtOnce } from '../../src/partners/applications.ts'
import type { Approval, ApprovalForm } from '../../src/partners/approvals.ts'
import { blankFreeze, forStores, freezeApp, frozenMeans, unfreezeApp } from '../../src/partners/approvals.ts'
import { inAppStore } from '../../src/partners/appStore.ts'
import { appLater, appSalesAt, liveKey, storesAt, storesWith } from '../../src/partners/apps.ts'
import { listedAgencies } from '../../src/partners/directory.ts'
import { statementsFor } from '../../src/partners/earnings.ts'
import { offerTerms, ownTermsIn, signAgreement } from '../../src/partners/office.ts'
import { termsOf } from '../../src/partners/rates.ts'
import type { CompanyRecord } from '../../src/partners/seedKit.ts'
import { ALL_PARTNERS, seedRecord } from '../../src/partners/seeds.ts'
import { appSteps, approvalSteps, themeSteps } from '../../src/partners/steps.ts'
import { appNext } from '../../src/partners/tasks.ts'
import { figuresOf, pathsTo } from '../../src/partners/tiers.ts'
import { ACTIVE, SUSPENDED, TERMS_BACK, noted, forItsApps, isPartnerNotFixed, itsApps, partnerNotFixed, reactivate, suspend, tellPartnerFixed, yourApps } from '../../src/partners/suspension.ts'
import { localDateKey } from '../../src/utils/localDate.ts'

const TODAY = new Date(2027, 0, 2, 10)
const DAY = localDateKey(TODAY)
const quillmark = ALL_PARTNERS.find((one) => one.id === 'quillmark')!
const first = () => seedRecord('quillmark', TODAY)
const form = (more: Partial<ApprovalForm> = {}): ApprovalForm => ({ ...blankFreeze(), why: ' It copied orders out of two stores. ', fix: ' Delete the copies. ', ...more })
const stopped = (record: CompanyRecord) => record.apps.filter((app) => app.held).map((app) => app.id)
const sales = (record: CompanyRecord) => record.apps.reduce((total, app) => total + appSalesAt(app), 0)
const payouts = (record: CompanyRecord, on: Date) => Object.fromEntries(statementsFor(record, on, () => termsOf(quillmark)).map((one) => [one.month.key, [one.status, one.paidOn]]))

test('a suspended partner is out of the app store and the directory, and keeps everything it made', () => {
  const record = suspend(first(), form(), DAY)
  assert.deepEqual([record.suspended!.why, record.suspended!.fix, record.log![0]], ['It copied orders out of two stores.', 'Delete the copies.', { date: DAY, note: SUSPENDED }])
  const made = (suspended: boolean) => record.apps.map((app) => ({ app, company: { ...quillmark, suspended } }))
  assert.deepEqual([inAppStore(made(false)).length, inAppStore(made(true)).length], [2, 0])
  const listed = (suspended: boolean) => listedAgencies([{ company: { ...quillmark, suspended }, profile: record.profile! }]).length
  assert.deepEqual([listed(false), listed(true)], [1, 0])
  assert.deepEqual([record.apps.map((app) => app.status), sales(record)], [first().apps.map((app) => app.status), sales(first())], 'its apps work on, and it goes on earning')
  assert.equal(suspend(record, form({ why: 'Again' }), DAY), record, 'once is enough')
})

test('where its apps stop too, nobody pays meanwhile, and they come back with their stores', () => {
  const before = first()
  const record = suspend(before, form({ stops: true }), DAY)
  assert.deepEqual([stopped(record), sales(record), record.apps.map(storesWith)], [['1042', '1043'], 0, before.apps.map(storesWith)])
  assert.equal(liveKey(record.apps[0]!), null)
  const back = reactivate(record, '2027-01-09')
  assert.deepEqual([stopped(back), sales(back), back.suspended, back.log![0]!.note], [[], sales(before), undefined, ACTIVE])
  assert.deepEqual(back.apps.map((app) => storesAt(app)), before.apps.map((app) => storesAt(app)))
})

test('an app that is stopped by itself stays so, whichever of the two ends first', () => {
  const freeze = (record: CompanyRecord, id: string) => ({ ...record, apps: record.apps.map((app) => (app.id === id ? freezeApp(app, form({ stops: true }), DAY) : app)) })
  const both = suspend(freeze(first(), '1043'), form({ stops: true }), DAY)
  assert.deepEqual(stopped(reactivate(both, DAY)), ['1043'], 'its partner is active again, the app is still frozen')
  const app = both.apps.find((one) => one.id === '1043')!
  assert.deepEqual([unfreezeApp(app, DAY, both.suspended).held, storesAt(unfreezeApp(app, DAY, both.suspended))], [app.held, 0], 'the app is back, its partner’s apps are still stopped')
  assert.equal(storesAt(unfreezeApp(app, DAY)), storesAt(first().apps.find((one) => one.id === '1043')!))
})

test('payouts wait while it is suspended, and go out on the first payout day after', () => {
  const away = suspend(first(), form(), '2027-01-10')
  const before = payouts(away, new Date(2027, 1, 20))
  assert.deepEqual(before['2026-11'], ['Sent to bank', '2026-12-15'], 'what was paid stays paid')
  assert.deepEqual([before['2026-12'], before['2027-01']], [['On hold', '2027-01-15'], ['On hold', '2027-02-15']])
  const back = reactivate(away, '2027-02-20')
  assert.deepEqual(['2026-12', '2027-01', '2027-02'].map((month) => payouts(back, new Date(2027, 1, 20))[month]), [['Upcoming', '2027-03-15'], ['Upcoming', '2027-03-15'], ['Upcoming', '2027-03-15']])
  assert.deepEqual(payouts(reactivate(suspend(first(), form(), DAY), DAY), TODAY), payouts(first(), TODAY), 'a mistake of one day holds nothing')
  const again = suspend(back, form(), '2027-03-14')
  assert.deepEqual(payouts(again, new Date(2027, 2, 20))['2026-12'], ['On hold', '2027-03-15'], 'suspended again before it went out')
})

test('it says when it is fixed, and Maropost can say that it is not', () => {
  const record = suspend(first(), form(), DAY)
  assert.equal(tellPartnerFixed(record, '  ', DAY), record, 'not without a word')
  const told = tellPartnerFixed(record, ' Deleted. ', DAY)
  assert.deepEqual([told.suspended!.told, isPartnerNotFixed(told)], [{ on: DAY, note: 'Deleted.' }, false])
  const again = partnerNotFixed(told, ' One store’s copy is still there. ', DAY)
  assert.deepEqual([again.suspended!.told, again.suspended!.fix, again.suspended!.why, isPartnerNotFixed(again)], [undefined, 'One store’s copy is still there.', record.suspended!.why, true])
  assert.equal(isPartnerNotFixed(noted(again, TERMS_BACK, DAY)), true, 'also once something else has happened since')
  assert.equal(partnerNotFixed(record, 'Nothing was said yet', DAY), record)
  assert.deepEqual(reactivate(tellPartnerFixed(again, 'Now.', DAY), DAY).log!.map((one) => one.note), [ACTIVE, 'Reported as fixed', 'Not fixed yet', 'Reported as fixed', SUSPENDED])
})

test('a partner’s own terms count from the month it accepts them, and leave the rest to its tier', () => {
  const offered = offerTerms(first().agreement, { commission: 0.25 }, '2027-01-28')
  assert.deepEqual(offered.map((one) => one.version), [3, 2, 1])
  assert.equal(ownTermsIn(offered, '2027-01'), null, 'not before they are accepted')
  const signed = signAgreement(offered, 'Nadia Marchetti', '2027-02-03')
  assert.deepEqual(['2027-01', '2027-02', '2028-07'].map((month) => ownTermsIn(signed, month)), [null, { commission: 0.25 }, { commission: 0.25 }])
  const own = ownTermsIn(signed, '2027-02')
  assert.deepEqual(termsOf(quillmark, own), { commission: 0.25, months: null, share: 0.1 })
  assert.deepEqual(termsOf({ ...quillmark, tier: 'Select' }, { share: 0.05 }), { commission: 0.05, months: 12, share: 0.05 }, 'what is not in them follows the tier')
  const month = (key: string) => statementsFor(first(), new Date(2027, 1, 20), (at) => termsOf(quillmark, ownTermsIn(signed, at))).find((one) => one.month.key === key)!
  const standard = (key: string) => statementsFor(first(), new Date(2027, 1, 20), () => termsOf(quillmark)).find((one) => one.month.key === key)!
  assert.equal(month('2027-01').commission, standard('2027-01').commission, 'earlier months never change')
  assert.ok(month('2027-02').commission > standard('2027-02').commission)
})

test('terms that still wait are replaced by newer ones, and one can go back to the standard', () => {
  const twice = offerTerms(offerTerms(first().agreement, { commission: 0.25 }, '2027-01-28'), { commission: 0.22 }, '2027-01-29')
  assert.deepEqual(twice.map(({ version, terms }) => [version, terms]), [[4, { commission: 0.22 }], [2, undefined], [1, undefined]], 'under a number of their own, so that nobody signs what was ticked for the ones before')
  const own = signAgreement(twice, 'Nadia Marchetti', '2027-02-03')
  const back = signAgreement(offerTerms(own, null, '2027-05-01'), 'Nadia Marchetti', '2027-05-06')
  assert.deepEqual(['2027-04', '2027-05'].map((month) => ownTermsIn(back, month)), [{ commission: 0.22 }, null])
  const plain = signAgreement([{ version: 4, issued: '2027-03-01', signedOn: '', signedBy: '' }, ...own], 'Nadia Marchetti', '2027-03-02')
  assert.deepEqual(ownTermsIn(plain, '2027-04'), { commission: 0.22 }, 'a new version of the agreement leaves them as they are')
})

test('a company is in at once when its email, website and name fit together and it takes the standard terms', () => {
  const applies = (more: object = {}) => ({ ...blankApplication(), business: 'Gable & Main', email: 'marguerite@gableandmain.example', website: 'https://www.gableandmain.example/about', terms: true, ...more })
  const failed = (more: object = {}, sites: string[] = ['quillmark.example']) => applicationChecks(applies(more), sites).filter((one) => !one.passed).map((one) => one.id)
  assert.deepEqual(failed(), [])
  assert.equal(joinsAtOnce(applies(), applicationChecks(applies(), [])), true)
  assert.deepEqual(failed({ email: 'marguerite@shop.gableandmain.example' }), [], 'a part of the same site')
  assert.deepEqual(failed({ email: 'gable.and.main@mailbox.example' }), ['email'])
  assert.deepEqual(failed({ website: 'gm-group.example', email: 'm@gm-group.example' }), ['name'])
  assert.deepEqual(failed({}, ['gableandmain.example']), ['known'])
  // By name, email address and website: who a person has to look at.
  const looked = ([business, email, website]: string[]) => failed({ business, email, website }).join()
  assert.deepEqual([
    ['Mail Studio', 'mailstudio@gmail.com', 'gmail.com'], ['The Candle Shop', 'info@northern-lights.com', 'northern-lights.com'], ['Tidewell Partners Consulting', 'keira@keiratanconsulting.com', 'keiratanconsulting.com'],
    ['K2', 'info@k2.com', 'k2.com'], ['Northquay', 'hi@north-quay.com', 'north-quay.com'], ['Digital Studio', 'hi@digitalstudio.co', 'digitalstudio.co'], ['Café Lumière', 'hi@cafe-lumiere.fr', 'https://www.cafe-lumiere.fr/contact'], ['Harbour Studio', 'maya@harbourstudio.co.uk', 'harbourstudio.co.uk'],
  ].map(looked), ['name', 'name', 'name', '', '', '', '', ''])
  const applied = applicationChecks(applies({ business: 'Gable and Main' }), [], ['gableandmain.example']).filter((one) => !one.passed)
  assert.deepEqual(applied.map((one) => [one.id, one.detail]), [['applied', 'Somebody applied with gableandmain.example before']])
  assert.equal(joinsAtOnce(applies({ wish: 'We would like 10%.' }), applicationChecks(applies(), [])), false, 'other terms need an answer first')
})

test('the form asks for a yes to the terms, or for what should be different', () => {
  const asked = (more: object) => Object.keys(applicationProblems({ ...blankApplication(), ...more }, [])).filter((key) => key === 'terms' || key === 'wish')
  assert.deepEqual([asked({}), asked({ terms: true }), asked({ wish: ' ' }), asked({ wish: '10% from the start.' })], [['terms'], [], ['wish'], []])
  const name = (business: string) => applicationProblems({ ...blankApplication(), business }, ['Cobble & Quay'], ['Gable & Main']).business ?? ''
  assert.match(name('cobble and quay'), /is a partner already\. A colleague there can invite you/)
  assert.match(name('Gable-Main'), /has applied already\. We write to the person who did/)
  assert.equal(name('Gable'), '')
})

test('an app that is frozen by itself stays so in every sentence about its partner’s apps', () => {
  const request = (more: Partial<Approval>): Approval => ({ id: 'a', what: 'suspend', companyId: 'quillmark', appId: '', by: 'you', on: DAY, ...form(), ...more })
  const frozen = { ...first(), apps: first().apps.map((app) => (app.id === '1043' ? freezeApp(app, form({ stops: true }), DAY) : app)) }
  const away = (stops: boolean, record = frozen) => suspend(record, form({ stops }), DAY)
  assert.deepEqual([itsApps(away(false, first())), yourApps(away(false, first()))], ['2 apps, 481 installs. They keep working for the stores that have them.', 'Stores that have them can still use them.'])
  assert.deepEqual([itsApps(away(false)), yourApps(away(false))], ['2 apps, 481 installs. Giftwell Notes stays frozen. The rest keeps working for the stores that have it.', 'Giftwell Notes stays frozen. Stores that have the rest can still use it.'])
  assert.equal(yourApps(away(true)), 'Giftwell Notes stays frozen. The rest has stopped for the stores that have it, and stores do not pay until you are active again.')
  assert.equal(forItsApps(request({ what: 'reactivate' }), away(true), false), '2 apps, 481 installs. Giftwell Notes stays frozen. The rest will work again for the stores that have it, and stores will pay again.')
  assert.equal(forItsApps(request({}), frozen, false), '2 apps, 481 installs. Giftwell Notes stays frozen. The rest will keep working for the stores that have it.')
  assert.equal(forItsApps(request({ stops: true }), first(), false), '2 apps, 481 installs. They will stop for the stores that have them, and stores will not pay until it is active again.', 'what a second person is asked to approve')
  const app = away(true).apps.find((one) => one.id === '1043')!
  assert.equal(forStores(request({ what: 'unfreeze', appId: '1043' }), app, false, true), '322 stores. It has stopped for them until its partner is active again.')
  assert.equal(forStores(request({ what: 'unfreeze', appId: '1043' }), app, false), '322 stores. It will work for them again, and they will pay again.')
})

test('what is unfrozen while its partner is suspended is not called back in the app store', () => {
  const app = freezeApp(first().apps.find((one) => one.id === '1042')!, form(), DAY)
  const away = suspend({ ...first(), apps: [app] }, form({ stops: true }), DAY)
  assert.match(frozenMeans(away.apps[0]!), /has stopped for the 159 stores that have it until you are active again/, 'its partner stopped it, not the freeze')
  const free = unfreezeApp(away.apps[0]!, DAY, away.suspended)
  assert.deepEqual([free.status, free.events[0]!.note, storesAt(free)], ['Live', 'No longer frozen', 0])
  const steps = (suspended: boolean) => approvalSteps({ id: 'a', what: 'unfreeze', companyId: 'quillmark', appId: '1042', by: 'you', on: DAY, ...form() }, { app, partner: 'Quillmark Labs', late: false, away: suspended }, () => 'you', (day) => day).at(-1)!
  assert.deepEqual([steps(false).title, steps(true).title, steps(true).detail], ['Back in the app store', 'No longer frozen', 'Back in the app store once Quillmark Labs is active again.'])
})

test('a stop that a second person undoes leaves no month behind, also over the end of one', () => {
  const [app, month] = [first().apps.find((one) => one.id === '1042')!, 1]
  const sold = (one: typeof app) => [appSalesAt(one, 1), appSalesAt(one)]
  const later = (one: typeof app) => appLater(one, month)
  const stopped = later(freezeApp(app, form({ stops: true }), '2027-01-31'))
  assert.deepEqual(sold(stopped), [0, 0], 'stopped on the last day of January, and now it is February')
  assert.deepEqual(sold(unfreezeApp(stopped, '2027-02-01', undefined, month)), sold(later(app)), 'as if it had never happened')
  assert.deepEqual(sold(unfreezeApp(stopped, '2027-02-01')), [0, appSalesAt(app)], 'one that held stays in January')
  const away = suspend({ ...first(), apps: [app] }, form({ stops: true }), '2027-01-31')
  assert.deepEqual(sold(reactivate({ ...away, apps: away.apps.map(later) }, '2027-02-01', month).apps[0]!), sold(later(app)))
})

test('an app and a theme of a suspended partner do not end as live', () => {
  const record = suspend(first(), form({ stops: true }), DAY)
  const live = record.apps.find((app) => app.status === 'Live')!
  const ends = (steps: ReturnType<typeof appSteps>) => [steps.at(-1)!.title, steps.at(-1)!.state]
  assert.deepEqual([ends(appSteps(live, String)), ends(appSteps(live, String, 'partner', true))], [['Live in the app store', 'done'], ['Out of the app store', 'stopped']])
  assert.equal(appSteps(live, String, 'maropost', true).at(-1)!.detail, 'Back once its partner is active again.')
  const shown = record.themes.find((theme) => theme.status === 'Published')!
  assert.deepEqual(ends(themeSteps(shown, String, 'partner', true)), ['Out of the theme store', 'stopped'])
  const quiet = { ...live, reviews: [] }
  assert.deepEqual([appNext(quiet), appNext(quiet, true)], ['Nothing to do', 'Back once you are active again'])
})

test('its tier loses nothing while its apps are stopped, and asks for nothing it cannot do', () => {
  const record = suspend(first(), form({ stops: true }), DAY)
  assert.equal(figuresOf(record).installs, figuresOf(first()).installs)
  const ways = (one: CompanyRecord) => pathsTo('Platinum', quillmark, one).flatMap((path) => path.act?.label ?? [])
  assert.ok(ways(first()).includes('Refer a customer'))
  assert.ok(!ways(record).includes('Refer a customer'), 'it can send nobody')
})
