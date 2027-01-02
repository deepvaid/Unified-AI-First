// Ordering fast: a pasted list, saved lists, quotes, repeat orders, a store's own fields and an emailed order.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { listProblem, listQuantities, readOrderList } from '../../src/b2b/orderList.ts'
import { listNameProblem, listsFor } from '../../src/b2b/savedLists.ts'
import type { SavedList } from '../../src/b2b/savedLists.ts'
import { nextQuoteNumber, offerProblems, quoteStanding, quoteSums, quotesInOrder } from '../../src/b2b/quotes.ts'
import type { Quote } from '../../src/b2b/quotes.ts'
import { comingDays, nextDay, placed, repeatProblems, resume, skipNext } from '../../src/b2b/repeatOrders.ts'
import type { RepeatOrder } from '../../src/b2b/repeatOrders.ts'
import { fieldProblems, keptValues, ownFieldProblems } from '../../src/b2b/ownFields.ts'
import type { OwnField } from '../../src/b2b/ownFields.ts'
import { openQuestions, readEmailedOrder } from '../../src/b2b/emailOrder.ts'
import type { TradeBuyer } from '../../src/b2b/accounts.ts'
import type { Company } from '../../src/b2b/companies.ts'

const ROWS = [
  ['4001/1', 'Ceramic Brake Pads, Truck & SUV', 'Front', 'TQ-BRK-4471'], ['4001/2', 'Ceramic Brake Pads, Truck & SUV', 'Rear', 'TQ-BRK-4472'],
  ['4003/1', 'Coated Brake Rotor, Truck & SUV', 'Front', 'TQ-BRK-5171'], ['4003/2', 'Coated Brake Rotor, Truck & SUV', 'Rear', 'TQ-BRK-5172'],
  ['4005', 'Extended-Life Oil Filter, Compact', '', 'TQ-FLT-2105'], ['4009', 'Cabin Air Filter', '', 'TQ-FLT-3301'], ['4011', 'DOT 4 Brake Fluid', '', 'TQ-FLD-0412'],
  ['4012', 'AGM Battery', '', 'TQ-BAT-4801'], ['4016/4', 'All-Season Beam Wiper Blade', '22 in', 'TQ-WIP-7122'], ['4016/5', 'All-Season Beam Wiper Blade', '24 in', 'TQ-WIP-7124'],
].map(([key, name, variantTitle, sku]) => ({ key: key!, name: name!, variantTitle: variantTitle!, sku: sku! }))

test('a pasted list: every way people write a line, and the same product twice', () => {
  const lines = readOrderList('Part number, Qty\n10 x TQ-BRK-4471\ntq brk 4472 4\nTQ-FLT-2105, 24\nTQ-FLD-0412\t6\n- 2 pcs cabin air filter\nTQ-BRK-4471 2', ROWS)
  assert.deepEqual(lines.map(({ row, qty }) => [row?.sku, qty]), [['TQ-BRK-4471', 10], ['TQ-BRK-4472', 4], ['TQ-FLT-2105', 24], ['TQ-FLD-0412', 6], ['TQ-FLT-3301', 2], ['TQ-BRK-4471', 2]])
  assert.deepEqual(listQuantities(lines), { '4001/1': 12, '4001/2': 4, 4005: 24, 4011: 6, 4009: 2 })
})

test('a line that is not clear is a question: a mistyped number, a name for two, no quantity, nothing like it', () => {
  const [typo, two, count, nothing] = readOrderList('TQ-BRK-4417 3\n5 wiper blade\nTQ-BAT-4801\n7 snow chains', ROWS)
  assert.deepEqual([typo!.row, typo!.options[0]?.sku, listProblem(typo!)], [undefined, 'TQ-BRK-4471', 'Which one is it?'])
  assert.deepEqual([two!.options.map(({ variantTitle }) => variantTitle), two!.qty], [['22 in', '24 in'], 5])
  assert.deepEqual([count!.row?.sku, count!.qty, listProblem(count!)], ['TQ-BAT-4801', null, 'How many?'])
  assert.deepEqual([nothing!.options, listProblem(nothing!)], [[], 'No product has this number or name.'])
  assert.deepEqual(listQuantities([typo!, two!, count!, nothing!]), {})
})

test('saved lists: a buyer’s own and the shared ones, the last used first', () => {
  const list = (id: string, changes: Partial<SavedList>): SavedList => ({ id, companyId: 'co', name: id, by: 'nina', byName: 'Nina', shared: true, lines: [], updatedAt: '2027-01-01', ...changes })
  const lists = [list('a', {}), list('b', { shared: false }), list('c', { usedAt: '2027-01-05' }), list('d', { companyId: 'other' })]
  assert.deepEqual([listsFor(lists, 'co', 'nina').map(({ id }) => id), listsFor(lists, 'co', 'avery').map(({ id }) => id)], [['c', 'a', 'b'], ['c', 'a']])
  assert.deepEqual([listNameProblem(lists, 'co', ' A '), listNameProblem(lists, 'co', 'a', 'a'), listNameProblem(lists, 'co', '')], ['There is a list with this name already.', '', 'Give the list a name.'])
})

test('a quote: what it comes to, when it has expired, and the next number', () => {
  const quote = (changes: Partial<Quote>): Quote => ({ id: 'q', number: 'Q-1001', channelId: 'tq', companyId: 'co', buyer: { name: 'N', email: 'n@example.com' }, status: 'Sent', lines: [], note: '', askedAt: '2027-01-01', ...changes })
  const { usual, total, saved } = quoteSums([{ qty: 40, price: '48.74', offer: '44.00' }, { qty: 2, price: '10.00' }], 'USD')
  assert.deepEqual([usual.amount, total.amount, saved.amount], [196960, 178000, 18960])
  assert.deepEqual([quoteStanding(quote({ validUntil: '2027-01-02' }), '2027-01-02'), quoteStanding(quote({ validUntil: '2027-01-01' }), '2027-01-02'), quoteStanding(quote({ status: 'Ordered', validUntil: '2026-01-01' }), '2027-01-02')], ['Sent', 'Expired', 'Ordered'])
  assert.deepEqual([nextQuoteNumber([]), nextQuoteNumber([quote({ number: 'Q-1007' })])], ['Q-1001', 'Q-1008'])
  assert.deepEqual(offerProblems([{ qty: 1, offer: '0' }, { qty: 2, offer: '4.10' }], '2027-01-01', '2027-01-02', 'USD'), { lines: ['Enter a price, like 41.00.', ''], validUntil: 'Choose today or later.' })
  assert.deepEqual(quotesInOrder([quote({ id: 'sent' }), quote({ id: 'new', status: 'Requested', askedAt: '2027-01-02' }), quote({ id: 'old', status: 'Requested' })]).map(({ id }) => id), ['old', 'new', 'sent'])
})

test('repeat orders: the days that come, skipping one, a pause, and the 31st', () => {
  const order: RepeatOrder = { id: 'r', companyId: 'co', name: 'Oil', by: 'n', byName: 'N', rhythm: 'month', lines: [{ productId: 1, qty: 2 }], next: '2027-01-31', day: 31, poNumber: '', ask: false, status: 'Active', orders: [] }
  assert.deepEqual(comingDays(order, 4), ['2027-01-31', '2027-02-28', '2027-03-31', '2027-04-30'])
  assert.deepEqual([nextDay('2026-12-28', '2-weeks'), nextDay('2026-11-15', 'quarter')], ['2027-01-11', '2027-02-15'])
  assert.deepEqual([skipNext(order).next, comingDays({ ...order, status: 'Paused' }, 3), resume({ ...order, status: 'Paused' }, '2027-03-05').next], ['2027-02-28', [], '2027-03-31'])
  assert.deepEqual([placed(order, 9, '2027-01-31').next, placed(order, 9, '2027-01-31').orders], ['2027-02-28', [{ id: 9, date: '2027-01-31' }]])
  assert.deepEqual(Object.keys(repeatProblems({ name: '', next: '2026-01-01', lines: [] }, '2027-01-02')), ['name', 'next', 'lines'])
})

test('a store’s own fields: what is wrong with a value or a field, and what an order keeps', () => {
  const field = (id: string, changes: Partial<OwnField>): OwnField => ({ id, label: id, on: 'order', type: 'text', options: [], buyer: true, required: false, ...changes })
  const fields = [field('job', { required: true }), field('zone', { type: 'choice', options: ['North', 'South'] }), field('day', { type: 'date' }), field('bays', { type: 'number' })]
  assert.deepEqual(fieldProblems(fields, { zone: 'East', bays: 'four' }), { job: 'Fill this in.', zone: 'Choose one of the list.', bays: 'Enter a number.' })
  assert.deepEqual(keptValues(fields, { job: ' J-88 ', day: '2027-01-09' }), [{ label: 'job', value: 'J-88', buyer: true }, { label: 'day', value: 'Jan 9, 2027', buyer: true }])
  assert.deepEqual(ownFieldProblems(field('new', { label: 'JOB', type: 'choice', options: ['one'] }), fields), { label: 'There is a field with this name already.', options: 'Add two or more to choose from.' })
})

const northside = { id: 'co', name: 'Northside Tire & Brake', address: { city: 'Columbus' } } as Company
const dublin = { id: 'dub', parentId: 'co', name: 'Northside Dublin', address: { city: 'Dublin' } } as Company
const nina = { id: 'nina', name: 'Nina Kowalski', email: 'nina@example.com', companyId: 'co', company: northside } as TradeBuyer
const read = (body: string, email = 'nina@example.com') => readEmailedOrder({ id: 'm', from: { name: '', email }, at: '', subject: 'Order', body }, ROWS, [nina], [northside, dublin])
test('an emailed order: a tidy list, sentences, the PO number and the address', () => {
  const list = read('Hi, please send these to Dublin:\n10 x TQ-BRK-4471\n24 x TQ-FLT-2105\n6 DOT 4 brake fluid\nPO DUB-1052. Thanks')
  assert.deepEqual([list.company?.id, list.shipTo?.id, list.poNumber, list.lines.map(({ row, qty }) => [row?.sku, qty]), openQuestions(list)], ['dub', 'dub', 'DUB-1052', [['TQ-BRK-4471', 10], ['TQ-FLT-2105', 24], ['TQ-FLD-0412', 6]], 0])
  const told = read('Morning! We’re low on front ceramic pads for trucks, can you send 8 sets, plus a dozen 22 inch wipers and 4 AGM batteries. PO number is NTB-778.')
  assert.deepEqual([told.company?.id, told.poNumber, told.lines.map(({ row, qty }) => [row?.sku, qty])], ['co', 'NTB-778', [['TQ-BRK-4471', 8], ['TQ-WIP-7122', 12], ['TQ-BAT-4801', 4]]])
})
test('what an email leaves open stays a question: which rotor, and who it is from', () => {
  const order = read('Need 5 cabin filters and 2 truck rotors asap', 'someone@example.com')
  assert.equal(order.company, undefined)
  assert.deepEqual(order.lines.map(({ row, options }) => [row?.sku, options.map(({ variantTitle }) => variantTitle)]), [['TQ-FLT-3301', []], [undefined, ['Front', 'Rear']]])
  assert.equal(openQuestions(order), 2)
})
