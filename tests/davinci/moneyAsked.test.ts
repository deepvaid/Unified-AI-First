import { test } from 'node:test'
import assert from 'node:assert/strict'
import { moneyAsked } from '../../src/davinci/moneyAsked.ts'
import { classifyIntent } from '../../src/davinci/promptRouting.ts'

test('a question about a cost, a refund or a net figure is about that figure', () => {
  for (const [text, figure] of [
    ['How much did we spend on ads this month?', 'marketing'], ["What's our ad spend this week?", 'marketing'], ['How much did we refund last month?', 'refunds'],
    ['How much did we pay in fees last month?', 'fees'], ['How much do we spend on shipping?', 'shipping'], ["What's my net revenue this week?", 'net'],
    ['How much did we spend on Facebook ads last month?', 'marketing'], ['What is profit this month?', 'profit'], ['refunds in October and November', 'refunds'],
    ["What's my profit this month?", 'profit'], ['How much profit did we make in November?', 'profit'], ['What was our cost of goods last month?', 'cogs'],
  ] as const) {
    assert.equal(moneyAsked(text), figure, text)
    assert.equal(classifyIntent(text), 'revenue', text)
  }
})

test('revenue questions stay revenue, and other questions with a money word go where they went', () => {
  for (const text of ['How much did we make this week?', 'How much have we sold today?', "How's revenue this week?", 'How much did my store take in yesterday?', 'How much are we making?']) {
    assert.equal(moneyAsked(text), null, text)
    assert.equal(classifyIntent(text), 'revenue', text)
  }
  for (const text of ['How much should I spend on ads?', 'Refund order 1042', "What's my refund policy?", 'How can I increase profit?', 'How much stock do we have?', 'How much did we ship?', 'Why did profit drop?',
    'How much did we refund Olivia Murphy?', 'How much was the last refund?', 'How many refunds are waiting for approval?', 'What is the profit on helmets?', 'How much did Sarah pay for shipping?',
    'What is the refund ticket about, and is the money back?', 'What is contribution profit?', "What's a good ad spend for a store like mine?"]) {
    assert.notEqual(classifyIntent(text), 'revenue', text)
  }
})

test('what a store or a channel sold is a revenue question too', () => {
  for (const text of ['How much did the online store sell this week, without Amazon?', 'How much did Amazon bring in last month?', 'How much is our shop making?']) assert.equal(classifyIntent(text), 'revenue', text)
})
