// A segment and its Next-Gen rules, as plain data. Pure — unit-tested under `node --test`
// (tests/segments/). The builder (src/views/Contacts/CreateSegmentNextGen.vue) edits these,
// Build with AI (fromDescription.ts) writes them, and the contacts store keeps them.

import {
  DAY_COUNT_OPERATORS, RANGE_OPERATORS, STANDARD_FIELDS, VALUELESS_OPERATORS,
  type SegmentCategory, type SegmentFieldType,
} from './catalog.ts'

// ── The segment ──────────────────────────────────────────────────────────────

export type SegmentMatchLogic = 'all' | 'any' | 'active'

/** A criterion of the legacy drawer (Segments.vue). */
export interface SegmentCriterion {
  id: number
  category: string
  field: string
  operator: string
  value: string
}

export interface SegmentRule {
  id: number
  matchAll: boolean
  criteria: SegmentCriterion[]
}

export interface Segment {
  id: number
  name: string
  description: string
  count: number
  type: string
  status: string
  lastCalc: string
  matchLogic?: SegmentMatchLogic
  /** Rules made in the legacy drawer. */
  rules?: SegmentRule[]
  /** Rules made in the Next-Gen builder. A segment that has these opens in the builder. */
  nextGen?: SegmentBuilderModel
}

// ── Next-Gen rules ───────────────────────────────────────────────────────────

/** One criterion, as kept. The builder adds its own screen state (BuilderCriterion). */
export interface StoredCriterion {
  category: SegmentCategory
  /** Contact Attributes → a field name. Every other category → a rule name. */
  field: string
  operator: string
  value: string
  valueTo: string
  includeBoundary: boolean
  frequency: string
  /** The count Frequency compares with ("Greater Than" 10). */
  frequencyValue: string
  frequencyValueTo: string
  recency: string
  /** Days for In The Past / More Than / Less Than, a date (yyyy-mm-dd) for Before / After / On. */
  recencyValue: string
  recencyValueTo: string
  subscriptionType: string
  subscriptionStatus: string
  listType: string
  listName: string
  optionalFilters: string[]
  /** The amount compared: the Lifetime Value rule, or the Monetary Value filter. */
  monetaryOperator: string
  monetaryValue: string
  asOf: string
}

export interface StoredRule {
  /** How criteria inside this rule combine. */
  connector: 'AND' | 'OR'
  criteria: StoredCriterion[]
}

export interface SegmentBuilderModel {
  includeAllActive: boolean
  rules: StoredRule[]
}

export interface BuilderCriterion extends StoredCriterion {
  id: number
  showMore: boolean
  confirmed: boolean
}

export interface BuilderRule {
  id: number
  connector: 'AND' | 'OR'
  criteria: BuilderCriterion[]
}

export function blankCriterion(): StoredCriterion {
  return {
    category: 'Contact Attributes',
    field: '',
    operator: '',
    value: '',
    valueTo: '',
    includeBoundary: false,
    frequency: 'At Least Once',
    frequencyValue: '',
    frequencyValueTo: '',
    recency: 'At Anytime',
    recencyValue: '',
    recencyValueTo: '',
    subscriptionType: 'Both',
    subscriptionStatus: 'Subscribed To',
    listType: 'Any List Type',
    listName: 'Any List',
    optionalFilters: [],
    monetaryOperator: 'Greater Than',
    monetaryValue: '',
    asOf: 'today',
  }
}

/** A standard field's type; anything else is read as text. The builder adds the account's custom fields. */
export function standardFieldType(field: string): SegmentFieldType {
  return STANDARD_FIELDS.find((f) => f.name === field)?.type ?? 'string'
}

// ── What a criterion asks for ────────────────────────────────────────────────

export type ValueKind = 'none' | 'text' | 'number' | 'date' | 'days' | 'numberRange' | 'dateRange'

/** The value a Contact Attributes operator takes. */
export function valueKind(type: SegmentFieldType, operator: string): ValueKind {
  if (!operator || VALUELESS_OPERATORS.has(operator) || type === 'boolean' || type === 'enum') return 'none'
  if (RANGE_OPERATORS.has(operator)) return type === 'datetime' ? 'dateRange' : 'numberRange'
  if (type === 'datetime') return DAY_COUNT_OPERATORS.has(operator) ? 'days' : 'date'
  if (type === 'float' || type === 'integer') return 'number'
  return 'text'
}

/** Activity rules that count something over a time: Frequency and Recency. */
export function usesFrequency(c: Pick<StoredCriterion, 'category' | 'field'>): boolean {
  return (c.category === 'Purchase Activity' || c.category === 'Campaign Activity') && c.field !== 'Lifetime Value'
}

/** An amount: what Lifetime Value is, or the Monetary Value filter when it is chosen. */
export function usesAmount(c: Pick<StoredCriterion, 'category' | 'field' | 'optionalFilters'>): boolean {
  if (c.category !== 'Purchase Activity' || !c.field) return false
  return c.field === 'Lifetime Value' || c.optionalFilters.includes('Monetary Value')
}

export function usesListDetails(c: Pick<StoredCriterion, 'category' | 'field'>): boolean {
  return c.category === 'Membership' && c.field === 'Lists'
}

export function frequencyKind(frequency: string): 'none' | 'count' | 'countRange' {
  if (frequency === 'At Least Once' || frequency === 'Nothing') return 'none'
  return frequency === 'Between' ? 'countRange' : 'count'
}

export function recencyKind(recency: string): 'none' | 'days' | 'date' | 'dateRange' {
  if (recency === 'At Anytime' || recency === 'Today') return 'none'
  if (recency === 'Between') return 'dateRange'
  if (recency === 'Before' || recency === 'After' || recency === 'On') return 'date'
  return 'days'
}

const filled = (s: string) => s.trim() !== ''
const numberIn = (s: string) => Number(s.replace(/,/g, ''))

/** Why a value can match nobody, by the field it is in. A value not there yet is no problem: it is just not finished. */
export type CriterionProblems = Partial<Record<'value' | 'valueTo' | 'frequencyValue' | 'frequencyValueTo' | 'recencyValue' | 'recencyValueTo' | 'monetaryValue', string>>

export function criterionProblems(c: StoredCriterion, type: SegmentFieldType): CriterionProblems {
  const problems: CriterionProblems = {}
  const whole = (key: keyof CriterionProblems, least: number, message: string) => {
    const n = numberIn(c[key])
    if (filled(c[key]) && !(Number.isInteger(n) && n >= least)) problems[key] = message
  }
  const days = (key: 'value' | 'recencyValue') => whole(key, 1, 'Enter 1 day or more, as a whole number.')
  const dates = (from: 'value' | 'recencyValue', to: 'valueTo' | 'recencyValueTo') => {
    if (filled(c[from]) && filled(c[to]) && c[to] < c[from]) problems[to] = 'Choose the start date or a later one.'
  }
  const range = (from: 'value' | 'frequencyValue', to: 'valueTo' | 'frequencyValueTo') => {
    if (filled(c[from]) && filled(c[to]) && !problems[to] && numberIn(c[to]) < numberIn(c[from])) problems[to] = `Enter ${c[from]} or more.`
  }

  if (c.category === 'Contact Attributes') {
    const kind = valueKind(type, c.operator)
    if (kind === 'days') days('value')
    if (kind === 'dateRange') dates('value', 'valueTo')
    if (kind === 'numberRange') range('value', 'valueTo')
    return problems
  }
  if (usesFrequency(c)) {
    const f = frequencyKind(c.frequency)
    const least = c.frequency === 'Less Than' ? 1 : 0
    if (f !== 'none') whole('frequencyValue', least, `Enter ${least} or more, as a whole number.`)
    if (f === 'countRange') {
      whole('frequencyValueTo', 0, 'Enter 0 or more, as a whole number.')
      range('frequencyValue', 'frequencyValueTo')
    }
    const r = recencyKind(c.recency)
    if (r === 'days') days('recencyValue')
    if (r === 'dateRange') dates('recencyValue', 'recencyValueTo')
  }
  if (usesAmount(c) && filled(c.monetaryValue)) {
    const n = numberIn(c.monetaryValue)
    if (c.monetaryOperator === 'Less Than' && !(n > 0)) problems.monetaryValue = 'Enter more than $0.'
    else if (!(n >= 0)) problems.monetaryValue = 'Enter $0 or more.'
  }
  return problems
}

export function isCriterionComplete(c: StoredCriterion, type: SegmentFieldType): boolean {
  if (Object.keys(criterionProblems(c, type)).length > 0) return false
  if (!c.category || !c.field) return false
  if (c.category === 'Contact Attributes') {
    if (!c.operator) return false
    const kind = valueKind(type, c.operator)
    if (kind === 'none') return true
    if (!filled(c.value)) return false
    return !kind.endsWith('Range') || filled(c.valueTo)
  }
  if (usesFrequency(c)) {
    const f = frequencyKind(c.frequency)
    if (f !== 'none' && !filled(c.frequencyValue)) return false
    if (f === 'countRange' && !filled(c.frequencyValueTo)) return false
    const r = recencyKind(c.recency)
    if (r !== 'none' && !filled(c.recencyValue)) return false
    if (r === 'dateRange' && !filled(c.recencyValueTo)) return false
  }
  if (usesAmount(c) && (!c.monetaryOperator || !filled(c.monetaryValue))) return false
  return true
}

// ── In plain words ───────────────────────────────────────────────────────────

const money = (value: string) => {
  const n = Number(value.replace(/,/g, ''))
  return Number.isFinite(n) ? `$${n.toLocaleString('en-US')}` : `$${value}`
}

function frequencyText(c: StoredCriterion): string {
  const kind = frequencyKind(c.frequency)
  if (kind === 'none') return c.frequency === 'Nothing' ? 'not at all' : 'at least once'
  if (kind === 'countRange') return `between ${c.frequencyValue} and ${c.frequencyValueTo} times`
  return `${c.frequency.toLowerCase()} ${c.frequencyValue} ${c.frequencyValue === '1' ? 'time' : 'times'}`
}

function recencyText(c: StoredCriterion): string {
  const kind = recencyKind(c.recency)
  if (kind === 'none') return c.recency === 'Today' ? 'today' : 'at any time'
  if (kind === 'dateRange') return `between ${c.recencyValue} and ${c.recencyValueTo}`
  if (kind === 'date') return `${c.recency.toLowerCase()} ${c.recencyValue}`
  if (c.recency === 'In The Past') return `in the past ${c.recencyValue} days`
  return `${c.recency.toLowerCase()} ${c.recencyValue} days ago`
}

function attributeText(c: StoredCriterion, type: SegmentFieldType): string {
  if (type === 'enum') return `${c.field} is ${c.operator}`
  const op = c.operator.toLowerCase()
  switch (valueKind(type, c.operator)) {
    case 'none': return `${c.field} ${op}`
    case 'text': return `${c.field} ${op} “${c.value}”`
    case 'days': return `${c.field} ${op} ${c.value} days`
    case 'numberRange':
    case 'dateRange': return `${c.field} ${op} ${c.value} and ${c.valueTo}`
    default: return `${c.field} ${op} ${c.value}`
  }
}

/** A criterion as one line: "Clicked Emails · greater than 10 times · in the past 30 days". */
export function summarizeCriterion(c: StoredCriterion, type: SegmentFieldType): string {
  if (c.category === 'Contact Attributes') return attributeText(c, type)
  const bits = [c.field]
  if (usesFrequency(c)) bits.push(frequencyText(c), recencyText(c))
  if (usesListDetails(c)) {
    const by = c.subscriptionType === 'Both' ? '' : ` by ${c.subscriptionType}`
    bits.push(`${c.subscriptionStatus.toLowerCase()} ${c.listName}${by}`)
  }
  if (usesAmount(c)) {
    const amount = `${c.monetaryOperator.toLowerCase()} ${money(c.monetaryValue)}`
    bits.push(c.field === 'Lifetime Value' ? amount : `monetary value ${amount}`)
  }
  return bits.join(' · ')
}

/** The segment in words, for its description: its first two criteria, then how many more. */
export function describeModel(
  model: SegmentBuilderModel,
  typeOf: (field: string) => SegmentFieldType = standardFieldType,
): string {
  const lines = model.rules.flatMap((rule) => rule.criteria).map((c) => summarizeCriterion(c, typeOf(c.field)))
  if (lines.length === 0) return 'No criteria'
  const more = lines.length - 2
  return lines.slice(0, 2).join('; ') + (more > 0 ? ` and ${more} more` : '')
}

// ── Between the builder and what is kept ─────────────────────────────────────

export function toStoredRules(rules: BuilderRule[]): StoredRule[] {
  return rules.map((rule) => ({
    connector: rule.connector,
    criteria: rule.criteria.map(({ id: _id, showMore: _showMore, confirmed: _confirmed, ...kept }) => ({
      ...kept,
      optionalFilters: [...kept.optionalFilters],
    })),
  }))
}

/** Kept rules back on the builder: complete criteria arrive confirmed, as a one-line summary. */
export function toBuilderRules(
  rules: StoredRule[],
  nextId: () => number,
  typeOf: (field: string) => SegmentFieldType = standardFieldType,
): BuilderRule[] {
  return rules.map((rule) => ({
    id: nextId(),
    connector: rule.connector,
    criteria: rule.criteria.map((c) => ({
      ...c,
      optionalFilters: [...c.optionalFilters],
      id: nextId(),
      showMore: c.optionalFilters.length > 0,
      confirmed: isCriterionComplete(c, typeOf(c.field)),
    })),
  }))
}

/** Rules with nothing in them: they would let every contact in. No rules at all counts as one. */
export function emptyRules(model: Pick<SegmentBuilderModel, 'rules'>): number {
  return model.rules.length === 0 ? 1 : model.rules.filter((rule) => rule.criteria.length === 0).length
}

export function criteriaCount(model: SegmentBuilderModel): number {
  return model.rules.reduce((n, rule) => n + rule.criteria.length, 0)
}

/** The same rules give the same key, whatever the screen did in between. */
export function modelKey(model: SegmentBuilderModel, matchLogic: SegmentMatchLogic): string {
  return JSON.stringify({ m: matchLogic, i: model.includeAllActive, r: model.rules })
}

// ── How many contacts ────────────────────────────────────────────────────────

/**
 * A stand-in for the real count: the audience, narrowed by each criterion, with a stable jitter
 * from the rules themselves (the same rules always give the same number). Never under 25.
 */
export function estimateMatches(input: { audience: number; logic: SegmentMatchLogic; criteria: number; key: string }): number {
  const { audience, logic, criteria, key } = input
  if (logic === 'active') return audience
  const narrowing = logic === 'all' ? 0.45 : 0.72
  let hash = 0
  for (const ch of key) hash = (hash * 31 + ch.charCodeAt(0)) | 0
  const jitter = 0.7 + (Math.abs(hash) % 600) / 1000
  const estimate = Math.round(audience * Math.pow(narrowing, criteria) * jitter)
  return Math.max(25, Math.min(audience, estimate))
}

/** How many days an activity criterion looks at, 0 when it is most of the shop's time ("before", "more than 90 days ago"). */
function windowDays(c: StoredCriterion): number {
  const daysFrom = (from: string, to: number) => Math.max(1, Math.round((to - Date.parse(from)) / 86_400_000) + 1)
  switch (c.recency) {
    case 'Today':
    case 'On': return 1
    case 'In The Past':
    case 'Less Than': return numberIn(c.recencyValue)
    case 'After': return daysFrom(c.recencyValue, Date.now())
    case 'Between': return daysFrom(c.recencyValue, Math.min(Date.parse(c.recencyValueTo), Date.now()))
    default: return 0
  }
}

/** About what share of the shop's orders an amount keeps: one in six is over $250. */
function amountShare(operator: string, amount: number): number {
  const over = 1 / (1 + Math.pow(amount / 85, 1.5))
  switch (operator) {
    case 'Less Than':
    case 'At Most': return 1 - over
    case 'Equal To': return 0.01
    case 'Not Equal To': return 0.99
    default: return over
  }
}

/**
 * About what share of the audience has bought as the criterion says. Orders come in evenly, so the
 * buyers of a window grow with its days, and few of them buy twice in a short
 * one: the shop's own orders (src/business/orders.ts) have 1 contact in 15 buying in 60 days.
 */
function buyerShare(c: StoredCriterion): number {
  const days = windowDays(c)
  const reach = days > 0 ? Math.min(1, days / 400) : 1
  let buyers = 0.45 * reach
  if (usesAmount(c) && filled(c.monetaryValue)) buyers *= amountShare(c.monetaryOperator, numberIn(c.monetaryValue))
  /** The share that did it so many times or more: a longer window has more who came back. */
  const atLeast = (times: number) => (times < 1 ? 1 : buyers * Math.pow(1 / times, 2.7 - 2 * reach))
  const between = (from: number, to: number) => atLeast(from) - atLeast(to + 1)
  const n = numberIn(c.frequencyValue)
  switch (c.frequency) {
    case 'Nothing': return between(0, 0)
    case 'Less Than': return between(0, n - 1)
    case 'At Most': return between(0, n)
    case 'Equal To': return between(n, n)
    case 'Not Equal To': return 1 - between(n, n)
    case 'Between': return between(n, numberIn(c.frequencyValueTo))
    case 'Greater Than': return atLeast(n + 1)
    case 'At Least': return atLeast(n)
    default: return atLeast(1)
  }
}

/** About what share of the audience one criterion keeps: stricter values keep fewer. */
export function criterionShare(c: StoredCriterion): number {
  if (c.category === 'Purchase Activity' && usesFrequency(c)) return Math.min(0.9995, Math.max(0.0005, buyerShare(c)))
  let share = 0.45
  const n = Number(c.frequencyValue)
  if (usesFrequency(c) && n > 0) {
    if (c.frequency === 'At Least' || c.frequency === 'Equal To') share *= Math.pow(1 / n, 0.7)
    else if (c.frequency === 'Greater Than') share *= Math.pow(1 / (n + 1), 0.7)
    else if (c.frequency === 'Less Than' || c.frequency === 'At Most') share *= Math.min(2, 1 + 0.3 * n)
  }
  // A longer window finds more people who did something, and fewer who did nothing.
  const days = Number(usesFrequency(c) ? c.recencyValue : c.value)
  const windowed = usesFrequency(c) ? c.recency === 'In The Past' : valueKind(standardFieldType(c.field), c.operator) === 'days'
  if (windowed && days > 0) {
    const wider = Math.min(1.5, Math.sqrt(days / 90))
    share *= c.frequency === 'Nothing' ? 1 / wider : wider
  }
  const amount = Number(c.monetaryValue)
  if (usesAmount(c) && amount > 0) {
    const higher = Math.min(1.5, Math.sqrt(250 / amount))
    share *= c.monetaryOperator === 'Less Than' || c.monetaryOperator === 'At Most' ? 1 / higher : higher
  }
  return Math.min(0.95, Math.max(0.005, share))
}

/** The share of the audience the rules keep: AND multiplies, OR adds up what is left. */
export function modelShare(model: SegmentBuilderModel, logic: SegmentMatchLogic): number {
  if (logic === 'active') return 1
  const either = (shares: number[]) => 1 - shares.reduce((left, s) => left * (1 - s), 1)
  const both = (shares: number[]) => shares.reduce((kept, s) => kept * s, 1)
  const ruleShares = model.rules
    .filter((rule) => rule.criteria.length > 0)
    .map((rule) => (rule.connector === 'OR' ? either : both)(rule.criteria.map(criterionShare)))
  if (ruleShares.length === 0) return 1
  return (logic === 'any' ? either : both)(ruleShares)
}

/**
 * How many contacts the rules hold. A new segment: its share of the audience, with a stable
 * jitter from the rules. An edited one: its own count, moved by how much stricter or looser the
 * rules became — so asking for 3 orders instead of 2 never finds more people. Never under 25.
 */
export function countForModel(input: {
  audience: number
  model: SegmentBuilderModel
  logic: SegmentMatchLogic
  previous?: { count: number; model: SegmentBuilderModel; logic: SegmentMatchLogic }
}): number {
  const { audience, model, logic, previous } = input
  const share = modelShare(model, logic)
  let count: number
  if (previous) {
    count = previous.count * (share / modelShare(previous.model, previous.logic))
  } else {
    let hash = 0
    for (const ch of modelKey(model, logic)) hash = (hash * 31 + ch.charCodeAt(0)) | 0
    count = audience * share * (0.85 + (Math.abs(hash) % 300) / 1000)
  }
  return Math.max(25, Math.min(audience, Math.round(count)))
}

