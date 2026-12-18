// Build with AI: a plain-English description → criteria in the builder's own vocabulary, or
// null when nothing in it names something a segment can test. Pure — unit-tested under
// `node --test` (tests/segments/fromDescription.test.ts).
//
// What it replaces: Preview showed the same two lines for any description, and "Add as rule"
// always added `created_at In The Past 30`. Now what Preview lists is exactly what is added.

import { windowDays } from '../davinci/segmentRequest.ts'
import { blankCriterion, type StoredCriterion, type StoredRule } from './model.ts'

const NUMBER_WORDS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  once: 1, twice: 2,
}
const NUMBER = `(\\d+|${Object.keys(NUMBER_WORDS).join('|')})`
/** A number that is not the length of a window ("30 days"). */
const NOT_A_WINDOW = '(?!\\s*\\+?[- ]?(?:day|week|month|quarter|year)s?\\b)'

const COMPARATORS: [RegExp, string][] = [
  [/^(?:more than|greater than|over|above)$/, 'Greater Than'],
  [/^(?:at least|no less than|or more)$/, 'At Least'],
  [/^(?:at most|no more than|up to)$/, 'At Most'],
  [/^(?:less than|fewer than|under|below)$/, 'Less Than'],
  [/^exactly$/, 'Equal To'],
]
const COMPARATOR = '(more than|greater than|over|above|at least|no less than|at most|no more than|up to|less than|fewer than|under|below|exactly)'

const comparatorFor = (words: string) => COMPARATORS.find(([pattern]) => pattern.test(words))?.[1] ?? 'Greater Than'
const numberOf = (raw: string) => (/^\d/.test(raw) ? Number(raw) : NUMBER_WORDS[raw] ?? 0)

const MONEY = new RegExp(`(?:${COMPARATOR}\\s+)?(?:\\$\\s?(\\d[\\d,]*)|\\b(\\d[\\d,]*)\\s?(?:dollars|usd|bucks)\\b)`)

const NEGATION = /\b(?:haven'?t|have not|hasn'?t|has not|didn'?t|did not|don'?t|do not|not|no|never|without)\b/g

const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december']
const IN_MONTH = new RegExp(`\\b(?:month of|in|during)\\s+(${MONTHS.join('|')})\\b`)

/** Something a description can name, and the criterion it becomes. */
interface Subject {
  pattern: RegExp
  /** Counts and windows apply: an activity. */
  activity: boolean
  make: (t: string, match: RegExpExecArray) => Partial<StoredCriterion>
}

const sms = (t: string) => /\bsms\b|\btexts?\b|\btext messages?\b/.test(t)

const SUBJECTS: Subject[] = [
  { pattern: /\bclick\w*/, activity: true, make: (t) => ({ category: 'Campaign Activity', field: sms(t) ? 'Clicked SMS' : 'Clicked Emails' }) },
  { pattern: /\bopen\w*/, activity: true, make: () => ({ category: 'Campaign Activity', field: 'Opened Emails' }) },
  { pattern: /\brepl(?:y|ied|ies)\b/, activity: true, make: () => ({ category: 'Campaign Activity', field: 'Replied SMS' }) },
  { pattern: /\bdeliver\w*/, activity: true, make: () => ({ category: 'Campaign Activity', field: 'Delivered SMS' }) },
  { pattern: /\breceiv\w*/, activity: true, make: (t) => ({ category: 'Campaign Activity', field: sms(t) ? 'Delivered SMS' : 'Received Emails' }) },
  { pattern: /\bsent\b/, activity: true, make: (t) => ({ category: 'Campaign Activity', field: sms(t) ? 'Was Sent SMS' : 'Was Sent Emails' }) },
  { pattern: /\bcoupons?\b/, activity: true, make: () => ({ category: 'Purchase Activity', field: 'Received Coupon' }) },
  { pattern: /\b(?:purchas\w*|bought|buy\w*|orders?|ordered)\b/, activity: true, make: () => ({ category: 'Purchase Activity', field: 'Placed Orders' }) },
  { pattern: /\babandon\w*/, activity: false, make: () => ({ category: 'Site Visits', field: 'Entered Funnel' }) },
  { pattern: /\bvisit\w*/, activity: false, make: () => ({ category: 'Site Visits', field: 'Visited Site' }) },
]

const ENGAGEMENT = /\b(most|highly|lightly|not|un)[- ]?engaged\b|\bengaged\b/
const ENGAGEMENT_LEVEL: Record<string, string> = { most: 'Most Engaged', highly: 'Highly Engaged', lightly: 'Lightly Engaged', not: 'Not Engaged', un: 'Not Engaged' }
const RFM = /\b(champions|loyal customers|potential loyalists?|at[- ]risk|hibernating|lost customers)\b/
const RFM_GROUP: Record<string, string> = { champions: 'Champions', 'loyal customers': 'Loyal', 'potential loyalist': 'Potential Loyalist', 'potential loyalists': 'Potential Loyalist', 'at risk': 'At Risk', 'at-risk': 'At Risk', hibernating: 'Hibernating', 'lost customers': 'Lost' }
const DOMAIN = /\bdomain(?: name)?(?: is| of| =|:)?\s+@?([a-z0-9-]+(?:\.[a-z0-9-]+)+)|@([a-z0-9-]+(?:\.[a-z0-9-]+)+)\b|\b(gmail|yahoo|hotmail|outlook|aol|icloud)(?:\.com)?\b/
const NEW_CONTACTS = /\bnew (?:subscribers?|contacts?|customers?|sign-?ups?|members?|leads?)\b|\b(?:joined|signed up)\b/
const REPEAT = /\b(?:repeat|returning)\s+(?:buyers?|customers?|purchasers?|shoppers?)\b/
const LIFETIME = /\blifetime (?:value|spend)\b|\bltv\b|\btotal spend\b/

const isoDate = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** "in the month of May": the latest May that has started by `today`. */
function monthRange(t: string, today: Date): [string, string] | null {
  const match = IN_MONTH.exec(t)
  if (!match) return null
  const month = MONTHS.indexOf(match[1]!)
  const year = month > today.getMonth() ? today.getFullYear() - 1 : today.getFullYear()
  return [isoDate(new Date(year, month, 1)), isoDate(new Date(year, month + 1, 0))]
}

/** The count a description puts on an activity ("over 10", "at least 3 times", "2+", "more than once"). */
function countIn(t: string): { frequency: string; frequencyValue: string } | null {
  const compared = new RegExp(`\\b${COMPARATOR}\\s+${NUMBER}\\b${NOT_A_WINDOW}`).exec(t)
  const plus = new RegExp(`\\b(\\d+)\\s*\\+${NOT_A_WINDOW}|\\b${NUMBER}\\s+or more\\b`).exec(t)
  const times = new RegExp(`\\b${NUMBER}\\s+times\\b`).exec(t)
  let frequency: string
  let n: number
  if (compared) { frequency = comparatorFor(compared[1]!); n = numberOf(compared[2]!) }
  else if (plus) { frequency = 'At Least'; n = numberOf((plus[1] ?? plus[2])!) }
  else if (times) { frequency = 'Equal To'; n = numberOf(times[1]!) }
  else if (/\bonce\b/.test(t)) { frequency = 'At Least'; n = 1 }
  else return null
  if (frequency === 'At Least' && n === 1) return { frequency: 'At Least Once', frequencyValue: '' }
  return { frequency, frequencyValue: String(n) }
}

/** A negation before `index` that no "and" / "but" / comma has closed. */
function negatedAt(t: string, index: number): boolean {
  let last = -1
  for (const match of t.slice(0, index).matchAll(NEGATION)) last = (match.index ?? 0) + match[0].length
  if (last < 0) return false
  return !/\band\b|\bbut\b|,/.test(t.slice(last, index))
}

export function ruleFromDescription(text: string, today: Date = new Date()): StoredRule | null {
  let t = text.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim()
  if (!t) return null

  // Money first, so its number is not read as a count.
  const moneyMatch = MONEY.exec(t)
  const amount = moneyMatch ? { op: comparatorFor(moneyMatch[1] ?? 'over'), value: (moneyMatch[2] ?? moneyMatch[3])!.replace(/,/g, '') } : null
  if (moneyMatch) t = `${t.slice(0, moneyMatch.index)} ${t.slice(moneyMatch.index + moneyMatch[0].length)}`

  const month = monthRange(t, today)
  const days = month ? null : windowDays(t)
  const recency: Partial<StoredCriterion> = month
    ? { recency: 'Between', recencyValue: month[0], recencyValueTo: month[1] }
    : days ? { recency: 'In The Past', recencyValue: String(days) } : {}
  const count = countIn(t)

  const found: { at: number; criterion: StoredCriterion }[] = []
  const add = (at: number, patch: Partial<StoredCriterion>) => {
    if (found.some((f) => f.criterion.field === patch.field)) return
    found.push({ at, criterion: { ...blankCriterion(), ...patch } })
  }

  const lifetime = LIFETIME.exec(t)
  const repeat = REPEAT.exec(t)
  if (lifetime || (amount && !days && !month)) {
    add(lifetime?.index ?? moneyMatch!.index, {
      category: 'Purchase Activity', field: 'Lifetime Value',
      monetaryOperator: amount?.op ?? 'Greater Than', monetaryValue: amount?.value ?? '',
    })
  }
  if (repeat) add(repeat.index, { category: 'Purchase Activity', field: 'Placed Orders', frequency: 'At Least', frequencyValue: '2', ...recency })

  for (const subject of SUBJECTS) {
    const match = subject.pattern.exec(t)
    if (!match) continue
    const patch: Partial<StoredCriterion> = subject.make(t, match)
    if (subject.activity) {
      Object.assign(patch, recency)
      if (negatedAt(t, match.index)) Object.assign(patch, { frequency: 'Nothing', frequencyValue: '' })
      else if (count) Object.assign(patch, count)
      if (patch.field === 'Placed Orders' && amount) {
        Object.assign(patch, { optionalFilters: ['Monetary Value'], monetaryOperator: amount.op, monetaryValue: amount.value })
      }
    }
    if (patch.field === 'Entered Funnel' && !found.some((f) => f.criterion.field === 'Placed Orders')) {
      add(match.index, patch)
      add(match.index + 1, { category: 'Purchase Activity', field: 'Placed Orders', frequency: 'Nothing', recency: 'In The Past', recencyValue: String(days ?? 7) })
      continue
    }
    add(match.index, patch)
  }

  const newContacts = NEW_CONTACTS.exec(t)
  if (newContacts) add(newContacts.index, { field: 'created_at', operator: 'In The Past', value: String(days ?? 30) })
  const domain = DOMAIN.exec(t)
  if (domain) {
    const name = domain[1] ?? domain[2] ?? `${domain[3]}.com`
    add(domain.index, { field: 'domain name', operator: 'Equals', value: name })
  }
  const engagement = ENGAGEMENT.exec(t)
  if (engagement && !found.some((f) => f.criterion.category === 'Campaign Activity')) {
    add(engagement.index, { field: 'Engagement Level', operator: ENGAGEMENT_LEVEL[engagement[1] ?? ''] ?? 'Engaged' })
  }
  const rfm = RFM.exec(t)
  if (rfm) add(rfm.index, { field: 'RFM Group', operator: RFM_GROUP[rfm[1]!.replace(/\s+/g, ' ')] ?? 'At Risk' })

  if (found.length === 0) return null
  found.sort((a, b) => a.at - b.at)
  const criteria = found.map((f) => f.criterion)
  const anyNegated = criteria.some((c) => c.frequency === 'Nothing')
  const connector = !anyNegated && criteria.length > 1 && /\bor\b/.test(t) ? 'OR' : 'AND'
  return { connector, criteria }
}
