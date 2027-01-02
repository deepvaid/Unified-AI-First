// A partner working in an account its merchant already has (src/partners/access.ts): asking with the account number and
// the access code, the merchant's answer, what each side can change later, and what ends by itself.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import type { AccountAccess, AskForm } from '../../src/partners/access.ts'
import {
  ACCOUNT_AREAS, accessCode, accessNews, askAgain, askFor, askProblems, blankAsk, canAsk, changeRights, comers, decline, endAccess, hasRights, inOrder, isAccessBook,
  leave, letIn, newAccessBook, noRights, opened, rightsText, sameCode, seesPeople, sendPeople, spacedCode, standingText, statusOf, stepText, takeBack, triedToday, wentUnused,
} from '../../src/partners/access.ts'
import { PARTNER_COMPANIES, seedRecord } from '../../src/partners/seeds.ts'
import { seedAccess } from '../../src/partners/seedsAccess.ts'
import { localDateKey } from '../../src/utils/localDate.ts'

const TODAY = new Date(2027, 0, 2, 10)
const day = (offset: number) => localDateKey(new Date(2027, 0, 2 + offset))
const DAY = day(0)
const FORM: AskForm = { accountId: '2000290', code: '123456', asked: { ...noRights(), store: 'edit', reports: 'view' }, why: 'We rebuild your product pages before spring.', people: ['m1', 'm2'] }
const asked = (on = DAY) => askFor('quillmark', FORM, on)
const inside = (on = DAY) => letIn(asked(on), FORM.asked, 'Sarah Connor', on)
const seeds = seedAccess(TODAY)
const seed = (id: string): AccountAccess => seeds.find((one) => one.id === id)!

test('a request needs both numbers, what for, what it needs and who comes', () => {
  assert.deepEqual(Object.keys(askProblems(blankAsk())), ['accountId', 'code', 'asked', 'why', 'people'])
  assert.deepEqual(askProblems(FORM), {})
  assert.deepEqual(askProblems({ ...FORM, accountId: ' 2000 290 ', code: '123 456' }), {}, 'spaces do not matter')
  assert.deepEqual(Object.keys(askProblems({ ...FORM, why: 'Theme work' })), ['why'])
})

test('a partner does not ask twice for one account, and can ask again once it is over', () => {
  assert.match(askProblems(FORM, 'Request sent').accountId!, /has not answered/)
  assert.match(askProblems(FORM, 'Active').accountId!, /access to this account already/)
  assert.ok(askProblems(FORM, 'Paused').accountId)
  for (const status of ['Declined', 'Expired', 'Ended', 'Cancelled'] as const) assert.deepEqual(askProblems(FORM, status), {}, status)
  assert.equal(canAsk(undefined), true)
})

test('the code has six digits, goes with one account and changes when it is made anew', () => {
  const code = accessCode('2000290')
  assert.match(code, /^\d{6}$/)
  assert.equal(accessCode('2000290'), code)
  assert.notEqual(accessCode('2000290', 1), code)
  assert.notEqual(accessCode('2000291'), code)
  assert.equal(sameCode(spacedCode(code), code), true)
  assert.equal(sameCode(accessCode('2000290', 1), code), false)
  assert.equal(triedToday({ on: DAY, count: 5 }, DAY), 5)
  assert.equal(triedToday({ on: day(-1), count: 5 }, DAY), 0, 'a new day, new tries')
})

test('asking gives nothing: only the merchant’s yes does, with what it chose', () => {
  const request = asked()
  assert.equal(statusOf(request, DAY), 'Request sent')
  assert.equal(hasRights(request.can), false)
  const less = { ...FORM.asked, store: 'view' as const }
  const yes = letIn(request, less, 'Sarah Connor', DAY)
  assert.equal(statusOf(yes, DAY), 'Active')
  assert.deepEqual(yes.can, less)
  assert.deepEqual(yes.asked, FORM.asked, 'what it asked for stays to be read')
  assert.equal(letIn(request, noRights(), 'Sarah Connor', DAY), request, 'a yes to nothing is not one')
})

test('the merchant says no with a word, and nobody is let in who did not ask', () => {
  const no = decline(asked(), '  We have an agency. ', 'Sarah Connor', DAY)
  assert.equal(statusOf(no, DAY), 'Declined')
  assert.equal(no.events[0]!.note, 'We have an agency.')
  assert.equal('note' in decline(asked(), ' ', 'Sarah Connor', DAY).events[0]!, false)
  assert.equal(letIn(no, FORM.asked, 'Sarah Connor', DAY), no)
  assert.equal(decline(inside(), '', 'Sarah Connor', DAY).state, 'in', 'somebody who is in is not declined but ended')
})

test('both can end it, and both read who did', () => {
  const ended = endAccess(inside(), 'Sarah Connor', DAY)
  const left = leave(inside(), DAY)
  for (const one of [ended, left]) {
    assert.equal(statusOf(one, DAY), 'Ended')
    assert.equal(hasRights(one.can), false)
  }
  assert.match(standingText(ended, 'Ended', 'partner', String), /^The merchant ended it/)
  assert.match(standingText(ended, 'Ended', 'merchant', String), /^You ended it/)
  assert.match(standingText(left, 'Ended', 'merchant', String), /^They ended it/)
  assert.equal(stepText(ended.events[0]!, 'merchant'), 'Access ended by Sarah Connor')
  assert.equal(stepText(ended.events[0]!, 'partner'), 'The merchant ended your access', 'a partner does not read who it was')
  assert.equal(statusOf(takeBack(asked(), DAY), DAY), 'Cancelled')
  assert.equal(takeBack(inside(), DAY).state, 'in')
})

test('a request ends by itself after 30 days, and access after 90 unused ones', () => {
  assert.equal(statusOf(asked(day(-30)), DAY), 'Request sent')
  assert.equal(statusOf(asked(day(-31)), DAY), 'Expired')
  const old = inside(day(-91))
  assert.equal(statusOf(inside(day(-90)), DAY), 'Active')
  assert.equal(statusOf(old, DAY), 'Expired')
  assert.equal(wentUnused(old, 'Expired'), true)
  assert.equal(wentUnused(asked(day(-31)), 'Expired'), false)
  assert.equal(statusOf(opened(old, day(-5)), DAY), 'Active', 'one visit keeps it')
  assert.equal(statusOf(letIn(old, old.can, 'Sarah Connor', DAY), DAY), 'Active', 'the merchant can let it in again')
})

test('a suspended partner is kept out, and its access is not lost', () => {
  assert.equal(statusOf(inside(), DAY, true), 'Paused')
  assert.equal(statusOf(inside(), DAY, false), 'Active')
  assert.equal(statusOf(asked(), DAY, true), 'Request sent')
  assert.equal(endAccess(inside(), 'Sarah Connor', DAY).state, 'out', 'the merchant can still end it')
})

test('asking again goes on with the same history, and needs the code again', () => {
  const no = decline(asked(day(-10)), 'Not now', 'Sarah Connor', day(-9))
  const { team } = seedRecord('quillmark', TODAY)
  const form = askAgain(no, team)
  assert.equal(form.code, '')
  assert.deepEqual([form.accountId, form.why, form.asked], [FORM.accountId, FORM.why, FORM.asked])
  const again = askFor('quillmark', { ...form, code: '654321' }, DAY, no)
  assert.equal(again.id, no.id)
  assert.deepEqual(again.events.map((event) => event.step), ['asked', 'declined', 'asked'])
  assert.equal(statusOf(again, DAY), 'Request sent')
  const ended = endAccess(opened(inside(day(-9)), day(-8)), 'Sarah Connor', day(-7))
  assert.equal(askFor('quillmark', FORM, DAY, ended).used, day(-8), 'when it was last there is not forgotten')
})

test('the merchant changes what a partner can do; no change leaves no trace', () => {
  const one = inside()
  const more = { ...one.can, products: 'edit' as const }
  assert.equal(changeRights(one, more, 'Sarah Connor', DAY).events[0]!.step, 'changed')
  assert.equal(changeRights(one, { ...one.can }, 'Sarah Connor', DAY), one)
  assert.equal(changeRights(one, noRights(), 'Sarah Connor', DAY), one, 'to take everything away is to end it')
})

test('who leaves the team has no way in, and neither has somebody who was only invited', () => {
  const { team } = seedRecord('quillmark', TODAY)
  const one = { ...inside(), people: ['m2', 'm3', 'm5'] }
  assert.deepEqual(comers(one, team).map(({ name }) => name), ['Theo Lavoie', 'Grace Omondi'])
  assert.deepEqual(comers(one, team.filter(({ id }) => id !== 'm2')).map(({ name }) => name), ['Grace Omondi'])
  assert.equal(sendPeople(one, ['m5', 'm3', 'm2'], DAY), one, 'the same people in another order')
  assert.equal(sendPeople(one, [], DAY), one, 'somebody has to come')
  assert.equal(sendPeople(one, ['m1'], DAY).events[0]!.step, 'people')
})

test('what a partner can do reads as one line', () => {
  assert.equal(rightsText(noRights()), 'Nothing')
  assert.equal(rightsText({ ...noRights(), store: 'edit', products: 'edit', reports: 'view' }), 'Edit online store and products, view reports')
  assert.equal(rightsText({ ...noRights(), reports: 'view' }), 'View reports')
  const all = (level: 'view' | 'edit') => Object.fromEntries(ACCOUNT_AREAS.map(({ id }) => [id, level])) as AccountAccess['can']
  assert.equal(rightsText(all('edit')), 'Edit everything')
  assert.equal(rightsText({ ...all('view'), store: 'none' }), 'View products, orders and 5 more')
  assert.equal(seesPeople({ ...noRights(), contacts: 'view' }), true)
  assert.equal(seesPeople({ ...noRights(), store: 'edit' }), false)
})

test('the partner hears what the merchant did, not what it did itself', () => {
  const news = accessNews(endAccess(inside(day(-3)), 'Sarah Connor', DAY), 'Scooter Village')
  assert.deepEqual(news.map(({ text, own }) => [text, !!own]), [['Scooter Village ended your access', false], ['Scooter Village let you in', false], ['You asked for access to Scooter Village', true]])
  assert.equal(new Set(news.map(({ id }) => id)).size, 3)
  assert.doesNotMatch(news.map(({ text }) => text).join(), /Sarah/)
})

test('the samples show every way it can stand, with people who are in the team', () => {
  const statuses = seeds.map((one) => statusOf(one, DAY))
  assert.deepEqual([...new Set(statuses)].sort(), ['Active', 'Declined', 'Ended', 'Expired', 'Request sent'])
  assert.equal(new Set(seeds.map(({ id }) => id)).size, seeds.length)
  for (const one of seeds) {
    assert.ok(PARTNER_COMPANIES.some(({ id }) => id === one.companyId), one.id)
    assert.equal(comers(one, seedRecord(one.companyId, TODAY).team).length, one.people.length, one.id)
    assert.equal(hasRights(one.can), one.state === 'in', one.id)
    assert.deepEqual([...one.events].sort((a, b) => b.date.localeCompare(a.date)), one.events, `${one.id} is newest first`)
  }
  assert.equal(statusOf(seed('fennimoor-2000290'), DAY), 'Request sent', 'one waits in the shop the prototype opens with')
})

test('what waits comes first, then who is in, then what is over', () => {
  const rows = inOrder(seeds.filter((one) => one.accountId === '2000290').map((access) => ({ access, status: statusOf(access, DAY) })))
  assert.deepEqual(rows.map(({ status }) => status), ['Request sent', 'Active', 'Ended'])
})

test('what the browser kept is checked before it is used', () => {
  const book = { ...newAccessBook(), rows: seeds, codes: { 2000290: 2 }, tries: { quillmark: { on: DAY, count: 1 } } }
  assert.equal(isAccessBook(newAccessBook()), true)
  assert.equal(isAccessBook(JSON.parse(JSON.stringify(book))), true)
  const first = seeds[0]!
  for (const [what, bad] of Object.entries({
    'no book': null,
    'rights that are not there': { ...book, rows: [{ ...first, can: { store: 'all' } }] },
    'in without having been let in': { ...book, rows: [{ ...first, events: [{ date: DAY, step: 'asked' }] }] },
    'a state of its own': { ...book, rows: [{ ...first, state: 'maybe' }] },
    'a code that is not a count': { ...book, codes: { 2000290: 'x' } },
  })) assert.equal(isAccessBook(bad), false, what)
})
