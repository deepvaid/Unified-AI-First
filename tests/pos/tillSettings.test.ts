import { test } from 'node:test'
import assert from 'node:assert/strict'
import { defaultRetailSettings, isRetailSettingsBook, isSurcharge, waysToPay } from '../../src/views/Retail/pos/tillSettings.ts'

test('the register offers the ways to pay that are on', () => {
  const s = defaultRetailSettings()
  assert.deepEqual(waysToPay(s, false), ['card', 'tap_to_pay', 'cash', 'gift_card', 'split'])
  s.payments.tapToPayEnabled = false
  s.till.tenders.gift_card = false
  assert.deepEqual(waysToPay(s, false), ['card', 'cash', 'split'])
  assert.deepEqual(waysToPay(s, true), ['card', 'cash', 'split'], 'cards are taken offline')
  s.payments.offlinePaymentsEnabled = false
  assert.deepEqual(waysToPay(s, true), ['cash', 'split'])
  s.till.tenders.cash = false
  assert.deepEqual(waysToPay(s, true), ['cash'], 'there is always a way to pay')
})

test('a surcharge is above 0 and at most 100', () => {
  assert.deepEqual([1.5, 100, 0, -1, 101, NaN].map(isSurcharge), [true, true, false, false, false, false])
})

test('kept settings are checked before they are used', () => {
  const good = { a: defaultRetailSettings() }
  assert.equal(isRetailSettingsBook(JSON.parse(JSON.stringify(good))), true)
  const broken = (change: (s: Record<string, any>) => void) => {
    const s = JSON.parse(JSON.stringify(good.a))
    change(s)
    return isRetailSettingsBook({ a: s })
  }
  assert.equal(broken((s) => { s.payments.surchargePct = '2' }), false)
  assert.equal(broken((s) => { s.payments.tipPresets = null }), false)
  assert.equal(broken((s) => { delete s.till.tenders.cash }), false)
  assert.equal(broken((s) => { s.receipts.defaultDelivery = 'fax' }), false)
  assert.equal(broken((s) => { s.registersOff = [1] }), false)
})
