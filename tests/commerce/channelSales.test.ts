import assert from 'node:assert/strict'
import test from 'node:test'
import { salesAtLocations, salesByChannel } from '../../src/commerce/channelSales.ts'

test('each channel gets its own sales from the day asked for, and an order with no channel is left out', () => {
  const sold = salesByChannel([
    { channelId: 'web', date: '2026-12-02', total: '10.50' },
    { channelId: 'web', date: '2026-12-01', total: '20.00' },
    { channelId: 'web', date: '2026-11-30', total: '99.00' },
    { channelId: 'pos', date: '2026-12-02', total: '5.00' },
    { channelId: null, date: '2026-12-02', total: '7.00' },
  ], '2026-12-01')
  assert.deepEqual([...sold], [['web', 30.5], ['pos', 5]])
})

test('two offline channels each get what their own stores sold, whatever channel the sale is filed under', () => {
  const sale = (locationId: string, total: string, date = '2026-12-02') => ({ channelId: 'pos-store', date, total, pos: { locationId } }) as never
  const orders = [sale('bondi', '10.00'), sale('soho', '30.00'), sale('soho', '5.00'), sale('soho', '99.00', '2026-11-01')]
  assert.equal(salesAtLocations(orders, '2026-12-01', ['bondi']), 10)
  assert.equal(salesAtLocations(orders, '2026-12-01', ['soho']), 35)
  assert.equal(salesAtLocations(orders, '2026-12-01', []), 0)
})
