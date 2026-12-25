import assert from 'node:assert/strict'
import test from 'node:test'
import { asksForToday, asksForTopSellers, onlyRepeats } from '../../src/davinci/shopQuestions.ts'

test('what needs doing today is one question, however it is put', () => {
  for (const text of ['What needs my attention today?', 'what needs my attention', 'What needs our attention right now?', 'Hey, what should I do today?', 'What should I focus on first today?', 'Does anything need my attention?', 'Is there anything that needs my attention today?', 'What’s on my plate today?']) assert.ok(asksForToday(text), text)
})

test('a question about something else keeps the advisor’s own card', () => {
  for (const text of ['What needs my attention in my last campaign?', 'What should I do about low stock?', 'What should I do to get more repeat customers?', 'Which journeys need my attention?', 'Did I get attention today?', 'What should I sell today?', '']) assert.ok(!asksForToday(text), text)
})

test('the best sellers of the last 30 days are asked for in these words', () => {
  for (const text of ['What are my top selling products?', 'top sellers', 'What are our best-selling products right now?', 'Which products sell best?', 'Show me my top products', 'What are my top 5 products?', 'Best sellers in the last 30 days', 'what is my best selling product', 'What sells the most?']) assert.ok(asksForTopSellers(text), text)
})

test('other dates, one channel or one kind of product are not what the card shows', () => {
  for (const text of ['What were my top selling products last week?', 'Top sellers in November', 'Best sellers on Amazon', 'What are my top selling helmets?', 'Why are my top sellers down?', 'Send a campaign about my top sellers', 'Which of those is my top seller?', 'Who are my top customers?']) assert.ok(!asksForTopSellers(text), text)
})

const REPLY = 'You have 168 orders awaiting fulfillment and 8 return requests that need your attention in Sales Orders. Additionally, 19 products are low on stock, with 321 SKUs affected across your inventory.'

test('a card that says the answer again is left out', () => {
  assert.ok(onlyRepeats(REPLY, { headline: 'Orders and Inventory', description: '168 orders await fulfillment and 19 products are low on stock.' }))
  assert.ok(onlyRepeats('Your last campaign had an open rate of 42%.', { headline: 'Open rate', description: 'Your last campaign had a 42% open rate.' }))
})

test('a number or a word of substance the answer does not have keeps it', () => {
  assert.ok(!onlyRepeats(REPLY, { headline: 'Orders first', description: '168 orders await fulfillment.' }), 'which one comes first')
  assert.ok(!onlyRepeats(REPLY, { headline: 'Orders', description: '170 orders await fulfillment.' }), 'another number')
  assert.ok(!onlyRepeats(REPLY, { headline: 'Low stock', description: 'Reorder the 19 products soon.' }), 'what to do')
  assert.ok(!onlyRepeats('Your sending domain is verified.', { headline: 'Sending domain', description: 'Your sending domain is not verified.' }), 'the opposite')
  assert.ok(!onlyRepeats(REPLY, { headline: '168', description: '' }), 'nothing to compare')
})
