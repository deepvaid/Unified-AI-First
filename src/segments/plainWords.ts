// Who is in a segment, as a person would say it, read from its Next-Gen rules: "Placed no
// order, opened no email and clicked no email in the past 90 days". The Segments list says it under
// each name. The builder's own line per criterion is summarizeCriterion (model.ts), which keeps the
// rule's names. Pure: tests/segments/.

import {
  recencyKind, standardFieldType, summarizeCriterion, usesAmount, usesFrequency, valueKind,
  type SegmentBuilderModel, type SegmentMatchLogic, type StoredCriterion, type StoredRule,
} from './model.ts'
import type { SegmentFieldType } from './catalog.ts'
import { calendarDay } from '../utils/displayDate.ts'

/** What a caller knows about the account's own fields. The standard ones need nothing. */
export interface FieldNames {
  typeOf?: (field: string) => SegmentFieldType
  /** A custom field's display name. */
  labelOf?: (field: string) => string | undefined
}

/** The standard field names that are not words. */
const FIELD_WORDS: Record<string, string> = {
  created_at: 'Date joined',
  'domain name': 'Email domain',
  email: 'Email',
  'Engagement Level': 'Engagement level',
  first_name: 'First name',
  last_name: 'Last name',
  'Phone Number': 'Phone number',
  'RFM Group': 'RFM group',
}

/** An activity as something a contact did, and did not do. */
const ACTIVITY_WORDS: Record<string, readonly [did: string, didNot: string]> = {
  'Purchased Product': ['Bought a product', 'Bought no product'],
  'Converted Campaigns': ['Bought from a campaign', 'Bought nothing from a campaign'],
  'Placed Orders': ['Ordered', 'Placed no order'],
  'Received Coupon': ['Received a coupon', 'Received no coupon'],
  'Was Sent Emails': ['Was sent an email', 'Was sent no email'],
  'Received Emails': ['Received an email', 'Received no email'],
  'Opened Emails': ['Opened an email', 'Opened no email'],
  'Clicked Emails': ['Clicked an email', 'Clicked no email'],
  'Was Sent SMS': ['Was sent an SMS', 'Was sent no SMS'],
  'Delivered SMS': ['Received an SMS', 'Received no SMS'],
  'Clicked SMS': ['Clicked an SMS', 'Clicked no SMS'],
  'Replied SMS': ['Replied to an SMS', 'Replied to no SMS'],
}

/** The rules that name no list, journey or table of their own. */
const RULE_WORDS: Record<string, string> = {
  Journeys: 'In a journey',
  Segments: 'In another segment',
  'Contact tags': 'Has a contact tag',
  'Opted-in from forms': 'Signed up through a form',
  'Relational Tables': 'In a relational table',
  'SQL Queries': 'In an SQL query',
  'Visited Site': 'Visited the site',
  'Entered Funnel': 'Entered a funnel',
}

const plural = (n: string, one: string) => (n === '1' ? `1 ${one}` : `${n} ${one}s`)
const times = (n: string) => (n === '1' ? 'once' : n === '2' ? 'twice' : `${n} times`)

/** "Jan 1, 2026". A field whose type was changed can hold text that is no date: that is shown as written. */
const day = (value: string) => (Number.isNaN(Date.parse(value)) ? value : calendarDay(value))

function dateText(operator: string, value: string, valueTo: string): string {
  switch (operator) {
    case 'Is': return `on ${day(value)}`
    case 'Is Not': return `on any day except ${day(value)}`
    case 'Between': return `between ${day(value)} and ${day(valueTo)}`
    case 'More Than': return `more than ${plural(value, 'day')} ago`
    case 'Less Than': return `less than ${plural(value, 'day')} ago`
    case 'In The Past':
    case 'Day Is In The Past': return `in the past ${plural(value, 'day')}`
    case 'In The Next':
    case 'Day Is In The Next': return `in the next ${plural(value, 'day')}`
    case 'Anniversary Of': return `on the anniversary of ${day(value)}`
    // Before, After, On.
    default: return `${operator.toLowerCase()} ${day(value)}`
  }
}

function attributeWords(c: StoredCriterion, type: SegmentFieldType, label: string | undefined): string {
  const field = FIELD_WORDS[c.field] ?? label ?? c.field
  if (c.operator === 'Is Null') return `${field} is empty`
  if (c.operator === 'Is Not Null') return `${field} is filled in`
  if (type === 'enum') return `${field} is ${c.operator}`
  if (type === 'boolean') return `${field} is ${c.operator.startsWith('YES') ? 'yes' : 'no'}`
  const kind = valueKind(type, c.operator)
  if (type === 'datetime') return `${c.field === 'created_at' ? 'Joined' : `${field} is`} ${dateText(c.operator, c.value, c.valueTo)}`
  if (kind === 'numberRange') return `${field} is between ${c.value} and ${c.valueTo}`
  const operator = c.operator === 'Equals' ? 'is' : c.operator === 'Does Not Equal' ? 'is not' : c.operator.toLowerCase()
  return `${field} ${operator} ${kind === 'text' ? `“${c.value}”` : c.value}`
}

function countWords(c: StoredCriterion): string {
  const n = c.frequencyValue
  switch (c.frequency) {
    case 'At Least Once':
    case 'Nothing': return ''
    case 'Equal To': return `exactly ${times(n)}`
    case 'Not Equal To': return `any number of times except ${n}`
    case 'Less Than': return `fewer than ${plural(n, 'time')}`
    case 'Greater Than': return `more than ${times(n)}`
    case 'Between': return `${n} to ${c.frequencyValueTo} times`
    default: return `${c.frequency.toLowerCase()} ${times(n)}`
  }
}

function whenWords(c: StoredCriterion): string {
  if (!usesFrequency(c)) return ''
  if (recencyKind(c.recency) !== 'none') return dateText(c.recency, c.recencyValue, c.recencyValueTo)
  return c.recency === 'Today' ? 'today' : ''
}

const AMOUNT_WORDS: Record<string, string> = {
  'Equal To': 'exactly', 'Not Equal To': 'other than', 'Less Than': 'under', 'At Most': 'up to', 'Greater Than': 'over', 'At Least': 'at least',
}

function amountWords(c: StoredCriterion): string {
  const n = Number(c.monetaryValue.replace(/,/g, ''))
  return `${AMOUNT_WORDS[c.monetaryOperator] ?? c.monetaryOperator.toLowerCase()} $${Number.isFinite(n) ? n.toLocaleString('en-US') : c.monetaryValue}`
}

/** Whether a criterion's words start with a custom field's own name, which keeps its capitals anywhere in a sentence. */
const startsWithName = (c: StoredCriterion) => c.category === 'Contact Attributes' && !(c.field in FIELD_WORDS)

/** What one criterion asks for, and when, kept apart so a rule can say a time its criteria share once. */
function criterionWords(c: StoredCriterion, { typeOf = standardFieldType, labelOf }: FieldNames): { what: string; when: string } {
  if (c.category === 'Contact Attributes') return { what: attributeWords(c, typeOf(c.field), labelOf?.(c.field)), when: '' }
  if (c.field === 'Lifetime Value') return { what: `Lifetime value ${amountWords(c)}`, when: '' }
  if (c.field === 'Lists') {
    const by = c.subscriptionType === 'Both' ? '' : ` by ${c.subscriptionType === 'Email' ? 'email' : c.subscriptionType}`
    const status = c.subscriptionStatus.charAt(0) + c.subscriptionStatus.slice(1).toLowerCase()
    return { what: `${status} ${c.listName === 'Any List' ? 'any list' : c.listName}${by}`, when: '' }
  }
  const activity = ACTIVITY_WORDS[c.field]
  if (!activity) return { what: RULE_WORDS[c.field] ?? summarizeCriterion(c, typeOf(c.field)), when: '' }
  const [did, didNot] = activity
  const what = [c.frequency === 'Nothing' ? didNot : did, countWords(c)].filter(Boolean).join(' ')
  return { what: usesAmount(c) ? `${what} for ${amountWords(c)}` : what, when: whenWords(c) }
}

/** Mid-sentence: "Opened" becomes "opened", "RFM" and "SMS" stay. */
const lowerFirst = (text: string) => (/^[A-Z][a-z]/.test(text) ? text.charAt(0).toLowerCase() + text.slice(1) : text)

function ruleWords(rule: StoredRule, fields: FieldNames, startsSentence: boolean): string {
  const parts = rule.criteria.map((c) => criterionWords(c, fields))
  const [first] = parts
  const shared = parts.length > 1 && parts.every((part) => part.when === first!.when) ? first!.when : ''
  const said = parts.map((part, i) => {
    const words = shared ? part.what : [part.what, part.when].filter(Boolean).join(' ')
    return (i === 0 && startsSentence) || startsWithName(rule.criteria[i]!) ? words : lowerFirst(words)
  })
  const joined = said.length < 2 ? said.join('') : `${said.slice(0, -1).join(', ')} ${rule.connector === 'AND' ? 'and' : 'or'} ${said[said.length - 1]}`
  return shared ? `${joined} ${shared}` : joined
}

/** Who is in the segment, or an empty string when its rules say nothing. */
export function whoIsIn(
  model: SegmentBuilderModel,
  logic: SegmentMatchLogic = 'all',
  fields: FieldNames = {},
): string {
  const rules = model.rules.filter((rule) => rule.criteria.length > 0).map((rule, i) => ruleWords(rule, fields, i === 0))
  const words = rules.join(logic === 'any' ? '; or ' : '; and ')
  return words && model.includeAllActive ? `${words}. Includes contacts not subscribed to a list` : words
}
