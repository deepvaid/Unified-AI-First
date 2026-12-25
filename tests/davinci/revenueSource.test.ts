import assert from 'node:assert/strict'
import { test } from 'node:test'
import { revenueSource } from '../../src/davinci/revenueSource.ts'

const ALL = ['Online Store', 'POS', 'Amazon', 'eBay', 'Instagram Shop']
const counted = (text: string) => { const { counts } = revenueSource(text); return counts ? ALL.filter(counts) : 'all' }

test('a question that names a channel is about that channel', () => {
  const table: [string, string[] | 'all', string][] = [
    ["How's revenue this week?", 'all', ''],
    ['How are my Amazon sales?', ['Amazon'], 'from Amazon'],
    ['revenue from ebay last month', ['eBay'], 'from eBay'],
    ['How much did we sell in store yesterday?', ['POS'], 'in store'],
    ['online store sales this month', ['Online Store'], 'from the online store'],
    ['sales from Amazon and eBay', ['Amazon', 'eBay'], 'from Amazon and from eBay'],
    ['revenue this week without Amazon', ['Online Store', 'POS', 'eBay', 'Instagram Shop'], 'without Amazon'],
    ['How much did the online store sell this week, without Amazon?', ['Online Store'], 'from the online store, without Amazon'],
    ['How are my TikTok Shop sales?', [], 'from TikTok Shop'],
  ]
  for (const [text, channels, phrase] of table) {
    assert.deepEqual(counted(text), channels, text)
    assert.equal(revenueSource(text).phrase, phrase, text)
  }
})

test('what brought the shopper is another measure, and is said to be', () => {
  assert.equal(revenueSource('How much revenue came from email?').elsewhere, 'email')
  assert.equal(revenueSource('sales through paid search last month').elsewhere, 'paid search')
  assert.equal(revenueSource('How are my Amazon sales?').elsewhere, undefined)
})
