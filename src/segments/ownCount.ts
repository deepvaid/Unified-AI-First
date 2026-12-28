// How many of an account's own contacts a segment holds, counted one by one. The builder's estimate
// (countForModel in model.ts) is made for the demo company's 54,000 contacts and never says fewer than 25; an
// account someone has just signed up for has a handful, and what each has done is on record. Pure, unit-tested
// under `node --test` (tests/segments/ownCount.test.ts).

import { usesAmount, usesFrequency, type Segment, type SegmentBuilderModel, type SegmentCriterion, type SegmentMatchLogic, type StoredCriterion } from './model.ts'

export interface OwnContact {
  email: string
  /** The day it joined, yyyy-mm-dd. */
  createdAt: string
  /** Its orders: the day of each, and what it came to. */
  orders: { date: string; total: number }[]
  /** What else is on record, where it is: the rules that ask for it find nobody without it. */
  firstName?: string
  lastName?: string
  phone?: string
  company?: string
  location?: string
  lastActive?: string
  subscribed?: boolean
  doNotEmail?: boolean
  doNotSms?: boolean
  tags?: string[]
  /** The list it is on, and what it opted in to there. */
  list?: { name: string; email: boolean; sms: boolean }
  customFields?: Record<string, string | boolean>
}

const DAY = 86_400_000
export const numberIn = (text: string) => Number(text.replace(/,/g, ''))
const daysAgo = (day: string, today: string) => Math.round((Date.parse(day) - Date.parse(today)) / -DAY)

export function amountFits(operator: string, amount: number, against: number): boolean {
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
export function dayFits(window: string, day: string, value: string, valueTo: string, today: string): boolean {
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

/** Whether a field's own value fits: "Contains", "Is At Least", "Before", "YES (True)". */
function attributeFits(c: StoredCriterion, held: string | boolean | undefined, today: string): boolean {
  if (c.operator === 'YES (True)' || c.operator === 'NO (False)') return (held === true || held === 'True') === (c.operator === 'YES (True)')
  const has = String(held ?? '').trim().toLowerCase()
  const asked = c.value.trim().toLowerCase()
  const oneOf = asked.split(',').map((part) => part.trim()).includes(has)
  const same = has === asked || (!!has && !!asked && numberIn(has) === numberIn(asked))
  switch (c.operator) {
    case 'Is Null': return !has
    case 'Is Not Null': return !!has
    case 'Contains': return !!has && has.includes(asked)
    case 'Does Not Contain': return !has.includes(asked)
    case 'Equals': return same
    case 'Is Not':
    case 'Does Not Equal': return !same
    case 'Begins With': return !!has && has.startsWith(asked)
    case 'Does Not Begin With': return !has.startsWith(asked)
    case 'Ends With': return !!has && has.endsWith(asked)
    case 'Does Not End With': return !has.endsWith(asked)
    case 'Is In': return !!has && oneOf
    case 'Is Not In': return !oneOf
  }
  if (!has) return false
  switch (c.operator) {
    case 'Is Less Than': return numberIn(has) < numberIn(asked)
    case 'Is At Most': return numberIn(has) <= numberIn(asked)
    case 'Is Greater Than': return numberIn(has) > numberIn(asked)
    case 'Is At Least': return numberIn(has) >= numberIn(asked)
    case 'Is Between': return numberIn(has) >= numberIn(asked) && numberIn(has) <= numberIn(c.valueTo)
    case 'Anniversary Of': return has.slice(5) === asked.slice(5)
    case 'In The Next': return daysAgo(has, today) <= 0 && -daysAgo(has, today) <= numberIn(asked)
    default: return dayFits(c.operator, has, c.value, c.valueTo, today)
  }
}

/** The Lists rule: on the list it names (or any), and opted in to what it asks for. */
function listFits(c: StoredCriterion, { list, subscribed }: OwnContact): boolean {
  const on = !!list && (c.listName === 'Any List' || c.listName === list.name)
  if (c.subscriptionStatus === 'Never Subscribed To') return !on
  const optedIn = on && subscribed !== false && (c.subscriptionType === 'Email' ? list.email : c.subscriptionType === 'SMS' ? list.sms : list.email || list.sms)
  return c.subscriptionStatus === 'Unsubscribed From' ? on && !optedIn : optedIn
}

function attributeOf(field: string, contact: OwnContact): string | boolean | undefined {
  switch (field) {
    case 'created_at': return contact.createdAt
    case 'domain name': return contact.email.split('@')[1]
    case 'email': return contact.email
    case 'first_name': return contact.firstName
    case 'last_name': return contact.lastName
    case 'Phone Number': return contact.phone
    default: return contact.customFields?.[field]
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

/** Whether a contact meets a condition. */
export type Meets = (c: StoredCriterion, contact: OwnContact, today: string) => boolean
export const fits: Meets = (c, contact, today) => {
  if (c.field === 'Lifetime Value') return amountFits(c.monetaryOperator, contact.orders.reduce((sum, order) => sum + order.total, 0), numberIn(c.monetaryValue))
  if (usesFrequency(c)) {
    // Orders are what such an account has on record. It has sent nothing, so no email or text was opened or clicked.
    const orders = c.field !== 'Placed Orders' && c.field !== 'Purchased Product' ? [] : contact.orders.filter((order) =>
      dayFits(c.recency, order.date, c.recencyValue, c.recencyValueTo, today)
      && (!usesAmount(c) || amountFits(c.monetaryOperator, order.total, numberIn(c.monetaryValue))))
    return timesFit(c, orders.length)
  }
  if (c.category === 'Membership') return c.field === 'Lists' ? listFits(c, contact) : c.field === 'Contact tags' && !!contact.tags?.length
  // Nobody has opened anything yet. RFM groups and site visits are not on record either.
  if (c.field === 'Engagement Level') return c.operator === 'Not Engaged'
  if (c.category !== 'Contact Attributes' || c.field === 'RFM Group') return false
  return attributeFits(c, attributeOf(c.field, contact), today)
}

const together = (all: boolean, checks: boolean[]) => (all ? checks.every(Boolean) : checks.some(Boolean))

/** The contacts the segment's rules keep: every rule, or with `any` one of them. `today` is yyyy-mm-dd. */
function matching(model: SegmentBuilderModel, contacts: OwnContact[], today: string, logic: SegmentMatchLogic, isMet: Meets): OwnContact[] {
  return contacts.filter((contact) => together(logic !== 'any', model.rules.map(({ connector, criteria }) =>
    together(connector !== 'OR', criteria.map((c) => isMet(c, contact, today))))))
}

/** Everyone who fits the rules, whatever they agreed to get: for a tag or a file, and never for a send. */
export const whoFits = (model: SegmentBuilderModel, contacts: OwnContact[], today: string, isMet: Meets = fits): OwnContact[] => matching(model, contacts, today, 'all', isMet)

/** A field of the drawer on the Segments page, as text. */
function drawerField(field: string, contact: OwnContact): string {
  const spent = contact.orders.reduce((sum, order) => sum + order.total, 0)
  const text: Record<string, string | undefined> = {
    'Email': contact.email, 'First Name': contact.firstName, 'Last Name': contact.lastName, 'Phone': contact.phone, 'Company': contact.company,
    'City': contact.location?.split(',')[0], 'Country': contact.location, 'Total Orders': String(contact.orders.length), 'Total Revenue': String(spent), 'Last Activity': contact.lastActive,
  }
  return (text[field] ?? '').toLowerCase()
}

function drawerFits({ field, operator, value }: SegmentCriterion, contact: OwnContact): boolean {
  const has = drawerField(field, contact)
  const asked = value.trim().toLowerCase()
  const found = operator.endsWith('equal') ? has === asked : has.includes(asked)
  return operator === 'does not contain' || operator === 'is not equal' ? !found : found
}

/** Which of an account's contacts a segment holds, whichever builder it was made in. `isMet`: how a condition is looked up. */
export function contactsInOwnSegment(segment: Pick<Segment, 'matchLogic' | 'rules' | 'nextGen'>, contacts: OwnContact[], today: string, isMet: Meets = fits): OwnContact[] {
  const { matchLogic = 'all', rules = [], nextGen } = segment
  // Only subscribed contacts, unless the segment asks for everyone. Never one on the Do Not Email list.
  const audience = contacts.filter((contact) => !contact.doNotEmail && (nextGen?.includeAllActive || contact.subscribed))
  if (nextGen) return matching(nextGen, audience, today, matchLogic, isMet)
  if (matchLogic === 'active') return audience
  return audience.filter((contact) => together(matchLogic !== 'any', rules.map(({ matchAll, criteria }) =>
    together(matchAll, criteria.map((c) => drawerFits(c, contact))))))
}

/** Whether a text can be sent to the contact. */
export const canGetText = (contact: OwnContact): boolean => !!contact.phone?.trim() && !!contact.subscribed && !contact.doNotSms
