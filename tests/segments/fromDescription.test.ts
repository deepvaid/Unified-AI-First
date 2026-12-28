import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readDescription } from '../../src/segments/fromDescription.ts'
import { AI_PROMPTS } from '../../src/segments/catalog.ts'
import { isCriterionComplete, standardFieldType, summarizeCriterion, type StoredRule } from '../../src/segments/model.ts'

const TODAY = new Date(2026, 11, 17)
const ruleFromDescription = (text: string, today: Date) => readDescription(text, today).rule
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
    ['everyone who spent over 2 grand', ['Lifetime Value · greater than $2,000']],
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

/** [description, the rule's lines, what it could not use] */
type Reading = [string, string[], string[]?]
const check = (readings: Reading[]) => {
  for (const [text, want, unused = []] of readings) {
    const read = readDescription(text, TODAY)
    assert.deepEqual(lines(read.rule) ?? [], want, text)
    assert.deepEqual(read.unused, unused, `${text}: not used`)
    for (const c of read.rule?.criteria ?? []) assert.ok(isCriterionComplete(c, standardFieldType(c.field)), `${text}: complete`)
  }
}

test('each condition keeps its own count, window and amount', () => {
  check([
    ['clicked at least 3 emails and placed at least 2 orders in the last 60 days', ['Clicked Emails · at least 3 times · in the past 60 days', 'Placed Orders · at least 2 times · in the past 60 days']],
    ['have not opened in 60 days but bought twice in the last year', ['Opened Emails · not at all · in the past 60 days', 'Placed Orders · equal to 2 times · in the past 365 days']],
    // "In a while" was dropped, and left everyone who never bought.
    ['customers who haven’t bought in a while', ['Placed Orders · at least once · at any time', 'Placed Orders · not at all · in the past 90 days']],
    ['folks who went quiet', ['Placed Orders · at least once · at any time', 'Placed Orders · not at all · in the past 90 days']],
    ['subscribers who have not opened an email for a long time', ['Opened Emails · not at all · in the past 90 days']],
    ['opened between 3 and 10 emails in the last 30 days', ['Opened Emails · between 3 and 10 times · in the past 30 days']],
    ['customers who purchased more than $200 in the last 90 days', ['Placed Orders · at least once · in the past 90 days · monetary value greater than $200']],
    ['customers who spent over $500 in the last 30 days', ['Placed Orders · at least once · in the past 30 days · monetary value greater than $500']],
    ['lifetime value between $100 and $500', ['Lifetime Value · at least $100', 'Lifetime Value · at most $500']],
    ['clicked an email before 1 November 2026', ['Clicked Emails · at least once · before 2026-11-01']],
    ['opened over 5 emails in the last 14 days and spent more than $1,000', ['Opened Emails · greater than 5 times · in the past 14 days', 'Lifetime Value · greater than $1,000']],
    ['clicked in the last 7 days, opened at least 4 emails in the last 30 days and ordered in the last 90 days', ['Clicked Emails · at least once · in the past 7 days', 'Opened Emails · at least 4 times · in the past 30 days', 'Placed Orders · at least once · in the past 90 days']],
    ['in the last 30 days opened 3 emails and clicked twice', ['Opened Emails · equal to 3 times · in the past 30 days', 'Clicked Emails · equal to 2 times · in the past 30 days']],
    ['bought in the last year but not in the last 90 days', ['Placed Orders · at least once · in the past 365 days', 'Placed Orders · not at all · in the past 90 days']],
    ['new subscribers who clicked in the last 7 days', ['created_at in the past 30 days', 'Clicked Emails · at least once · in the past 7 days']],
    ['signed up in the last 2 weeks', ['created_at in the past 14 days']],
  ])
})

test('a count or an amount the other way round', () => {
  check([
    ['spent less than $50', ['Lifetime Value · less than $50']],
    ['no more than 3 clicks in the last 30 days', ['Clicked Emails · at most 3 times · in the past 30 days']],
    ['have not bought more than 3 times in the last 60 days', ['Placed Orders · at most 3 times · in the past 60 days']],
    ['have not spent over $500', ['Lifetime Value · at most $500']],
    ['LTV >= $1.5k', ['Lifetime Value · at least $1,500']],
    ['bought 5 or more times', ['Placed Orders · at least 5 times · at any time']],
    ['opened 3-10 emails in the last 30 days', ['Opened Emails · between 3 and 10 times · in the past 30 days']],
    ['opened 3 to 10 emails', ['Opened Emails · between 3 and 10 times · at any time']],
    ['only bought once', ['Placed Orders · equal to 1 time · at any time']],
  ])
})

test('dates and "ago"', () => {
  check([
    ['bought between 1 October and 15 November 2026', ['Placed Orders · at least once · between 2026-10-01 and 2026-11-15']],
    ['opened an email since November 1, 2026', ['Opened Emails · at least once · after 2026-10-31']],
    ['last ordered more than 90 days ago', ['Placed Orders · at least once · more than 90 days ago'], ['last']],
    ['bought in November', ['Placed Orders · at least once · between 2026-11-01 and 2026-11-30']],
    ['bought after 31 February 2026', ['Placed Orders · at least once · at any time'], ['after 31 February 2026']],
    ['clicked in the next 30 days', ['Clicked Emails · at least once · at any time'], ['in the next 30 days']],
    ['bought between 30 and 60 days ago', ['Placed Orders · at least once · at any time'], ['between 30 and 60 days ago']],
  ])
})

test('words it cannot use are named, in the merchant’s own writing', () => {
  check([
    ['women who opened an email in the last 14 days', ['Opened Emails · at least once · in the past 14 days'], ['women']],
    ['bought running shoes in the last 30 days', ['Placed Orders · at least once · in the past 30 days'], ['running shoes']],
    ['subscribed to the VIP list and clicked in the last 7 days', ['Clicked Emails · at least once · in the past 7 days'], ['VIP list']],
    ['customers in California who spent over $500 in the last 30 days', ['Placed Orders · at least once · in the past 30 days · monetary value greater than $500'], ['California']],
    ['subscribed to the VIP list and bought running shoes', ['Placed Orders · at least once · at any time'], ['VIP list', 'running shoes']],
    ['customers in Texas or Florida who ordered', ['Placed Orders · at least once · at any time'], ['Texas', 'Florida']],
    ['clicked once a week', ['Clicked Emails · at least once · at any time'], ['a week']],
    ['have not visited the site but opened an email', ['Opened Emails · at least once · at any time'], ['not visited the site']],
    ['received a refund and opened an email in the last 30 days', ['Opened Emails · at least once · in the past 30 days'], ['received a refund']],
    ['didn’t open the last 5 emails', [], ["didn't open the last 5 emails"]],
    ['women over 25 who bought in the last 60 days', ['Placed Orders · at least once · in the past 60 days'], ['women over 25']],
    ['customers in Texas', [], ['Texas']],
    ['birthdays this month', [], ['birthdays this month']],
  ])
})

test('one rule joins its criteria one way: an "or" beside an "and" is named, not turned into either', () => {
  const read = readDescription('opened or clicked an email and bought in the last 30 days', TODAY)
  assert.equal(read.rule!.connector, 'AND')
  assert.deepEqual(lines(read.rule), ['Opened Emails · at least once · in the past 30 days', 'Placed Orders · at least once · in the past 30 days'])
  assert.deepEqual(read.unused, ['or clicked'])
  assert.equal(readDescription('have not opened, clicked or bought in 60 days', TODAY).rule!.criteria.every((c) => c.frequency === 'Nothing'), true)
  assert.equal(readDescription('bought 5 or more times', TODAY).rule!.connector, 'AND')
})

test('short names for a group of customers', () => {
  check([
    ['lapsed customers', ['Placed Orders · at least once · at any time', 'Placed Orders · not at all · in the past 90 days']],
    ['customers who have not bought in 45 days', ['Placed Orders · at least once · at any time', 'Placed Orders · not at all · in the past 45 days']],
    ['inactive subscribers', ['Opened Emails · not at all · in the past 120 days', 'Clicked Emails · not at all · in the past 120 days']],
    ['frequent buyers', ['Placed Orders · at least 2 times · at any time']],
    ['placed multiple orders', ['Placed Orders · at least 2 times · at any time']],
    ['people who recently signed up', ['created_at in the past 30 days']],
    ['my best customers', ['Lifetime Value · greater than $500']],
    ['VIP customers', ['RFM Group is Champions']],
    ['engaged subscribers', ['Engagement Level is Engaged']],
    ['subscribers engaged in the last 60 days', ['Opened Emails · at least once · in the past 60 days']],
    ['not from gmail.com', ['domain name does not equal “gmail.com”']],
  ])
})
