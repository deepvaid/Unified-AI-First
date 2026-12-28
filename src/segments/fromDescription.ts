// A plain-English description → criteria in the builder's own vocabulary, and the words that became
// none of them. Build with AI and Da Vinci (src/davinci/segmentRequest.ts) both read with this, so
// the same sentence means the same segment in both. Pure — unit-tested under `node --test`
// (tests/segments/fromDescription.test.ts).
//
// How it reads: amounts, windows and counts are found first, then the sentence is cut into clauses
// (and / or / but / who …) and each condition takes the ones nearest to it in its own clause. What a
// condition does not take stays unused, and is named: nothing is dropped in silence.

import { windowsIn, type DescribedWindow } from './describedDates.ts'
import { blankCriterion, type StoredCriterion, type StoredRule } from './model.ts'

export interface Reading {
  /** Null when nothing in the description names something a segment can test. */
  rule: StoredRule | null
  /** The parts of the description no criterion holds, as they were written ("VIP list", "running shoes"). */
  unused: string[]
}

interface Span { start: number; end: number }

// ── Counts and amounts ───────────────────────────────────────────────────────

const NUMBER_WORDS: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, once: 1, twice: 2,
}
const NUMBER = `(\\d[\\d,]*|${Object.keys(NUMBER_WORDS).join('|')})\\b(?![.,-]?\\d)`
const numberOf = (raw: string) => (/^\d/.test(raw) ? Number(raw.replace(/,/g, '')) : NUMBER_WORDS[raw] ?? 0)

const COMPARATORS: [RegExp, string][] = [
  [/^(?:at least|no less than|no fewer than|not less than|a minimum of)$/, 'At Least'],
  [/^(?:at most|no more than|not more than|up to|a maximum of)$/, 'At Most'],
  [/^(?:less than|fewer than|under|below)$/, 'Less Than'],
  [/^(?:exactly|only|just)$/, 'Equal To'],
]
const COMPARATOR = '(more than|greater than|over|above|at least|no less than|no fewer than|not less than|a minimum of|at most|no more than|not more than|up to|a maximum of|less than|fewer than|under|below|exactly|only|just)'
const comparatorFor = (words: string) => COMPARATORS.find(([pattern]) => pattern.test(words))?.[1] ?? 'Greater Than'

/** What "not more than 3" leaves. */
const OPPOSITE: Record<string, string> = {
  'Greater Than': 'At Most', 'At Most': 'Greater Than', 'At Least': 'Less Than', 'Less Than': 'At Least',
}

/** "over 10", "between 3 and 10": `to` is set for a range only. */
interface Compared extends Span { op: string; value: number; to?: number }

const between = (span: Span, a: number, b: number): Compared => ({ ...span, op: 'Between', value: Math.min(a, b), to: Math.max(a, b) })

const MONEY = '(\\$\\s?\\d[\\d,]*(?:\\.\\d+)?k?\\b|\\b\\d[\\d,]*(?:\\.\\d+)?k?\\s?(?:dollars|usd|bucks)\\b)'
const amountOf = (raw: string) => Number(/\d[\d,.]*/.exec(raw)![0].replace(/,/g, '')) * (/\dk/.test(raw) ? 1000 : 1)

const NOUN = '(?:times|e-?mails?|sms|texts?|messages?|campaigns?|links?|clicks?|opens?|orders?|purchases?)'

// ── What a description can name ──────────────────────────────────────────────

interface Found extends Span {
  subject: Subject
  match: RegExpExecArray
  clause: number
  /** The words of its clause, for what the match alone does not say (an SMS, an email). */
  said: string
  negation?: Span
  window?: DescribedWindow
  count?: Compared
  amount?: Compared
}

interface Subject {
  pattern: RegExp
  /** Which of these it can hold; the rest stay unused. */
  takes: ('window' | 'count' | 'amount')[]
  /** The criteria it becomes, or null when the builder cannot say it (a site never visited). */
  make: (f: Found) => Partial<StoredCriterion>[] | null
}

const sms = (f: Found) => /\bsms\b|\btexts?\b|\btext messages?\b/.test(f.said)
const email = (f: Found) => /\be-?mails?\b|\bcampaigns?\b|\bnewsletters?\b|\bmessages?\b/.test(f.said)

const recency = (w?: Pick<DescribedWindow, 'recency' | 'value' | 'valueTo'>): Partial<StoredCriterion> =>
  w ? { recency: w.recency, recencyValue: w.value, recencyValueTo: w.valueTo ?? '' } : {}
const inThePast = (days: number) => ({ recency: 'In The Past' as const, value: String(days) })

function frequency(count: Compared | undefined, negated: boolean): Partial<StoredCriterion> | null {
  if (!count) return { frequency: negated ? 'Nothing' : 'At Least Once' }
  // "didn't open the last 5 emails" has no opposite count.
  if (negated && !OPPOSITE[count.op]) return null
  if (count.op === 'Between') return { frequency: 'Between', frequencyValue: String(count.value), frequencyValueTo: String(count.to) }
  const once = count.op === 'At Least' && count.value <= 1
  if (once) return { frequency: negated ? 'Nothing' : 'At Least Once' }
  if (count.value === 0 && count.op === 'Equal To') return { frequency: 'Nothing' }
  return { frequency: negated ? OPPOSITE[count.op]! : count.op, frequencyValue: String(count.value) }
}

/** An activity: how often, and when. */
function activity(category: 'Campaign Activity' | 'Purchase Activity', field: string, f: Found): Partial<StoredCriterion>[] | null {
  const often = frequency(f.count, !!f.negation)
  return often && [{ category, field, ...often, ...recency(f.window) }]
}

function orders(f: Found): Partial<StoredCriterion>[] | null {
  const made = activity('Purchase Activity', 'Placed Orders', f)
  if (!made) return null
  if (f.amount) Object.assign(made[0]!, { optionalFilters: ['Monetary Value'], monetaryOperator: f.amount.op, monetaryValue: String(f.amount.value) })
  // A customer has ordered before: "customers who haven't bought in 45 days" leaves out people who never did.
  const lapsed = f.negation && f.window && !f.count && !f.amount && /\bcustomers?\b/.test(f.match.input)
  return lapsed ? [{ category: 'Purchase Activity', field: 'Placed Orders' }, ...made] : made
}

function lifetime(f: Found): Partial<StoredCriterion>[] | null {
  const over = (op: string, value: number) => ({ category: 'Purchase Activity' as const, field: 'Lifetime Value', monetaryOperator: op, monetaryValue: String(value) })
  if (!f.amount) return null
  if (f.negation && !OPPOSITE[f.amount.op]) return null
  if (f.amount.op === 'Between') return [over('At Least', f.amount.value), over('At Most', f.amount.to!)]
  return [over(f.negation ? OPPOSITE[f.amount.op]! : f.amount.op, f.amount.value)]
}

/** The contact's own date: the same window, in the date field's words. */
function joined(f: Found): Partial<StoredCriterion>[] | null {
  const w = f.window ?? inThePast(30)
  const operator = w.recency === 'On' ? 'Is' : w.recency
  if (operator === 'Today') return f.negation ? null : [{ field: 'created_at', operator: 'In The Past', value: '1' }]
  if (f.negation) return operator === 'In The Past' ? [{ field: 'created_at', operator: 'More Than', value: w.value }] : null
  return [{ field: 'created_at', operator, value: w.value, valueTo: f.window?.valueTo ?? '' }]
}

const none = (category: 'Campaign Activity' | 'Purchase Activity', field: string, f: Found, days: number): Partial<StoredCriterion> =>
  ({ category, field, frequency: 'Nothing', ...recency(f.window ?? inThePast(days)) })

const unengaged = (f: Found) =>
  f.negation ? null : [none('Campaign Activity', 'Opened Emails', f, 120), none('Campaign Activity', 'Clicked Emails', f, 120)]

/** Only as said: these fields cannot be turned round. */
const asSaid = (patch: (f: Found) => Partial<StoredCriterion>) => (f: Found) => (f.negation ? null : [patch(f)])

const ENGAGEMENT_LEVEL: Record<string, string> = { most: 'Most Engaged', highly: 'Highly Engaged', lightly: 'Lightly Engaged' }
const RFM_GROUP: Record<string, string> = { champions: 'Champions', loyal: 'Loyal', potential: 'Potential Loyalist', at: 'At Risk', hibernating: 'Hibernating', lost: 'Lost' }

const PEOPLE = '(?:customers?|buyers?|shoppers?|subscribers?|contacts?|members?|purchasers?|spenders?)'

const BUYING: Subject = { pattern: /\b(?:purchas\w*|bought|buy\w*|orders?|ordered|ordering)\b/, takes: ['window', 'count', 'amount'], make: orders }
/** Money over a time is orders of that amount; money with no time is what they have spent in all. */
const SPENDING: Subject = { pattern: /\bspen[dt]\w*\b/, takes: ['window', 'count', 'amount'], make: (f) => (f.amount && !f.window ? lifetime(f) : orders(f)) }
const LIFETIME: Subject = { pattern: /\blifetime (?:value|spend)\b|\bltv\b|\btotal spend\b/, takes: ['amount'], make: lifetime }
const BEST: Subject = {
  pattern: new RegExp(`\\b(?:best|top|biggest|high[- ]?(?:value|spending)) ${PEOPLE}|\\b(?:big|high) spenders?\\b`),
  takes: ['amount'],
  make: (f) => lifetime({ ...f, amount: f.amount ?? { ...f, op: 'Greater Than', value: 500 } }),
}

const NEW: Subject = {
  pattern: /\bnew (?:subscribers?|contacts?|customers?|buyers?|shoppers?|sign-?ups?|members?|leads?)\b|\b(?:(?:just|recently|newly) )?(?:joined|signed up)\b|\bsubscribed(?= #)/,
  takes: ['window'],
  make: joined,
}

/** In this order: a longer phrase before a word inside it. */
const SUBJECTS: Subject[] = [
  LIFETIME,
  BEST,
  { pattern: new RegExp(`\\b(?:lapsed|lapsing|churn\\w*|win[- ]?back)(?: ${PEOPLE})?\\b|\\bstopped (?:buying|ordering|purchasing|shopping)\\b|\\b(?:went|gone) quiet\\b`), takes: ['window'],
    make: (f) => (f.negation ? null : [{ category: 'Purchase Activity', field: 'Placed Orders' }, none('Purchase Activity', 'Placed Orders', f, 90)]) },
  { pattern: new RegExp(`\\b(?:repeat|returning|frequent) ${PEOPLE}`), takes: ['window', 'count'],
    make: (f) => (f.negation ? null : activity('Purchase Activity', 'Placed Orders', { ...f, count: f.count ?? { ...f, op: 'At Least', value: 2 } })) },
  { pattern: /\bfirst[- ]time (?:customers?|buyers?|shoppers?|purchasers?)\b/, takes: ['window'],
    make: (f) => (f.negation ? null : activity('Purchase Activity', 'Placed Orders', { ...f, count: { ...f, op: 'Equal To', value: 1 } })) },
  NEW,
  { pattern: /\b(?:(?:received?|got|sent) )?(?:an? |any )?coupons?\b/, takes: ['window', 'count'], make: (f) => activity('Purchase Activity', 'Received Coupon', f) },
  { pattern: /\babandon\w*(?: (?:an?|the|their))?(?: (?:shopping )?(?:carts?|baskets?|checkouts?))?\b|\b(?:cart|basket|checkout)s? (?:was |were )?abandon\w*\b/, takes: ['window'],
    make: (f) => (f.negation ? null : [{ category: 'Site Visits', field: 'Entered Funnel' }, none('Purchase Activity', 'Placed Orders', f, 7)]) },
  { pattern: /\b(?:inactive|dormant|disengaged)\b|\bno activity\b|\b(?:un|not )[- ]?engaged(?= #)/, takes: ['window'], make: unengaged },
  { pattern: /\b(?:un|not )[- ]?engaged\b/, takes: [], make: asSaid(() => ({ field: 'Engagement Level', operator: 'Not Engaged' })) },
  { pattern: /\b(most|highly|lightly)[- ]?engaged\b/, takes: [], make: asSaid((f) => ({ field: 'Engagement Level', operator: ENGAGEMENT_LEVEL[f.match[1]!]! })) },
  { pattern: new RegExp(`\\bengaged\\b|\\bactive (?=${PEOPLE})`), takes: ['window'],
    make: (f) => (f.negation ? (f.window ? unengaged({ ...f, negation: undefined }) : [{ field: 'Engagement Level', operator: 'Not Engaged' }])
      : f.window ? activity('Campaign Activity', 'Opened Emails', f) : [{ field: 'Engagement Level', operator: 'Engaged' }]) },
  { pattern: /\bvips?\b(?! (?:lists?|circle|club|tags?|tier)\b)/, takes: [], make: asSaid(() => ({ field: 'RFM Group', operator: 'Champions' })) },
  { pattern: /\b(?:champions|loyal (?:customers?|buyers?|shoppers?|members?)|potential loyalists?|at[- ]risk|hibernating|lost customers)\b/, takes: [],
    make: asSaid((f) => ({ field: 'RFM Group', operator: RFM_GROUP[/^\w+/.exec(f.match[0])![0]]! })) },
  { pattern: /(?:\bdomain(?: name)?(?: is| of| =|:)? @?|@)([a-z0-9-]+(?:\.[a-z0-9-]+)+)\b|\b(gmail|yahoo|hotmail|outlook|aol|icloud)(?:\.com)?(?: (?:e-?mail )?(?:address(?:es)?|accounts?|domains?|users?))?\b/, takes: [],
    make: (f) => [{ field: 'domain name', operator: f.negation ? 'Does Not Equal' : 'Equals', value: f.match[1] ?? `${f.match[2]}.com` }] },
  { pattern: /\bclick\w*/, takes: ['window', 'count'], make: (f) => activity('Campaign Activity', sms(f) ? 'Clicked SMS' : 'Clicked Emails', f) },
  { pattern: /\bopen(?:ed|s|ing|ers?)?\b(?! (?:orders?|tickets?|carts?)\b)/, takes: ['window', 'count'],
    make: (f) => (sms(f) && !email(f) ? null : activity('Campaign Activity', 'Opened Emails', f)) },
  { pattern: /\brepl(?:y|ied|ies)\b/, takes: ['window', 'count'], make: (f) => (email(f) && !sms(f) ? null : activity('Campaign Activity', 'Replied SMS', f)) },
  { pattern: /\b(?:receiv\w*|deliver\w*)/, takes: ['window', 'count'],
    make: (f) => (sms(f) ? activity('Campaign Activity', 'Delivered SMS', f) : email(f) ? activity('Campaign Activity', 'Received Emails', f) : null) },
  { pattern: /\bsent\b/, takes: ['window', 'count'],
    make: (f) => (sms(f) ? activity('Campaign Activity', 'Was Sent SMS', f) : email(f) ? activity('Campaign Activity', 'Was Sent Emails', f) : null) },
  SPENDING,
  BUYING,
  { pattern: /\bvisit\w*/, takes: [], make: asSaid(() => ({ category: 'Site Visits', field: 'Visited Site' })) },
]

// ── The words between ────────────────────────────────────────────────────────

const NEGATION = /\b(?:(?:have|has|did|do|does|is|are|was|were)(?: not|n't)|(?:have|has|did|do|does|is|are|was|were)nt|not|no|never|without)\b/g
const SEPARATOR = /\b(?:and|or|but|then|while|plus|who|whom|that|whose|which)\b|[,;.&](?=\s|$)/g

/** Words that carry no condition of their own: not worth naming when they are left over. */
const FILLER = new Set(`a an the of in on at to for from by with into my our your their his her its this these those all any every each some one ones
  is are was were be been being am have has had having do does did i we you they them it me us there i'd i've we've who've they've that've who's that's
  please can could would will want need like get find show give make build create
  contact contacts customer customers subscriber subscribers people folks person shopper shoppers buyer buyers member members user users recipient recipients
  lead leads everyone everybody anyone anybody someone somebody segment segments audience audiences cohort cohorts group groups
  subscribed placed made done got ever also both either as well own already still currently only just whose during within over since time times rule`.split(/\s+/))
/** What an email is opened, clicked or received as, beside a condition on it. */
const MESSAGE_WORDS = new Set(['email', 'emails', 'e-mail', 'e-mails', 'sms', 'text', 'texts', 'message', 'messages', 'link', 'links', 'campaign', 'campaigns', 'newsletter', 'newsletters'])
const PURCHASE_WORDS = new Set(['order', 'orders', 'purchase', 'purchases', 'item', 'items', 'product', 'products', 'something', 'anything', 'total', 'dollars'])
const VISIT_WORDS = new Set(['site', 'website', 'store', 'shop', 'online'])

const gap = (a: Span, b: Span) => (a.end <= b.start ? b.start - a.end : a.start - b.end)

// ── Reading ──────────────────────────────────────────────────────────────────

export function readDescription(text: string, today: Date = new Date()): Reading {
  const said = text.replace(/[’‘]/g, "'").replace(/–/g, '-').replace(/>=/g, ' at least ').replace(/<=/g, ' at most ').replace(/>/g, ' over ').replace(/</g, ' under ')
    // "2 grand", "1.5 thousand dollars": $2k.
    .replace(/\$?\s?\b(\d[\d,]*(?:\.\d+)?|a) (?:grand|thousand (?:dollars|bucks|usd))\b/gi, (_, n: string) => ` $${/^a$/i.test(n) ? 1 : n}k`)
    .replace(/\s+/g, ' ').trim()
  /** What is still to be read: a part that has been read is blanked with #, so its words are not read twice. */
  let rest = said.toLowerCase()
  if (rest.length !== said.length) rest = said.replace(/[A-Z]/g, (letter) => letter.toLowerCase())
  const t = rest
  const taken: Span[] = []
  const take = (span: Span) => {
    taken.push(span)
    rest = rest.slice(0, span.start) + '#'.repeat(span.end - span.start) + rest.slice(span.end)
  }
  const all = <T extends Span>(pattern: string, read: (match: RegExpExecArray, span: Span) => T): T[] => {
    const out: T[] = []
    for (const match of [...rest.matchAll(new RegExp(pattern, 'g'))]) {
      const span = { start: match.index, end: match.index + match[0].length }
      out.push(read(match as RegExpExecArray, span))
      take(span)
    }
    return out
  }

  // Money first, so its number is not read as a count; then windows, for the same reason.
  const amounts: Compared[] = [
    ...all(`\\b(?:between|from) ${MONEY} (?:and|to) ${MONEY}`, (m, span) => between(span, amountOf(m[1]!), amountOf(m[2]!))),
    ...all(`(?:\\b${COMPARATOR} )?${MONEY}(\\s?\\+| or more\\b| or less\\b)?`, (m, span) => ({
      ...span, op: m[3] ? (m[3].includes('less') ? 'At Most' : 'At Least') : comparatorFor(m[1] ?? 'over'), value: amountOf(m[2]!),
    })),
  ]
  const windows = windowsIn(rest, today)
  windows.forEach(take)
  const counts: Compared[] = [
    ...all(`\\b(?:between|from) ${NUMBER} (?:and|to) ${NUMBER}`, (m, span) => between(span, numberOf(m[1]!), numberOf(m[2]!))),
    ...all(`\\b(\\d+) ?(?:-|to) ?(\\d+)(?= (?:[a-z-]+ )?${NOUN}\\b)`, (m, span) => between(span, Number(m[1]), Number(m[2]))),
    ...all(`\\b${NUMBER} ?(?:\\+|or more\\b)`, (m, span) => ({ ...span, op: 'At Least', value: numberOf(m[1]!) })),
    ...all(`\\b${NUMBER} or (?:less|fewer)\\b`, (m, span) => ({ ...span, op: 'At Most', value: numberOf(m[1]!) })),
    ...all(`\\b${COMPARATOR} ${NUMBER}(?: times?\\b)?`, (m, span) => ({ ...span, op: comparatorFor(m[1]!), value: numberOf(m[2]!) })),
    ...all(`\\b${NUMBER}(?= (?:[a-z-]+ )?${NOUN}\\b)`, (m, span) => ({ ...span, op: 'Equal To', value: numberOf(m[1]!) })),
    ...all(`\\bmultiple(?= ${NOUN}\\b)`, (_, span) => ({ ...span, op: 'At Least', value: 2 })),
    ...all('\\btwice\\b', (_, span) => ({ ...span, op: 'Equal To', value: 2 })),
    // "only bought once" is exactly once; "bought once" is at least that.
    ...all('\\bonce\\b', (_, span) => ({ ...span, op: /\b(?:only|just)\b/.test(rest) ? 'Equal To' : 'At Least', value: 1 })),
  ]

  // Where one condition ends and the next begins. A comma is the "or" or "and" its list ends with.
  const cuts = [...rest.matchAll(SEPARATOR)].map((m) => ({ start: m.index, end: m.index + m[0].length, word: m[0] }))
  const joins = cuts.map((cut, i) => (cut.word === ',' ? cuts.slice(i).find((next) => next.word !== ',')?.word ?? 'and' : cut.word))
  const relative = (i: number) => /^(?:who|whom|that|whose|which)$/.test(cuts[i]!.word)
  const clauseOf = (span: Span) => cuts.filter((cut) => cut.end <= span.start).length

  let found: Found[] = []
  const used: Span[] = []
  for (const subject of SUBJECTS) {
    for (const match of [...rest.matchAll(new RegExp(subject.pattern, 'g'))] as RegExpExecArray[]) {
      const span = { start: match.index, end: match.index + match[0].length }
      const clause = clauseOf(span)
      take(span)
      // "purchased 3 orders", "spent on orders": one thing said twice.
      const twin = found.some((f) => f.clause === clause && (f.subject === subject || (f.subject === SPENDING && subject === BUYING)))
      if (twin) used.push(span)
      else found.push({ ...span, subject, match, clause, said: t.slice(cuts[clause - 1]?.end ?? 0, cuts[clause]?.start) })
    }
  }
  const inOrder = () => found.sort((a, b) => a.start - b.start)
  inOrder()

  // ── Each condition takes what is nearest to it in its own clause ──
  const nearest = (span: Span, able: (f: Found) => boolean) =>
    found.filter((f) => f.clause === clauseOf(span) && able(f)).sort((a, b) => gap(a, span) - gap(b, span))[0]

  for (const amount of amounts) {
    const holder = nearest(amount, (f) => f.subject.takes.includes('amount') && !f.amount)
    if (holder) holder.amount = amount
    // An amount with nothing it is of is what they have spent in all.
    else if (!found.some((f) => f.clause === clauseOf(amount) && f.amount)) {
      found.push({ start: amount.start, end: amount.start, subject: LIFETIME, match: /^/.exec(t)!, clause: clauseOf(amount), said: '', amount })
    }
  }
  inOrder()
  for (const count of counts) {
    const isAmount = !/times?\b|^ (?:[a-z-]+ )?(?:orders?|purchases?|times?)\b/.test(t.slice(count.start, count.end) + t.slice(count.end).slice(0, 24))
    const holder = nearest(count, (f) => (f.subject.takes.includes('count') && !f.count) || (f.subject === LIFETIME && !f.amount))
    if (!holder) continue
    // "spent over 500", "lifetime value between 100 and 500"
    if (holder.subject === LIFETIME || (holder.subject === SPENDING && isAmount && !holder.amount)) holder.amount = count
    else holder.count = count
  }

  const negations = [...rest.matchAll(NEGATION)].map((m) => ({ start: m.index, end: m.index + m[0].length }))
  for (const f of found) {
    // "have not clicked or opened" is about both; "have not opened but bought" is not.
    f.negation = negations.filter((n) => n.end <= f.start && !cuts.some((cut, i) => cut.start >= n.end && cut.end <= f.start && joins[i] !== 'or')).pop()
  }

  const sayable = windows.filter((w) => w.recency)
  const free = new Set(sayable)
  for (const w of sayable) {
    const able = (f: Found) => f.subject.takes.includes('window') && !f.window
    const holder = nearest(w, (f) => able(f) && f.end <= w.start) ?? nearest(w, able)
    if (holder) {
      holder.window = w
      free.delete(w)
      continue
    }
    // "bought in the last year but not in the last 90 days": the same thing, not done since.
    const negation = negations.find((n) => clauseOf(n) === clauseOf(w))
    const before = found.filter((f) => f.clause < clauseOf(w)).pop()
    if (negation && before?.subject.takes.includes('window') && !before.negation && !found.some((f) => f.clause === clauseOf(w))) {
      found.push({ ...before, start: w.start, end: w.start, clause: clauseOf(w), negation, window: w, count: undefined, amount: undefined })
      free.delete(w)
      inOrder()
    }
  }
  // "clicked 3 emails and ordered twice in the last 60 days": a time at the end is for both, one at the start for all.
  const [first] = found
  const leading = first && sayable.find((w) => w.end <= first.start)
  for (const f of found) {
    if (f.window || !f.subject.takes.includes('window') || (f.subject === SPENDING && f.amount)) continue
    for (let i = f.clause; i < cuts.length && !relative(i) && !f.window; i++) {
      f.window = [...free].find((w) => clauseOf(w) === i + 1) ?? found.find((o) => o.clause === i + 1 && o.window && o.start !== o.window.start)?.window
    }
    f.window ??= leading
  }
  for (const f of found) {
    // "new subscribers who joined in the last week", "abandoned a cart and haven't bought in 3 days": one time, said once.
    if (!f.window && f.subject.takes.length === 1 && f.subject.takes[0] === 'window') {
      f.window = found.find((o) => o.window && (o.subject === f.subject || (o.subject === BUYING && o.negation && f.subject !== NEW)))?.window
    }
    // An order filter compares with one amount, so a range stays unused there.
    if (f.amount?.op === 'Between' && (f.subject === BUYING || (f.subject === SPENDING && f.window))) f.amount = undefined
  }

  // ── The criteria, and how they join ──
  let kept = found.map((f) => {
    // "big spenders who spent over $1,000" is one condition.
    const said = f.subject === BEST && !f.amount && found.some((o) => o !== f && o.amount)
    return { f, criteria: said ? [] : f.subject.make(f) }
  }).filter((k): k is { f: Found; criteria: Partial<StoredCriterion>[] } => k.criteria !== null)

  const orBefore = (i: number): number => {
    const [a, b] = [kept[i - 1]?.f, kept[i]!.f]
    if (!a || (a.negation && a.negation === b.negation)) return -1
    return cuts.findIndex((cut, at) => cut.start >= a.end && cut.end <= b.start && joins[at] === 'or')
  }
  const ors = kept.map((_, i) => orBefore(i))
  let connector: StoredRule['connector'] = 'AND'
  const named = new Set<number>()
  if (ors.some((at) => at >= 0)) {
    // One rule joins its criteria one way. With both ways in one sentence, the "or" part is named instead.
    if (kept.every((k, i) => k.criteria.length === 1 && (i === 0 || ors[i]! >= 0))) connector = 'OR'
    else {
      ors.forEach((at) => named.add(at))
      kept = kept.filter((_, i) => ors[i]! < 0)
    }
  }
  for (const { f } of kept) for (const span of [f, f.negation, f.window, f.count, f.amount]) if (span) used.push(span)

  let criteria = kept.flatMap((k) => k.criteria).map((patch) => ({ ...blankCriterion(), ...patch }))
  criteria = criteria.filter((c, i) => criteria.findIndex((o) => JSON.stringify(o) === JSON.stringify(c)) === i)
  // "buyers who ordered twice": the first says nothing the second does not.
  const plain = (c: StoredCriterion) => c.frequency === 'At Least Once' && c.recency === 'At Anytime' && c.optionalFilters.length === 0 && c.field !== 'Lifetime Value'
  if (connector === 'AND') {
    criteria = criteria.filter((c) => c.category === 'Contact Attributes' || !plain(c) || !criteria.some((o) => o.field === c.field && !plain(o) && o.frequency !== 'Nothing'))
  }

  // ── What is left ──
  const fields = new Set(criteria.map((c) => c.category))
  const filler = (word: string) => FILLER.has(word) || (fields.has('Campaign Activity') && MESSAGE_WORDS.has(word))
    || (fields.has('Purchase Activity') && PURCHASE_WORDS.has(word)) || (fields.has('Site Visits') && VISIT_WORDS.has(word))
  const within = (span: Span, spans: Span[]) => spans.some((s) => span.start < s.end && span.end > s.start)
  const breaks = cuts.filter((_, i) => !named.has(i))
  const unused: string[] = []
  let run: (Span & { weak: boolean })[] = []
  const close = () => {
    while (run[0]?.weak) run.shift()
    while (run[run.length - 1]?.weak) run.pop()
    if (run.length) {
      const phrase = said.slice(run[0]!.start, run[run.length - 1]!.end)
      if (!unused.includes(phrase)) unused.push(phrase)
    }
    run = []
  }
  for (const match of said.matchAll(/[\p{L}\p{N}$€£@#%+][\p{L}\p{N}$€£@#%+'./-]*/gu)) {
    const word = match[0].replace(/[.'/-]+$/, '')
    const span = { start: match.index, end: match.index + word.length }
    if (breaks.some((cut) => run.length && cut.start >= run[run.length - 1]!.end && cut.end <= span.start)) close()
    if (within(span, used) || within(span, breaks)) close()
    // A part that was read but not used is named whole: "in the next 30 days", not "next 30 days".
    else run.push({ ...span, weak: filler(word.toLowerCase()) && !within(span, taken) })
  }
  close()
  return { rule: criteria.length ? { connector, criteria } : null, unused }
}
