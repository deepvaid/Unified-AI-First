import { test } from 'node:test'
import assert from 'node:assert/strict'
import { beyondTotal } from '../../src/davinci/figureScope.ts'
import { revenueSource } from '../../src/davinci/revenueSource.ts'
import { PROMPTS } from './promptSet.ts'

const NOW = new Date(2026, 11, 25, 11)

test('one part of the business is named, and never answered with the whole of it', () => {
  for (const [text, what] of [
    ['revenue from helmets last month', 'helmets'], ['sales of the Boltline Glide last month', 'boltline glide'], ['how much did we make from e-bikes last month', 'e-bikes'], ['sales in Canada last month', 'canada'],
    ['how much did we sell in the US this year', 'the US'], ['revenue from new customers this month', 'new customers'], ['how much did we make from subscriptions this month', 'subscriptions'], ['b2b sales last month', 'b2b'],
    ['discounted sales last month', 'discounted'], ['sales at the toronto store last week', 'toronto store'], ['helmet sales last month', 'helmet'],
  ]) assert.deepEqual(beyondTotal(text!, NOW), { kind: 'part', what }, text)
})

test('an average, a best day, a goal and a tax are other figures than a total', () => {
  for (const [text, kind] of [
    ['how much do we make a month', 'average'], ['how much do we make on average per day', 'average'], ['revenue per customer last month', 'average'], ['what was our best sales day this month', 'best'],
    ["what's my revenue goal this month", 'goal'], ['sales tax this month', 'tax'],
  ]) assert.equal(beyondTotal(text!, NOW)?.kind, kind, text)
})

test('a plain question is one, however it is put', () => {
  const asked = PROMPTS.filter(({ expect }) => [expect.lane].flat().includes('revenue') && expect.days).map(({ say }) => say)
  for (const text of [
    ...asked, "how's revenue looking so far today", 'what did we sell last month', 'how much money did we bring in last week', 'can you give me an update on sales this month', 'how much did my store make yesterday',
    'Give me the total revenue for october', 'sales from Amazon last month', 'compare amazon and ebay sales last month', 'online sales vs in-store sales last week', 'What was my average order value last month?', 'sales in person this week',
    'how much did the stores make yesterday', 'is revenue up compared to last month', 'revenue in dollars last month', 'did we sell more this week than last week', 'what were our takings on saturday',
  ]) assert.equal(beyondTotal(text, NOW), null, text)
})

test('the stores are the register, the marketplaces are Amazon and eBay, and two channels compared are told apart', () => {
  for (const text of ['how much did the stores make yesterday', 'store sales yesterday', 'revenue in our stores yesterday', 'sales in person this week']) assert.equal(revenueSource(text).phrase, 'in store', text)
  for (const text of ['how much did my store make yesterday', 'revenue for the shop']) assert.equal(revenueSource(text).counts, null, text)
  assert.equal(revenueSource('online store sales last week').phrase, 'from the online store')
  assert.equal(revenueSource('marketplace sales last month').phrase, 'from Amazon and from eBay')
  assert.deepEqual(revenueSource('compare amazon and ebay sales last month').each?.map(({ phrase }) => phrase), ['from Amazon', 'from eBay'])
  assert.equal(revenueSource('amazon and ebay sales last month').each, undefined)
})
