// What waits for the partner team, in words: src/partners/work.ts, and the store that puts it in order.
import test from 'node:test'
import assert from 'node:assert/strict'
import type { Approval } from '../../src/partners/approvals.ts'
import type { PartnerApp } from '../../src/partners/apps.ts'
import { thingsToLookAt } from '../../src/partners/applications.ts'
import { nextPayouts, statementsFor } from '../../src/partners/earnings.ts'
import { askForChanges, waitsOf } from '../../src/partners/maropost.ts'
import { whyHeld } from '../../src/partners/office.ts'
import { termsOf } from '../../src/partners/rates.ts'
import { besideLast, changeText, customersPay, salesByApp } from '../../src/partners/reports.ts'
import { ALL_PARTNERS, seedRecord } from '../../src/partners/seeds.ts'
import { NOBODY, answerJob, appJob, appTurn, dueText, inOrder, partnerTurn, requestJob, secondPerson } from '../../src/partners/work.ts'
import type { Work } from '../../src/partners/work.ts'

const TODAY = new Date(2027, 0, 2, 10)
const DAY = '2027-01-02'
const company = (id: string) => ALL_PARTNERS.find((one) => one.id === id)!
const record = (id: string) => seedRecord(id, TODAY)
const app = (id: string, name: string): PartnerApp => record(id).apps.find((one) => one.name === name)!

test('by when something is due is the last day on time, and late is how long it has waited', () => {
  const clock = (since: string, most?: number) => dueText(waitsOf([{ id: 'a', name: 'A', since, most }], DAY)[0]!, DAY)
  assert.deepEqual([clock('2026-12-30', 4), clock('2026-12-31', 4), clock(DAY), clock('2026-12-26'), clock('2026-12-25', 5)], ['Due today', 'Due tomorrow', 'Due Jan 8, 2027', 'Late, waiting 7 days', 'Late, waiting 8 days'])
  // What could not wait is approved by the next day.
  assert.equal(clock('2027-01-01', 2), 'Due today')
})

test('an app says what is left to do with it, by where its review stands', () => {
  const job = (one: PartnerApp) => { const { title, next, detail, lines } = appJob({ app: one, company: company('quillmark') }); return { title, next, detail, lines } }
  const testing = app('quillmark', 'Tallyback Returns')
  assert.deepEqual([job(testing).title, job(testing).next, job(testing).detail], ['Finish testing Tallyback Returns', 'Finish testing it', 'It changes store data. It uses personal data'])
  assert.equal(job({ ...testing, seen: ['edit', 'personal'] }).title, 'Approve Tallyback Returns')
  assert.equal(job({ ...testing, status: 'Submitted' }).title, 'Test Tallyback Returns')
  const back = { ...askForChanges(testing, ['Say how long you keep the data.'], DAY), status: 'Submitted' as const }
  assert.deepEqual([job(back).title, job(back).detail, job(back).lines], ['Test Tallyback Returns again', '1 change we asked for', ['We asked: “Say how long you keep the data.”']])
  // Started on, it still says what was asked for, also when no check is left.
  const again = { ...back, status: 'In review' as const, seen: [] }
  assert.deepEqual([job(again).detail, job(again).lines[0]], ['1 change we asked for. It changes store data. It uses personal data', 'We asked: “Say how long you keep the data.”'])
  assert.deepEqual([job({ ...again, seen: ['edit', 'personal'] }).title, job({ ...again, seen: ['edit', 'personal'] }).detail], ['Approve Tallyback Returns', 'Look at the 1 change we asked for first'])
  assert.equal(job(app('oxbow', 'Till Talk Surveys')).title, 'Look at Till Talk Surveys', 'the agent passed all of it')
  const fixed = { ...app('ternbridge', 'Askwell Chat') }
  assert.equal(job({ ...fixed, frozen: { ...fixed.frozen!, told: { on: DAY, note: 'Each chat has its own key now.' } } }).lines[0], '“Each chat has its own key now.”')
})

test('with the partner an app says what the partner does, and a live one nothing', () => {
  assert.equal(appTurn(app('quillmark', 'Fitline Sizes')).text, '2 changes to make')
  assert.equal(appTurn({ ...app('quillmark', 'Fitline Sizes'), requests: [{ id: 'r', text: 'x', done: true }] }).text, 'Changes made, not sent back yet')
  assert.equal(appTurn(app('quillmark', 'Packline Labels')).text, 'Its partner chooses when it goes live')
  assert.equal(appTurn(app('quillmark', 'Packline Labels'), true).text, 'Waits until its partner is active again')
  assert.equal(appTurn(app('ternbridge', 'Askwell Chat')).text, 'Its partner fixes it, then tells us')
  assert.equal(appTurn(app('quillmark', 'Slotwise Delivery')), NOBODY)
})

test('each request asks its question, and one for somebody else only says that it waits', () => {
  const ask = (what: Approval['what'], more: Partial<Approval> = {}): Approval => ({ id: 'a', what, companyId: 'ternbridge', appId: '', why: 'Why.', fix: '', stops: false, urgent: false, by: 'odile', on: DAY, ...more })
  const title = (one: Approval, about?: PartnerApp) => requestJob({ one, app: about, company: company('ternbridge') }, 'Odile Farrow').title
  const chat = app('ternbridge', 'Askwell Chat')
  assert.deepEqual([title(ask('freeze', { urgent: true }), chat), title(ask('freeze'), chat), title(ask('unfreeze'), chat), title(ask('suspend')), title(ask('suspend', { urgent: true })), title(ask('reactivate')), title(ask('terms', { terms: { share: 0.05 } })), title(ask('terms', { terms: null }))],
    ['Should Askwell Chat stay frozen?', 'Freeze Askwell Chat?', 'Unfreeze Askwell Chat?', 'Suspend Ternbridge?', 'Should Ternbridge stay suspended?', 'Make Ternbridge active again?', 'New terms for Ternbridge?', 'The standard terms again for Ternbridge?'])
  const detail = (more: Partial<Approval>) => requestJob({ one: ask('freeze', more), app: chat, company: company('ternbridge') }, 'Odile Farrow').detail
  assert.deepEqual([detail({ urgent: true, stops: true }), detail({ stops: true }), detail({})], ['It has stopped for 87 stores', 'It will stop for 87 stores', 'It will keep working for 87 stores'])
  assert.deepEqual([secondPerson(ask('terms')).text, secondPerson(ask('terms')).rank], ['Waits for a second person', 1])
})

test('a partner’s own turn is the first thing that stops it', () => {
  const turn = (more: Partial<Parameters<typeof partnerTurn>[0]>) => partnerTurn({ suspended: false, signs: false, missing: [], held: '', ...more }).text
  assert.deepEqual([turn({ suspended: true, signs: true }), turn({ signs: true }), turn({ missing: ['tax number', 'bank account'], held: '$50' }), turn({ missing: ['tax number'] }), turn({})],
    ['Has to fix it first', 'Has to sign the agreement', 'No tax number, no bank account: $50 on hold', '', ''])
  assert.equal(answerJob(company('stonecrop'), { fixed: 'Done.', wish: 'More.' }).next, 'Check what it fixed', 'a fix goes before a wish')
  assert.equal(whyHeld({ ...record('paper-lantern').details }, true), 'suspended, no tax number')
})

test('everything a person looks at in an application is named', () => {
  const checks = [{ id: 'name' as const, label: '', passed: false, detail: '' }, { id: 'email' as const, label: '', passed: true, detail: '' }]
  assert.deepEqual(thingsToLookAt({ wish: 'More.' }, checks), ['Website does not fit the name', 'Asks for other terms'])
  assert.deepEqual(thingsToLookAt({ wish: null, answeredBy: 'agent' }, checks), [])
})

test('the order: late first, requests before the rest of it, then what is due soonest, and no clock last', () => {
  const one = (id: string, late: boolean, due: string, request = false) => ({ id, late, due, request }) as Work & { due: string; request: boolean }
  const all = [one('raise', false, ''), one('later', false, '2027-01-09'), one('late', true, '2026-12-30'), one('request on time', false, '2027-01-07', true), one('today', false, DAY), one('late request', true, '2027-01-01', true)]
  assert.deepEqual(all.sort(inOrder).map(({ id }) => id), ['late request', 'late', 'today', 'request on time', 'later', 'raise'])
})

const accounts = ALL_PARTNERS.map((one) => { const { apps, ...rest } = record(one.id); return { company: { ...one, suspended: !!rest.suspended }, apps, statements: statementsFor({ ...rest, apps }, TODAY, () => termsOf(one)) } })

test('the next payout is everybody’s on that day, without what is on hold', () => {
  const next = nextPayouts(accounts)!
  assert.deepEqual([next.on, next.sent, next.months.map((one) => one.key)], ['2027-01-15', false, ['2026-12']])
  const december = accounts.flatMap(({ statements }) => statements.filter((one) => one.month.key === '2026-12' && one.total && one.status === 'Upcoming'))
  assert.equal(next.partners, december.length)
  assert.ok(Math.abs(next.total - december.reduce((total, one) => total + one.total, 0)) < 0.011)
  assert.ok(accounts.some(({ statements }) => statements.some((one) => one.status === 'On hold')))
  assert.equal(nextPayouts([]), null)
})

test('an app that stopped keeps its row beside the month before, and the total stays what it was', () => {
  const [now, last] = ['2027-01', '2026-12'].map((month) => salesByApp(accounts, month)) as [ReturnType<typeof salesByApp>, ReturnType<typeof salesByApp>]
  const rows = besideLast(now, last)
  const sum = (list: { sales: number }[]) => Math.round(list.reduce((total, one) => total + one.sales, 0) * 100) / 100
  assert.equal(sum(rows), sum(now))
  const chat = rows.find((one) => one.app.name === 'Askwell Chat')!
  assert.deepEqual([chat.sales, chat.share, chat.before > 0], [0, 0, true])
  assert.deepEqual([changeText(5, 1, 'Dec'), changeText(1, 5, 'Dec'), changeText(5, 5.2, 'Dec'), changeText(5, 0, 'Dec'), changeText(0, 0, 'Dec')], ['+$4 on Dec', '−$4 on Dec', 'As in Dec', 'Nothing in Dec', 'As in Dec'])
  assert.equal(customersPay(record('larkfield')), record('larkfield').earlier!.monthly + record('larkfield').referrals.filter((one) => ['Won', 'Live'].includes(one.stage)).reduce((total, one) => total + one.monthly, 0))
})
