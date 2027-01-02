// What takes two people at Maropost (src/partners/approvals.ts): who may approve, what freezing does to an app, to the
// stores that have it and to what they pay, how it is undone, and what each side reads meanwhile.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { activityOf, newsOf } from '../../src/partners/activity.ts'
import type { Approval, ApprovalForm, Staff } from '../../src/partners/approvals.ts'
import {
  approvalStatus, approveBy, appTopic, BACK, blankFreeze, canFreeze, declinedBack, forStores, freezeApp, freezeProblems, FROZE, frozenMeans, isNotFixed,
  mayAnswer, mayWithdraw, NOT_FIXED, notFixed, openFor, partnerTopic, requestName, takenBefore, takenBy, tellFixed, termsTopic, TOLD, unfreezeApp,
} from '../../src/partners/approvals.ts'
import { findApps, everyApp, inAppStore, liveSince } from '../../src/partners/appStore.ts'
import { appLater, appSalesAt, publishApp, storesAt, storesOn, storesWith } from '../../src/partners/apps.ts'
import { cameOn, pipeline, reviewFigures, withMaropost } from '../../src/partners/maropost.ts'
import { ALL_PARTNERS, seedRecord } from '../../src/partners/seeds.ts'
import { seedApprovals } from '../../src/partners/seedsOffice.ts'
import { appSteps, approvalSteps } from '../../src/partners/steps.ts'
import { appNext, partnerTasks } from '../../src/partners/tasks.ts'
import { monthlyCharge, withStore } from '../../src/partners/visitor.ts'
import { localDateKey } from '../../src/utils/localDate.ts'

const TODAY = new Date(2027, 0, 2, 10)
const DAY = localDateKey(TODAY)
const LATER = '2027-01-09'
const plain = (key: string) => key
const company = ALL_PARTNERS.find((one) => one.id === 'quillmark')!
const made = ALL_PARTNERS.flatMap((one) => seedRecord(one.id, TODAY).apps.map((app) => ({ app, company: one })))
const appAt = (status: string) => seedRecord('quillmark', TODAY).apps.find((app) => app.status === status)!
const form = (more: Partial<ApprovalForm> = {}): ApprovalForm => ({ ...blankFreeze(), why: ' Orders are marked as shipped twice. ', fix: ' Mark an order once. ', ...more })
const asked = (more: Partial<Approval> = {}): Approval => ({ id: 'a1', what: 'freeze', companyId: 'quillmark', appId: '1042', ...form(), by: 'you', on: DAY, ...more })
const SLOTWISE = appTopic('1042')
const answered = (as: 'Approved' | 'Declined' | 'Withdrawn', by: Staff = 'odile', note = '') => ({ answer: { as, by, on: DAY, note } })

test('whoever asks never approves, and only they take it back', () => {
  for (const [by, other] of [['you', 'odile'], ['odile', 'you']] as const) {
    const one = asked({ by })
    assert.deepEqual([mayAnswer(one, by), mayAnswer(one, other)], [false, true])
    assert.deepEqual([mayWithdraw(one, by), mayWithdraw(one, other)], [true, false])
  }
  const done = asked(answered('Approved'))
  assert.equal(mayAnswer(done, 'odile') || mayWithdraw(done, 'you'), false, 'an answer stands')
})

test('a request says what it is and where it stands', () => {
  assert.deepEqual([requestName(asked(), 'Slotwise'), requestName(asked({ what: 'unfreeze' }), 'Slotwise')], ['Freeze Slotwise', 'Unfreeze Slotwise'])
  for (const urgent of [false, true]) assert.equal(approvalStatus(asked({ urgent })), 'Awaiting approval')
  for (const as of ['Approved', 'Declined', 'Withdrawn'] as const) assert.equal(approvalStatus(asked(answered(as))), as)
  assert.equal(approveBy(asked({ on: '2026-12-31' })), '2027-01-01', 'a second person looks by the next day')
})

test('an app has one open request at a time, and a frozen one knows what froze it', () => {
  const declined = asked({ id: 'a0', ...answered('Declined') })
  const all = [asked(), declined, asked({ id: 'b1', appId: '1043' })]
  assert.equal(openFor(all, SLOTWISE)!.id, 'a1')
  assert.equal(openFor([declined], SLOTWISE), undefined)
  const about = (what: Approval['what'], id: string) => asked({ id, what, appId: '' })
  const both = [about('terms', 't1'), about('suspend', 's1'), ...all]
  assert.deepEqual([termsTopic, partnerTopic].map((topic) => openFor(both, topic('quillmark'))!.id), ['t1', 's1'], 'a partner’s terms and its place are two things')
  assert.equal(takenBy(all, SLOTWISE), undefined, 'asked or declined froze nothing')
  const froze = asked({ id: 'a2', ...answered('Approved') })
  assert.equal(takenBy([asked({ id: 'a3', what: 'unfreeze' }), froze, declined], SLOTWISE)!.id, 'a2')
  assert.equal(takenBy([asked({ urgent: true })], SLOTWISE)!.id, 'a1', 'one that could not wait did, before its answer')
})

test('a request to put an app back keeps the reason of its own freeze, and a no is remembered until the next request', () => {
  const back = asked({ id: 'u1', what: 'unfreeze', ...answered('Approved') })
  const all = [asked({ id: 'f2', why: 'The second time.', ...answered('Approved') }), back, asked({ id: 'f1', why: 'The first time.', ...answered('Approved') })]
  assert.equal(takenBefore(all, back)!.why, 'The first time.')
  const no = { ...back, ...answered('Declined', 'odile', 'Two stores still see it.') }
  assert.equal(declinedBack([no, all[2]!], SLOTWISE)!.answer!.note, 'Two stores still see it.')
  assert.deepEqual([all, [asked({ id: 'u2', what: 'unfreeze' }), no], [asked(answered('Declined'))]].map((some) => declinedBack(some, SLOTWISE)), [undefined, undefined, undefined])
})

test('a request needs a reason and what has to change, as the partner reads both', () => {
  assert.deepEqual(Object.keys(freezeProblems(blankFreeze())), ['why', 'fix'])
  assert.deepEqual(freezeProblems(form()), {})
})

test('only an app that is live or approved can be frozen', () => {
  for (const status of ['Live', 'Approved']) assert.equal(canFreeze(appAt(status)), true, status)
  for (const status of ['In review', 'Changes requested', 'Draft']) {
    const app = appAt(status)
    assert.equal(canFreeze(app), false, status)
    assert.equal(freezeApp(app, form(), DAY), app)
  }
})

test('a frozen app is out of the store, keeps working for who has it, and comes back as it was', () => {
  const live = appAt('Live')
  const frozen = freezeApp(live, form(), DAY)
  assert.deepEqual([frozen.status, frozen.frozen!.on, frozen.frozen!.why, frozen.events[0]!.note], ['Frozen', DAY, 'Orders are marked as shipped twice.', FROZE])
  assert.equal(inAppStore([{ app: frozen, company }]).length, 0)
  assert.deepEqual([storesAt(frozen), appSalesAt(frozen), storesWith(frozen)], [storesAt(live), appSalesAt(live), storesAt(live)], 'its stores still use it and pay')
  const back = unfreezeApp(frozen, LATER)
  assert.deepEqual([back.status, back.events[0]!.note, back.events[0]!.date, back.frozen], ['Live', BACK.Live, LATER, undefined])
  assert.deepEqual(back.stores, live.stores)
  assert.equal(unfreezeApp(live, DAY), live, 'there is nothing to undo')
})

test('an approved app goes back to approved: the partner still chooses when it goes live', () => {
  const back = unfreezeApp(freezeApp(appAt('Approved'), form(), DAY), DAY)
  assert.deepEqual([back.status, back.events[0]!.note], ['Approved', BACK.Approved])
  assert.equal(publishApp(back, DAY).status, 'Live')
})

test('where it stops for the stores that have it nobody pays, and they have it back afterwards', () => {
  const live = appAt('Live')
  const frozen = freezeApp(live, form({ stops: true }), DAY)
  assert.deepEqual([storesAt(frozen), appSalesAt(frozen), storesWith(frozen)], [0, 0, storesAt(live)])
  for (const { id } of live.plans) assert.equal(storesOn(frozen, id), storesOn(live, id), `${id} keeps its price: its stores come back to it`)
  assert.equal(storesAt(frozen, 1), storesAt(live, 1), 'what was paid before stays')
  const later = appLater(frozen, 2)
  assert.deepEqual([0, 1, 2].map((ago) => appSalesAt(later, ago)), [0, 0, 0], 'nor in the months it stays frozen')
  const back = unfreezeApp(later, LATER)
  assert.deepEqual([storesAt(back), appSalesAt(back), appSalesAt(back, 1)], [storesAt(live), appSalesAt(live), 0])
})

test('a store is not charged for a stopped app, and one it removes meanwhile does not come back', () => {
  const live = appAt('Live')
  const { id, price } = live.plans.find((plan) => plan.price)!
  const installs = { [live.id]: { planId: id, since: DAY } }
  assert.equal(monthlyCharge([freezeApp(live, form(), DAY)], installs), price, 'it still works, so it costs what it did')
  const stopped = freezeApp(live, form({ stops: true }), DAY)
  assert.equal(monthlyCharge([stopped], installs), 0)
  assert.equal(storesAt(unfreezeApp(withStore(stopped, id, -1), LATER)), storesAt(live) - 1)
})

test('the partner says it is fixed, Maropost looks, and it can go back and forth', () => {
  const frozen = freezeApp(appAt('Live'), form(), DAY)
  assert.equal(withMaropost(frozen), false, 'it is the partner’s turn')
  assert.equal(tellFixed(frozen, '  ', DAY), frozen)
  const told = tellFixed(frozen, ' Once an order, since version 2. ', DAY)
  assert.deepEqual([told.frozen!.told, told.events[0]!.note], [{ on: DAY, note: 'Once an order, since version 2.' }, TOLD])
  assert.deepEqual([withMaropost(told), cameOn(told, LATER)], [true, DAY])
  assert.equal(tellFixed(told, 'Again.', DAY), told, 'once is enough')
  const again = notFixed(told, ' Two stores still see it. ', LATER)
  assert.deepEqual([again.status, again.frozen!.fix, again.frozen!.told, again.events[0]!.note], ['Frozen', 'Two stores still see it.', undefined, NOT_FIXED])
  assert.deepEqual([isNotFixed(frozen), isNotFixed(told), isNotFixed(again), withMaropost(again)], [false, false, true, false])
  assert.equal(notFixed(frozen, 'x', DAY), frozen, 'nothing was said to be fixed')
  const live = appAt('Live')
  assert.equal(tellFixed(live, 'x', DAY), live)
})

test('a while out of the store does not make an app new, nor its review longer', () => {
  const live = appAt('Live')
  const back = unfreezeApp(freezeApp(live, form(), DAY), LATER)
  assert.equal(liveSince(back), liveSince(live))
  const newest = (app: typeof live) => findApps(made.map((one) => (one.app.id === app.id ? { ...one, app } : one)), { ...everyApp(), sort: 'newest' }).map((one) => one.app.id)
  assert.deepEqual(newest(back), newest(live))
  const approved = appAt('Approved')
  const again = unfreezeApp(freezeApp(approved, form(), DAY), LATER)
  assert.equal(reviewFigures([{ app: again, company }], [], LATER).daysToApprove, reviewFigures([{ app: approved, company }], [], LATER).daysToApprove)
})

test('frozen apps have a stage of their own, by the day they were frozen', () => {
  const told = tellFixed(freezeApp(appAt('Live'), form(), DAY), 'Done.', '2027-01-05')
  const [card] = pipeline([{ app: told, company }], LATER).find((stage) => stage.status === 'Frozen')!.cards
  assert.deepEqual([card!.days, card!.withUs], [7, 4], 'seven days frozen, four of them with Maropost')
})

/* ── What each side reads ── */

test('the way back reads the same on both sides, in words of their own', () => {
  const frozen = freezeApp(appAt('Live'), form(), DAY)
  const states = (app: typeof frozen) => appSteps(app, plain).map((step) => step.state)
  assert.deepEqual(appSteps(frozen, plain).map((step) => step.title), ['Frozen', 'Checked by Maropost', 'Back in the app store'])
  assert.deepEqual(appSteps(frozen, plain, 'maropost').map((step) => step.title), ['Frozen', 'Checked by us', 'Back in the app store'])
  assert.deepEqual([states(frozen), states(tellFixed(frozen, 'Done.', DAY))], [['stopped', 'todo', 'todo'], ['done', 'current', 'todo']])
  assert.equal(appSteps(freezeApp(appAt('Approved'), form(), DAY), plain).at(-1)!.title, 'Approved again')
  const live = appAt('Live')
  assert.deepEqual(appSteps(unfreezeApp(freezeApp(live, form(), DAY), LATER), plain), appSteps(live, plain), 'once it is back its way reads as before')
})

test('a request tells who asked, who decided and what came of it', () => {
  const live = appAt('Live')
  const name = (who: Staff) => ({ you: 'you', odile: 'Odile Farrow', ansel: 'Ansel Pryde' })[who]
  const steps = (one: Approval, app = live, late = false) => approvalSteps(one, { app, partner: 'Quillmark Labs', late }, name, plain).map(({ title, state }) => `${title}: ${state}`)
  assert.deepEqual(steps(asked()), ['Asked by you: done', 'Waiting for a second person: current', 'Frozen: todo'])
  assert.deepEqual(steps(asked(answered('Approved'))), ['Asked by you: done', 'Approved by Odile Farrow: done', 'Frozen: done'])
  assert.deepEqual(steps(asked({ by: 'odile', ...answered('Declined', 'you', 'One store only.') })), ['Asked by Odile Farrow: done', 'Declined by you: stopped'])
  assert.equal(approvalSteps(asked(answered('Declined', 'odile', 'One store only.')), { app: live, partner: '', late: false }, name, plain)[1]!.detail, '“One store only.” Nothing has changed.')
  const frozen = freezeApp(live, form({ stops: true }), DAY)
  const urgent = asked({ urgent: true })
  assert.deepEqual(steps(urgent, frozen), ['Frozen at once by you: done', 'Waiting for a second person: current'])
  assert.deepEqual(steps(urgent, frozen, true), ['Frozen at once by you: done', 'No second person yet: stopped'])
  const detail = (one: Approval, app: typeof live, step = 1) => approvalSteps(one, { app, partner: 'Quillmark Labs', late: false }, name, plain)[step]!.detail
  assert.match(detail(urgent, frozen)!, /Decline, and it is back in the app store at once\./)
  const approved = appAt('Approved')
  assert.match(detail(urgent, freezeApp(approved, form(), DAY))!, /Decline, and Quillmark Labs can put it live\./, 'one that was never live does not come back into the store')
  assert.deepEqual([detail(asked(), live, 2), detail(asked(), approved, 2)].map((text) => text!.split('.')[0]), ['Out of the app store', 'It cannot go live'])
  assert.equal(approvalSteps({ ...urgent, ...answered('Declined') }, { app: unfreezeApp(frozen, DAY), partner: '', late: false }, name, plain)[1]!.detail, 'It is back in the app store.')
  assert.deepEqual(steps(asked({ what: 'unfreeze' }), frozen), ['Asked by you: done', 'Waiting for a second person: current', 'Back in the app store: todo'])
})

test('Home and the bell tell the partner, and stop telling once it is done', () => {
  const record = seedRecord('quillmark', TODAY)
  const live = record.apps.find((one) => one.status === 'Live')!
  const now = (app: typeof live) => ({ ...record, apps: record.apps.map((one) => (one.id === app.id ? app : one)) })
  const tasks = (app: typeof live) => partnerTasks(now(app)).filter((task) => task.id === `frozen-${app.id}`).map((task) => [task.group, task.title, task.detail])
  const bell = (app: typeof live) => newsOf(activityOf(now(app)), [], DAY).filter((one) => one.to.params?.appId === app.id).map((one) => one.text)
  const frozen = freezeApp(live, form(), DAY)
  assert.deepEqual([tasks(frozen), bell(frozen)[0], appNext(frozen)], [[['now', `${live.name} is frozen`, 'Mark an order once.']], `${live.name} is frozen`, 'Fix it, then tell Maropost'])
  const told = tellFixed(frozen, 'Done.', DAY)
  assert.deepEqual([tasks(told), bell(told).length, appNext(told)], [[], bell(frozen).length, 'Maropost checks your fix'], 'what it did itself is not in its bell')
  assert.equal(activityOf(now(told))[0]!.text, `You told Maropost that ${live.name} is fixed`)
  const again = notFixed(told, 'Two stores still see it.', DAY)
  assert.deepEqual([tasks(again), bell(again)[0]], [[['now', `${live.name} is not fixed yet`, 'Two stores still see it.']], `${live.name} is not fixed yet`])
  const back = unfreezeApp(frozen, DAY)
  assert.deepEqual([tasks(back), bell(back)[0]], [[], `${live.name} is back in the app store`])
})

test('what a request means for stores is said as it will be, and as it is once it is done', () => {
  const live = appAt('Live')
  const count = `${storesWith(live)} stores`
  const frozen = freezeApp(live, form({ stops: true }), DAY)
  assert.deepEqual([
    forStores(asked({ stops: true }), live, false), forStores(asked({ stops: true, ...answered('Approved') }), frozen, true), forStores(asked({ stops: true, ...answered('Declined') }), frozen, false),
    forStores(asked(), live, false), forStores(asked({ what: 'unfreeze' }), frozen, false), forStores(asked(), appAt('Approved'), false),
  ], [
    `${count}. It will stop for them, and they will not pay until it is back.`, `${count}. It has stopped for them, and they do not pay until it is back.`, count,
    `${count}. It will keep working for them.`, `${count}. It will work for them again, and they will pay again.`, 'None yet',
  ])
  assert.match(frozenMeans(frozen), new RegExp(`has stopped for the ${count} that have it`))
  assert.match(frozenMeans(freezeApp(live, form(), DAY)), /can still use it, and you earn as before/)
  assert.equal(frozenMeans(freezeApp(appAt('Approved'), form({ stops: true }), DAY)), 'It cannot go live until it is fixed.')
})

test('the sample requests fit the apps they are about, and keep both names', () => {
  const samples = seedApprovals(TODAY)
  assert.deepEqual(samples.map((one) => one.on), samples.map((one) => one.on).sort().reverse(), 'newest first')
  for (const one of samples.filter(({ appId }) => appId)) {
    const { app, company } = made.find((made) => made.app.id === one.appId)!
    assert.equal(company.id, one.companyId)
    assert.equal(app.status, one.urgent ? 'Frozen' : 'Live', app.name)
  }
  for (const one of samples) {
    if (one.answer) assert.ok(one.answer.as === 'Withdrawn' ? one.answer.by === one.by : one.answer.by !== one.by, 'never by whoever asked')
    else assert.notEqual(one.by, 'you', 'the visitor can answer it')
  }
  assert.deepEqual([...new Set(samples.filter((one) => !one.answer).map((one) => one.what))].sort(), ['freeze', 'suspend', 'terms'], 'one of each waits')
  assert.ok(samples.some((one) => !one.answer && one.urgent) && samples.some((one) => !one.answer && !one.urgent) && samples.some((one) => one.answer))
})
