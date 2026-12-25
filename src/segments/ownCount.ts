// How many of an account's own contacts a segment holds, counted one by one. The builder's estimate
// (countForModel in model.ts) is made for the demo company's 54,000 contacts and never says fewer than 25; an
// account someone has just signed up for has a handful, and what each has done is on record. Pure, unit-tested
// under `node --test` (tests/segments/ownCount.test.ts).

import { usesAmount, usesFrequency, type SegmentBuilderModel, type StoredCriterion } from './model.ts'

export interface OwnContact {
  email: string
  /** The day it joined, yyyy-mm-dd. */
  createdAt: string
  /** Its orders: the day of each, and what it came to. */
  orders: { date: string; total: number }[]
}

const DAY = 86_400_000
const numberIn = (text: string) => Number(text.replace(/,/g, ''))
const daysAgo = (day: string, today: string) => Math.round((Date.parse(day) - Date.parse(today)) / -DAY)

function amountFits(operator: string, amount: number, against: number): boolean {
  switch (operator) {
    case 'Less Than': return amount < against
    case 'At Most': return amount <= against
    case 'Equal To': return amount === against
    case 'Not Equal To': return amount !== against
    case 'At Least': return amount >= against
    default: return amount > against
  }
}

/** Whether a day is in the window a rule names: "In The Past" 60, "Before" 2026-12-01. */
function dayFits(window: string, day: string, value: string, valueTo: string, today: string): boolean {
  const ago = daysAgo(day, today)
  switch (window) {
    case 'At Anytime': return true
    case 'Today': return ago === 0
    case 'In The Past': return ago >= 0 && ago <= numberIn(value)
    case 'More Than': return ago > numberIn(value)
    case 'Less Than': return ago >= 0 && ago < numberIn(value)
    case 'Before': return day < value
    case 'After': return day > value
    case 'On':
    case 'Is': return day === value
    case 'Between': return day >= value && day <= valueTo
    default: return false
  }
}

function timesFit(c: StoredCriterion, times: number): boolean {
  const n = numberIn(c.frequencyValue)
  switch (c.frequency) {
    case 'Nothing': return times === 0
    case 'At Least Once': return times > 0
    case 'Between': return times >= n && times <= numberIn(c.frequencyValueTo)
    default: return amountFits(c.frequency, times, n)
  }
}

function fits(c: StoredCriterion, contact: OwnContact, today: string): boolean {
  if (c.field === 'Lifetime Value') return amountFits(c.monetaryOperator, contact.orders.reduce((sum, order) => sum + order.total, 0), numberIn(c.monetaryValue))
  if (usesFrequency(c)) {
    // Orders are what such an account has on record. It has sent nothing, so no email or text was opened or clicked.
    const orders = c.field !== 'Placed Orders' ? [] : contact.orders.filter((order) =>
      dayFits(c.recency, order.date, c.recencyValue, c.recencyValueTo, today)
      && (!usesAmount(c) || amountFits(c.monetaryOperator, order.total, numberIn(c.monetaryValue))))
    return timesFit(c, orders.length)
  }
  if (c.field === 'created_at') return dayFits(c.operator, contact.createdAt, c.value, c.valueTo, today)
  if (c.field === 'domain name') return contact.email.toLowerCase().endsWith(`@${c.value.toLowerCase()}`) === (c.operator === 'Equals')
  // Nobody has opened anything yet. RFM groups and site visits are not on record either.
  return c.field === 'Engagement Level' && c.operator === 'Not Engaged'
}

/** The contacts every rule of the segment keeps. `today` is yyyy-mm-dd. */
export function countOwnContacts(model: SegmentBuilderModel, contacts: OwnContact[], today: string): number {
  return contacts.filter((contact) => model.rules.every(({ connector, criteria }) =>
    connector === 'OR' ? criteria.some((c) => fits(c, contact, today)) : criteria.every((c) => fits(c, contact, today)))).length
}
