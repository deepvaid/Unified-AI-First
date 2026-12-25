// Which segment a request means, and how many contacts it holds. Pure — unit-tested under
// `node --test` (tests/davinci/segmentRequest.test.ts).
//
// The request is read by the same reader as Build with AI (src/segments/fromDescription.ts), so a
// segment drafted here is made of the builder's own criteria: the card shows them, Save keeps them and
// Edit opens on them. A request it cannot read gives no draft. It used to give "High-intent shoppers"
// (no purchase yet) for "people who bought twice" and "customers in Texas".

import { readDescription } from '../segments/fromDescription.ts'
import {
  countForModel, standardFieldType, summarizeCriterion,
  type SegmentBuilderModel, type StoredCriterion, type StoredRule,
} from '../segments/model.ts'

/** Requests the account may already have a segment for, under a name of its own. */
export type SegmentKind = 'lapsed' | 'unengaged' | 'cart' | 'new' | 'repeat' | 'vip' | 'high-value' | 'engaged'

export interface SegmentSpec {
  /** Null for a condition of its own ("clicked an SMS in the last 14 days"). */
  kind: SegmentKind | null
  /** Card title, e.g. "Lapsed buyers · 60 days". */
  name: string
  /** The same name without the window — read aloud ("Lapsed buyers"). */
  spokenName: string
  /** Its criteria, one line each, as the builder words them. */
  rules: string[]
  /** What Save keeps, and Edit opens on. */
  model: SegmentBuilderModel
  /** The window of a kind that has one, in days. */
  days: number | null
  /** The spend a high-value ask named, in dollars. */
  amount: number | null
}

export interface ExistingSegment {
  id: number
  name: string
  description?: string
  count: number
  nextGen?: SegmentBuilderModel
}

export interface SegmentAnswer {
  /** Null when the request names nothing a segment can test. */
  spec: SegmentSpec | null
  /** The parts of the request the segment does not hold, as they were written. */
  unused: string[]
  /** The account already has this segment — show it rather than draft a twin. */
  existing: ExistingSegment | null
  /** Contacts in it: the existing segment's count, or an estimate from its nearest relative. */
  size: number
}

// ── What an existing segment's name and description say ─────────────────────────

const NUMBER_WORDS: Record<string, number> = {
  a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirty: 30, sixty: 60, ninety: 90,
}
const UNIT_DAYS: Record<string, number> = { day: 1, week: 7, month: 30, quarter: 90, year: 365 }
const COUNTED_WINDOW = new RegExp(
  `\\b(\\d{1,3}|${Object.keys(NUMBER_WORDS).join('|')})\\s*\\+?[- ]?(day|week|month|quarter|year)s?\\b`,
)
const NAMED_WINDOW = /\b(?:this|last|past|previous) (week|month|quarter|year)\b/

/** "in 90 days", "the last three months", "this quarter" → days. Null when the request names no window. */
export function windowDays(text: string): number | null {
  const t = text.toLowerCase()
  const counted = COUNTED_WINDOW.exec(t)
  if (counted) {
    const amount = /^\d/.test(counted[1]!) ? Number(counted[1]) : NUMBER_WORDS[counted[1]!] ?? 1
    return amount * UNIT_DAYS[counted[2]!]!
  }
  const named = NAMED_WINDOW.exec(t)
  return named ? UNIT_DAYS[named[1]!]! : null
}

/** "spent over $500", "more than 1,000 dollars" → 500 / 1000. */
function spendAmount(text: string): number | null {
  const match = /\$\s?(\d[\d,]*)|\b(\d[\d,]*)\s?(?:dollars|usd|bucks)\b/.exec(text.toLowerCase())
  const raw = match?.[1] ?? match?.[2]
  return raw ? Number(raw.replace(/,/g, '')) : null
}

// ── The kind ─────────────────────────────────────────────────────────────────

const isOrders = (c: StoredCriterion) => c.field === 'Placed Orders' && c.optionalFilters.length === 0
const notInThePast = (c: StoredCriterion) => c.frequency === 'Nothing' && c.recency === 'In The Past'
const isEver = (c: StoredCriterion) => isOrders(c) && c.frequency === 'At Least Once' && c.recency === 'At Anytime'

/** The kind its criteria make together, with its days or amount. Null when they are a condition of their own. */
function kindOf(rule: StoredRule, t: string): { kind: SegmentKind; days?: string; amount?: string } | null {
  if (rule.connector === 'OR') return null
  const [c, second] = rule.criteria
  if (!c) return null
  const { criteria } = rule
  if (second) {
    if (criteria.length === 2 && notInThePast(second) && isOrders(second)) {
      if (isEver(c)) return { kind: 'lapsed', days: second.recencyValue }
      if (c.field === 'Entered Funnel') return { kind: 'cart', days: second.recencyValue }
    }
    const quiet = criteria.every((o) => /^(?:Opened|Clicked) Emails$/.test(o.field) && notInThePast(o) && o.recencyValue === c.recencyValue)
    return quiet ? { kind: 'unengaged', days: c.recencyValue } : null
  }
  if (isOrders(c)) {
    if (notInThePast(c)) return { kind: 'lapsed', days: c.recencyValue }
    const twice = (c.frequency === 'At Least' && c.frequencyValue === '2') || (c.frequency === 'Greater Than' && c.frequencyValue === '1')
    return twice && c.recency === 'At Anytime' ? { kind: 'repeat' } : null
  }
  if (/^(?:Opened|Clicked) Emails$/.test(c.field)) {
    if (notInThePast(c)) return { kind: 'unengaged', days: c.recencyValue }
    return /\b(?:engaged|active)\b/.test(t) && c.recency === 'In The Past' ? { kind: 'engaged', days: c.recencyValue } : null
  }
  if (c.field === 'created_at' && c.operator === 'In The Past') return { kind: 'new', days: c.value }
  if (c.field === 'Lifetime Value' && /^(?:Greater Than|At Least)$/.test(c.monetaryOperator)) return { kind: 'high-value', amount: c.monetaryValue }
  if (c.field === 'RFM Group' && /\bvips?\b|\bloyal\b/.test(t)) return { kind: 'vip' }
  if (c.field === 'Engagement Level' && c.operator !== 'Not Engaged') return { kind: 'engaged' }
  return null
}

// ── The name ─────────────────────────────────────────────────────────────────

const money = (value: string) => `$${Number(value).toLocaleString('en-US')}`

const KIND_NAME: Record<SegmentKind, string> = {
  lapsed: 'Lapsed buyers', unengaged: 'Inactive subscribers', cart: 'Cart abandoners', new: 'New signups',
  repeat: 'Repeat buyers', vip: 'VIP customers', 'high-value': 'High-value customers', engaged: 'Engaged subscribers',
}

/** Done, and not done. */
const ACTIVITY_NAME: Record<string, [string, string]> = {
  'Placed Orders': ['Ordered', 'No orders'],
  'Received Coupon': ['Received a coupon', 'No coupon received'],
  'Opened Emails': ['Opened email', 'No email opens'],
  'Clicked Emails': ['Clicked email', 'No email clicks'],
  'Received Emails': ['Received email', 'No email received'],
  'Was Sent Emails': ['Was sent email', 'Not sent email'],
  'Clicked SMS': ['Clicked SMS', 'No SMS clicks'],
  'Delivered SMS': ['Received SMS', 'No SMS received'],
  'Was Sent SMS': ['Was sent SMS', 'Not sent SMS'],
  'Replied SMS': ['Replied to SMS', 'No SMS replies'],
}

/** "over $500", "under 3 times", "5+ times". */
function comparedName(op: string, value: string): string {
  if (op === 'Less Than') return `under ${value}`
  if (op === 'At Most') return `up to ${value}`
  if (op === 'At Least') return `${value}+`
  return op === 'Greater Than' ? `over ${value}` : value
}

function timesName(c: StoredCriterion): string {
  if (c.frequency === 'At Least Once' || c.frequency === 'Nothing') return ''
  if (c.frequency === 'Between') return ` ${c.frequencyValue}–${c.frequencyValueTo} times`
  if (c.frequency === 'Equal To' && Number(c.frequencyValue) <= 2) return c.frequencyValue === '1' ? ' once' : ' twice'
  return ` ${comparedName(c.frequency, c.frequencyValue)} times`
}

function windowName(recency: string, value: string, valueTo: string): string {
  switch (recency) {
    case 'At Anytime': return ''
    case 'In The Past': return `${value} days`
    case 'More Than': return `over ${value} days ago`
    case 'Between': return `${value} to ${valueTo}`
    default: return `${recency.toLowerCase()} ${value}`.trim()
  }
}

function criterionName(c: StoredCriterion): { label: string; window: string } {
  const verbs = ACTIVITY_NAME[c.field]
  if (verbs) {
    const amount = c.optionalFilters.length ? ` ${comparedName(c.monetaryOperator, money(c.monetaryValue))}` : ''
    // "Ordered" alone reads as half a name.
    const plain = c.frequency === 'At Least Once' && c.recency === 'At Anytime' && !amount
    return { label: `${verbs[c.frequency === 'Nothing' ? 1 : 0]}${plain ? ' at least once' : timesName(c)}${amount}`, window: windowName(c.recency, c.recencyValue, c.recencyValueTo) }
  }
  switch (c.field) {
    case 'Lifetime Value': return { label: `Lifetime value ${comparedName(c.monetaryOperator, money(c.monetaryValue))}`, window: '' }
    case 'created_at': return { label: 'Joined', window: windowName(c.operator === 'Is' ? 'On' : c.operator, c.value, c.valueTo) }
    case 'domain name': return { label: c.operator === 'Equals' ? `${c.value} addresses` : `Not ${c.value}`, window: '' }
    case 'Entered Funnel': return { label: 'Abandoned cart', window: '' }
    case 'Visited Site': return { label: 'Visited the site', window: '' }
    default: return { label: `${c.operator} contacts`, window: '' }
  }
}

/** A name from its first two criteria: "Ordered twice · 60 days", "Opened email 3 times + Ordered twice · 30 days". */
function nameOf(rule: StoredRule, t: string): Pick<SegmentSpec, 'name' | 'spokenName'> {
  // "Ordered at least once" beside "no orders in 90 days" only says who can have stopped ordering.
  const lapsed = rule.connector === 'AND' && rule.criteria.some((c) => isOrders(c) && notInThePast(c))
  const told = lapsed ? rule.criteria.filter((c) => !isEver(c)) : rule.criteria
  const parts = told.slice(0, 2).map((c) => (c.field === 'RFM Group' && /\bvips?\b|\bloyal\b/.test(t) ? { label: KIND_NAME.vip, window: '' } : criterionName(c)))
  const more = told.length > 2 ? ` + ${told.length - 2} more` : ''
  const sign = rule.connector === 'OR' ? ' or ' : ' + '
  const oneWindow = parts.every((p) => p.window === parts[0]!.window) ? parts[0]!.window : null
  const dotted = (label: string, window: string) => (window ? `${label} · ${window}` : label)
  const labels = parts.map((p) => p.label).join(sign)
  return {
    name: oneWindow === null ? parts.map((p) => dotted(p.label, p.window)).join(sign) + more : dotted(labels + more, oneWindow),
    spokenName: labels.replace(' + ', ' and '),
  }
}

// ── The request ──────────────────────────────────────────────────────────────

/** "Hey Da Vinci, can you build me…": how it is asked for, not who is in it. */
const ASKING = /^(?:(?:hey|hi|hello|ok|okay|so|well)\b[,.!]?\s+)*(?:da ?vinci\b[,:!]?\s+)?(?:(?:please|kindly)\s+)?(?:(?:can|could|would|will) (?:you|u)\s+)?(?:(?:i(?:'d| would)? (?:want|need|like)(?: to)?|let'?s)\s+)?(?:(?:please|help me)\s+)?(?:(?:build|create|make|set ?up|define|save|start|draft|generate|find|list|show|give)\b\s*)?/i

/** `named "Big Spenders"`, "called Winter buyers of people who…", "and call it Big Spenders". */
const NAME_QUOTED = /[,;]?\s*(?:\band\s+)?\b(?:named|called|titled|(?:name|call) it)\s+["“']([^"“”]+?)["”']/i
const NAME_PLAIN = /[,;]?\s*(?:\band\s+)?\b(?:named|called|titled|(?:name|call) it)\s+((?:(?!(?:for|of|with|from|who|that|containing|including)\b)[\w&'-]+\s*)+)/i

/** The name a request gives its segment, and the request without it. */
function nameGiven(text: string): { name: string | null; rest: string } {
  const found = NAME_QUOTED.exec(text) ?? NAME_PLAIN.exec(text)
  const name = found?.[1]?.trim().replace(/[.,]+$/, '')
  return name ? { name, rest: text.replace(found![0], ' ') } : { name: null, rest: text }
}

/** The segment `text` asks for, and what in it is not used. */
export function segmentSpecFor(text: string, today: Date = new Date()): Pick<SegmentAnswer, 'spec' | 'unused'> {
  const given = nameGiven(text.replace(/[’‘]/g, "'").trim())
  const { rule, unused } = readDescription(given.rest.replace(ASKING, ''), today)
  if (!rule) return { spec: null, unused }
  const t = text.toLowerCase()
  const kind = kindOf(rule, t)
  let names = given.name ? { name: given.name, spokenName: given.name } : nameOf(rule, t)
  if (kind && !given.name) {
    const buyers = kind.kind === 'new' && /\bnew (?:customers?|buyers?|shoppers?)\b/.test(t)
    const over = kind.amount && kind.amount !== '500' ? ` · over ${money(kind.amount)}` : ''
    const spokenName = buyers ? 'New customers' : KIND_NAME[kind.kind]
    names = { spokenName, name: spokenName + (kind.days ? ` · ${kind.days} days` : over) }
  }
  return {
    spec: {
      kind: kind?.kind ?? null,
      ...names,
      rules: ruleLines({ includeAllActive: false, rules: [rule] }),
      model: { includeAllActive: false, rules: [rule] },
      days: kind?.days ? Number(kind.days) : null,
      amount: kind?.amount ? Number(kind.amount) : null,
    },
    unused,
  }
}

/** A segment's criteria, one line each. */
export function ruleLines(model: SegmentBuilderModel): string[] {
  return model.rules.flatMap((rule) => rule.criteria).map((c) => summarizeCriterion(c, standardFieldType(c.field)))
}

export const sameRules = (a: SegmentBuilderModel, b: SegmentBuilderModel): boolean => JSON.stringify(a) === JSON.stringify(b)

// ── The account's own segments ───────────────────────────────────────────────

/** How an existing segment of each kind is recognised from its name and description. */
const RELATIVE: Record<SegmentKind, RegExp> = {
  lapsed: /\blapsed\b|\bno (?:orders?|purchases?|activity)\b/i,
  unengaged: /\bre-?engag\w*|\binactive\b|\bdormant\b/i,
  cart: /\babandon\w*/i,
  new: /\bnew (?:sign-?ups?|customers?|subscribers?)\b|\bjoined in\b/i,
  repeat: /\brepeat\b|\b2\+ orders\b/i,
  vip: /\bvips?\b|\bloyal\w*/i,
  'high-value': /\bhigh[- ]value\b|\bltv\b|\blifetime\b/i,
  engaged: /\bengaged\b/i,
}

/** A longer "nothing since" window holds fewer contacts; a longer "within the last" window holds more. */
const SHRINKS_WITH_WINDOW: SegmentKind[] = ['lapsed', 'unengaged']

const describe = (segment: ExistingSegment) => `${segment.name} ${segment.description ?? ''}`
const daysIn = (segment: ExistingSegment): number | null => windowDays(describe(segment))
const amountIn = (segment: ExistingSegment): number | null => spendAmount(describe(segment))
const roundToTen = (value: number) => Math.max(10, Math.round(value / 10) * 10)
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

/**
 * The segment a request means, measured against the segments the account already has: the same segment
 * if it exists (its real count), else an estimate from its conditions, each scaled from its nearest relative or
 * counted as the builder counts it. `audience` is who a segment is cut from: the subscribed contacts.
 */
export function answerSegmentRequest(text: string, existing: ExistingSegment[], audience: number, today: Date = new Date()): SegmentAnswer {
  const { spec, unused } = segmentSpecFor(text, today)
  if (!spec) return { spec, unused, existing: null, size: 0 }

  // With part of the request unread, a segment that matches the rest is not the one asked for.
  const { kind } = spec
  const relatives = kind ? existing.filter((segment) => RELATIVE[kind].test(describe(segment))) : []
  const same = unused.length ? undefined
    : existing.find((segment) => segment.nextGen && sameRules(segment.nextGen, spec.model))
      ?? relatives.find((segment) => {
        if (spec.days != null) return daysIn(segment) === spec.days
        if (spec.amount != null) return (amountIn(segment) ?? spec.amount) === spec.amount
        return true
      })
  if (same) return { spec, unused, existing: same, size: same.count }
  const [rule] = spec.model.rules
  const parts = partsOf(rule!).map((criteria) => partSize({ connector: 'AND', criteria }, text.toLowerCase(), existing, audience))
  return { spec, unused, existing: null, size: roundToTen(together(parts, rule!.connector, audience)) }
}

/** The conditions a rule is made of: one criterion each, or the two that say one thing ("has ordered, and not in 90 days"). */
function partsOf(rule: StoredRule): StoredCriterion[][] {
  if (rule.connector === 'OR') return rule.criteria.map((c) => [c])
  const left = [...rule.criteria]
  const parts: StoredCriterion[][] = []
  const pair = (first: (c: StoredCriterion) => boolean, second: (c: StoredCriterion) => boolean) => {
    const a = left.findIndex(first)
    const b = left.findIndex((c, i) => i !== a && second(c))
    if (a < 0 || b < 0) return
    parts.push([left[a]!, left[b]!])
    for (const at of [a, b].sort((x, y) => y - x)) left.splice(at, 1)
  }
  const quiet = (field: string) => (c: StoredCriterion) => c.field === field && notInThePast(c)
  pair((c) => isEver(c) || c.field === 'Entered Funnel', (c) => isOrders(c) && notInThePast(c))
  pair(quiet('Opened Emails'), quiet('Clicked Emails'))
  return [...parts, ...left.map((c) => [c])]
}

/**
 * How many contacts one condition holds, from the account's own segment of that kind: "Lapsed 90 Days" tells
 * roughly how many lapse in 60, and "LTV over $500" how many spent over $800. With none, the builder's count.
 */
function partSize(rule: StoredRule, t: string, existing: ExistingSegment[], audience: number): number {
  const kind = kindOf(rule, t)
  const relatives = kind ? existing.filter((segment) => RELATIVE[kind.kind].test(describe(segment))) : []
  if (kind?.days) {
    const relative = relatives.find((segment) => daysIn(segment) != null)
    if (relative) {
      const ratio = Number(kind.days) / daysIn(relative)!
      return relative.count * (SHRINKS_WITH_WINDOW.includes(kind.kind) ? clamp(1 / Math.sqrt(ratio), 0.4, 2) : clamp(ratio, 0.25, 4))
    }
  } else if (kind?.amount) {
    const relative = relatives.find((segment) => amountIn(segment) != null)
    if (relative) return relative.count * clamp(amountIn(relative)! / Number(kind.amount), 0.02, 4)
  } else if (relatives[0]) return relatives[0].count
  return countForModel({ audience, model: { includeAllActive: false, rules: [rule] }, logic: 'all' })
}

/** Conditions together: all of them keep fewer than any one, either of them more. */
function together(sizes: number[], connector: StoredRule['connector'], audience: number): number {
  const shares = sizes.map((size) => Math.min(1, size / audience))
  if (connector === 'OR') return audience * (1 - shares.reduce((none, share) => none * (1 - share), 1))
  return audience * shares.reduce((all, share) => all * share, 1)
}
