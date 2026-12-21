import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ruleFromDescription } from '../../src/segments/fromDescription.ts'
import { AI_PROMPTS } from '../../src/segments/catalog.ts'
import { isCriterionComplete, standardFieldType, summarizeCriterion, type StoredRule } from '../../src/segments/model.ts'

const TODAY = new Date(2026, 11, 17)
const lines = (rule: StoredRule | null) => rule?.criteria.map((c) => summarizeCriterion(c, standardFieldType(c.field)))

test('the description in the recording: over 10 clicks in 30 days', () => {
  const rule = ruleFromDescription('Over 10 clicks in 30 days', TODAY)
  assert.deepEqual(lines(rule), ['Clicked Emails · greater than 10 times · in the past 30 days'])
  const [c] = rule!.criteria
  assert.equal(c!.category, 'Campaign Activity')
  assert.equal(c!.frequency, 'Greater Than')
  assert.equal(c!.frequencyValue, '10')
  assert.equal(c!.recency, 'In The Past')
  assert.equal(c!.recencyValue, '30')
})

test('each example prompt becomes its own rule', () => {
  const expected: string[][] = [
    ['created_at in the past 30 days'],
    ['Clicked Emails · not at all · in the past 30 days', 'Opened Emails · not at all · in the past 30 days'],
    ['Placed Orders · not at all · in the past 30 days'],
    ['domain name equals “gmail.com”'],
    ['Placed Orders · at least 3 times · in the past 90 days'],
    ['Received Emails · at least 5 times · between 2026-05-01 and 2026-05-31'],
    ['Placed Orders · at least once · in the past 120 days · monetary value greater than $1,000'],
    ['Lifetime Value · greater than $1,000'],
    ['Clicked Emails · greater than 1 time · in the past 30 days'],
  ]
  assert.equal(AI_PROMPTS.length, expected.length)
  AI_PROMPTS.forEach((prompt, i) => assert.deepEqual(lines(ruleFromDescription(prompt, TODAY)), expected[i], prompt))
})

test('other ways of asking', () => {
  const cases: [string, string[]][] = [
    ['opened at least 3 emails in the last 14 days', ['Opened Emails · at least 3 times · in the past 14 days']],
    ['have not purchased in 60 days', ['Placed Orders · not at all · in the past 60 days']],
    ['repeat buyers', ['Placed Orders · at least 2 times · at any time']],
    ['customers with 2+ orders', ['Placed Orders · at least 2 times · at any time']],
    ['lifetime value over $500', ['Lifetime Value · greater than $500']],
    ['big spenders who spent more than 1,000 dollars', ['Lifetime Value · greater than $1,000']],
    ['contacts with a yahoo address', ['domain name equals “yahoo.com”']],
    ['new subscribers this month', ['created_at in the past 30 days']],
    ['abandoned cart in the last 3 days', ['Entered Funnel', 'Placed Orders · not at all · in the past 3 days']],
    ['opened but not clicked in the past 2 weeks', ['Opened Emails · at least once · in the past 14 days', 'Clicked Emails · not at all · in the past 14 days']],
    ['clicked an sms in the last 7 days', ['Clicked SMS · at least once · in the past 7 days']],
    ['most engaged contacts', ['Engagement Level is Most Engaged']],
    ['customers at risk', ['RFM Group is At Risk']],
  ]
  for (const [prompt, want] of cases) assert.deepEqual(lines(ruleFromDescription(prompt, TODAY)), want, prompt)
})

test('several positive activities joined by "or" match any of them', () => {
  assert.equal(ruleFromDescription('opened or clicked in the last 30 days', TODAY)!.connector, 'OR')
  assert.equal(ruleFromDescription('have not clicked or opened in the last 30 days', TODAY)!.connector, 'AND')
})

test('a month that has not come yet this year is last year’s', () => {
  const rule = ruleFromDescription('received 2 emails in March', new Date(2026, 1, 10))
  assert.equal(rule!.criteria[0]!.recencyValue, '2025-03-01')
  assert.equal(rule!.criteria[0]!.recencyValueTo, '2025-03-31')
})

test('every criterion it writes is complete, so Add as rule never blocks Save', () => {
  for (const prompt of [...AI_PROMPTS, 'Over 10 clicks in 30 days', 'repeat buyers', 'lifetime value over $500']) {
    for (const c of ruleFromDescription(prompt, TODAY)!.criteria) assert.ok(isCriterionComplete(c, standardFieldType(c.field)), prompt)
  }
})

test('nothing a segment can test gives null', () => {
  for (const prompt of ['', '   ', 'asdf qwer', 'hello there', 'make it pop']) assert.equal(ruleFromDescription(prompt, TODAY), null, prompt)
})
