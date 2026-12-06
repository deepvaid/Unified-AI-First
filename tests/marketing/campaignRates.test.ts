import { test } from 'node:test'
import assert from 'node:assert/strict'
import { averageRate, clickRate, clickToOpenRate, delivered, formatRate, openRate } from '../../src/marketing/campaignRates.ts'

// Black Friday 2025, Early Access VIP, as seeded: its report has always read 308 delivered, 93.2% open,
// 43.5% click and 46.7% CTOR. Every other page now reads the same.
const blackFriday = { sent: 312, opens: 287, clicks: 134 }

test('a campaign reads the same everywhere: 308 delivered, 93.2% open, 43.5% click, 46.7% click-to-open', () => {
  assert.equal(delivered(blackFriday.sent), 308)
  assert.equal(openRate(blackFriday), 93.2)
  assert.equal(clickRate(blackFriday), 43.5)
  assert.equal(clickToOpenRate(blackFriday), 46.7)
  assert.equal(formatRate(openRate(blackFriday)), '93.2%')
})

test('click rate is of the messages delivered, not of the opens', () => {
  const send = { sent: 1000, opens: 500, clicks: 100 }
  assert.equal(clickRate(send), 10.1)
  assert.equal(clickToOpenRate(send), 20)
})

test('a campaign that has not gone out has no rates, and nothing reads NaN', () => {
  const draft = { sent: 0, opens: 0, clicks: 0 }
  assert.equal(delivered(0), 0)
  assert.equal(openRate(draft), 0)
  assert.equal(clickRate(draft), 0)
  assert.equal(clickToOpenRate(draft), 0)
  assert.equal(formatRate(openRate(draft)), '0.0%')
})

test('an average is the plain average of the campaigns’ own rates, and 0 with no campaigns', () => {
  assert.equal(averageRate([{ sent: 1000, opens: 493, clicks: 0 }, { sent: 1000, opens: 247, clicks: 0 }], openRate), 37.6)
  assert.equal(averageRate([], openRate), 0)
})
