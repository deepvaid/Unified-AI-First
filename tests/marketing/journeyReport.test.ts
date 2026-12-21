import { test } from 'node:test'
import assert from 'node:assert/strict'
import { journeySends, journeyTotals, type ReportStep } from '../../src/marketing/journeyReport.ts'

const welcome: ReportStep[] = [
  { id: 'w1', kind: 'added-to-list', title: 'Added to List', contacts: 18432 },
  { id: 'w2', kind: 'send-email', title: 'Send: Welcome Email', contacts: 18400 },
  { id: 'w3', kind: 'delay', title: 'Wait 2 Days', contacts: 17960 },
  { id: 'w5', kind: 'send-email', title: 'Send: Our Brand Story', contacts: 9840 },
  { id: 'w6', kind: 'send-email', title: 'Resend: New Subject', contacts: 7060 },
]

test('a journey has one row for each email it sends, in the flow’s order', () => {
  const rows = journeySends(welcome, 89_432.5)
  assert.deepEqual(rows.map((row) => row.name), ['Welcome Email', 'Our Brand Story', 'Resend: New Subject'])
  assert.deepEqual(rows.map((row) => row.sent), [18400, 9840, 7060])
})

test('each row narrows: sent, delivered, opened, clicked, and bounces are what did not arrive', () => {
  for (const row of journeySends(welcome, 89_432.5)) {
    assert.ok(row.sent > row.delivered && row.delivered > row.opens && row.opens > row.clicks && row.clicks > 0, row.name)
    assert.equal(row.bounces, row.sent - row.delivered)
  }
})

test('the journey’s revenue is shared out among its emails to the cent', () => {
  const rows = journeySends(welcome, 89_432.5)
  assert.equal(journeyTotals(rows).revenue, 89_432.5)
  assert.ok(rows.every((row) => row.revenue > 0))
})

test('the journey’s row is the sum of its sends', () => {
  const rows = journeySends(welcome, 1000)
  const totals = journeyTotals(rows)
  assert.equal(totals.sent, 18400 + 9840 + 7060)
  assert.equal(totals.opens, rows[0]!.opens + rows[1]!.opens + rows[2]!.opens)
})

test('the same journey reads the same on every load', () => {
  assert.deepEqual(journeySends(welcome, 500), journeySends(welcome, 500))
})

test('a journey nobody has entered, or with no email, reports nothing sent', () => {
  const draft = journeySends([{ id: 's1', kind: 'send-email', title: 'Send: Hello' }], 0)
  assert.deepEqual(draft.map((row) => [row.sent, row.opens, row.revenue]), [[0, 0, 0]])
  assert.deepEqual(journeySends([{ id: 'd1', kind: 'delay', title: 'Wait', contacts: 10 }], 50), [])
  assert.deepEqual(journeyTotals([]), { sent: 0, delivered: 0, opens: 0, clicks: 0, bounces: 0, revenue: 0 })
})
