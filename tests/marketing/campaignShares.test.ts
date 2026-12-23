import { test } from 'node:test'
import assert from 'node:assert/strict'
import { delivered } from '../../src/marketing/campaignRates.ts'
import { providerRows, shareOut } from '../../src/marketing/campaignShares.ts'

const sum = (list: number[]) => list.reduce((total, n) => total + n, 0)

test('shares are whole numbers that add up to the total, and none passes its limit', () => {
  assert.deepEqual(shareOut(10, [1, 1, 1]), [4, 3, 3])
  assert.deepEqual(shareOut(0, [1, 2]), [0, 0])
  assert.deepEqual(shareOut(10, [9, 1], [4, 20]), [4, 6])
  assert.deepEqual(shareOut(10, [1, 1], [2, 3]), [2, 3])
  assert.deepEqual(shareOut(5, [0, 0]), [0, 0])
})

test('the providers of a report add up to its headline, however high its open rate', () => {
  for (const metrics of [
    { sent: 45_231, opens: 21_432, clicks: 8_912 },
    { sent: 312, opens: 287, clicks: 134 },
    { sent: 312, opens: 308, clicks: 134 },
    { sent: 44_891, opens: 31_234, clicks: 12_891 },
    { sent: 1, opens: 1, clicks: 0 },
    { sent: 0, opens: 0, clicks: 0 },
  ]) {
    const rows = providerRows(metrics)
    assert.equal(sum(rows.map((r) => r.delivered)), delivered(metrics.sent))
    assert.equal(sum(rows.map((r) => r.opened)), metrics.opens)
    assert.ok(rows.every((r) => r.opened >= 0 && r.opened <= r.delivered && r.openRate <= 100))
  }
  assert.ok(providerRows({ sent: 312, opens: 287, clicks: 134 }).every((r) => r.openRate > 85 && r.openRate < 100))
})
