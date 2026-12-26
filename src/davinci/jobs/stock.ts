// "Move 10 Glide 350 from Florida to Texas", "take 3 off in Bondi, they are damaged", "add 20 to the Florida warehouse":
// how many units, of what, from where to where, and why. The product and the places are handed on as they were called:
// the first has to fit the catalogue, the others the shop's own locations. Pure — see tests/davinci/stock.test.ts.

import { productSaid, type ProductNamed } from './products.ts'
import { COUNTS, request } from './words.ts'

export interface StockAsk {
  job: 'move-stock' | 'change-stock'
  product: ProductNamed | null
  /** How many units; null when it was not said. */
  units: number | 'all' | null
  /** Taken off, added, or how many there are now. */
  way?: 'off' | 'add' | 'set'
  /** The places, as they were called. */
  from?: string
  to?: string
  at?: string
  /** One of the reasons the app keeps (src/commerce/stockAdjustment.ts). */
  reason?: string
  unclear?: string
  also?: string[]
}

/** `sure`: it can only be stock. Else it is when it names a product, or a place, of the shop. */
export interface StockRead { ask: StockAsk; sure: boolean }

const NAMED_COUNT = Object.keys(COUNTS).filter((word) => word !== 'a').join('|')
const COUNT = `(?:\\d+(?:,\\d{3})*(?![\\d.%-]|[a-z])|(?:a|one|two|three|half a) dozen|${NAMED_COUNT}|a couple|all(?: of)?(?: the| my| our)?|every|everything|half(?: of)?(?: the)?)`
const UNIT = '(?:units?|pieces?|pcs|items?)'
const STOCK = '(?:stock|inventory|count|stock count|stock level|on hand|quantity)'
const made = (pattern: string) => new RegExp(`^${pattern}$`, 'iu')

const REASONS: Array<[string, RegExp]> = [
  ['Damaged', /\b(?:damaged?|damages|broken|broke|breakage|faulty|defective|cracked|torn|scratched|smashed|dented|ruined|expired|unsellable|water ?logged)\b/i],
  ['Lost or stolen', /\b(?:lost|missing|stolen|stole|theft|shoplift\w*|shoplifters?|disappeared|vanished|gone)\b/i],
  ['Customer return', /\b(?:returned|returns?|brought back|sent back)\b/i],
  ['Received shipment', /\b(?:received|receive|deliver(?:y|ed)|shipment|arrived|supplier|came in|came|got in|new stock|restock(?:ed)?)\b/i],
  ['Recount', /\b(?:re-?count(?:ed)?|counted|count)\b/i],
  ['Correction', /\b(?:correction|correcting|mistake|error|typo|wrong|incorrect)\b/i],
]
export const reasonSaid = (text: string): string | undefined => REASONS.find(([, words]) => words.test(text))?.[0]
const REASON_WORD = '(?:damaged|broken|faulty|defective|cracked|torn|scratched|smashed|dented|ruined|expired|lost|missing|stolen|returned)'

/** What has a number and a place, and is no stock: "move 3 campaigns to the archive". */
const NOT_STOCK = /\b(?:orders?|parcels?|packages?|shipments?|campaigns?|journeys?|segments?|customers?|contacts?|subscribers?|people|users?|teammates?|emails?|messages?|tickets?|widgets?|charts?|dashboards?|reports?|coupons?|codes?|drafts?|carts?|lists?|folders?|tags?|collections?|categor(?:y|ies)|pages?|days?|weeks?|months?|hours?|minutes?|euros?|dollars?|percent|money|credits?|points|goals?|budgets?|plans?|accounts?|domains?|meetings?|sales|revenue|reviews?|photos?|pictures?|prices?|cart|wishlist|options?|variants?|sizes?|colou?rs?)\b/i
const NO_REQUEST = /^(?:how|why|what|when|where|which|who|should|shall|is|are|am|was|were|do|does|did|has|if|whether|don't|do not|never|not|stop|undo|explain|tell me|show me|remind|suppose)\b/i

const units = (said: string | undefined): number | 'all' | null => {
  if (!said) return null
  const t = said.toLowerCase().trim()
  if (/^(?:all|every)/.test(t)) return 'all'
  if (/^half a dozen$/.test(t)) return 6
  const dozen = /^(a|one|two|three) dozen$/.exec(t)?.[1]
  if (dozen) return COUNTS[dozen]! * 12
  if (t === 'a couple') return 2
  if (/^\d/.test(t)) return Number(t.replace(/,/g, ''))
  return COUNTS[t] ?? null
}

/** Quoted names stand still while a sentence is read: a name can have "from", a comma or a number in it. */
export function masked(text: string): { t: string; back: (part: string) => string } {
  const names: string[] = []
  const t = text.replace(/[“"]([^“”"]+)[”"]/g, (_, name: string) => `NAME${String.fromCharCode(64 + names.push(name))}NAME`)
  return { t, back: (part) => part.replace(/NAME([A-Z])NAME/g, (_, letter: string) => `“${names[letter.charCodeAt(0) - 65]}”`) }
}

const MOVE = '(?:move|transfer|shift|relocate|reallocate)'
/** Said of many things, and of stock when the product and the place are the shop's. */
const CARRY = '(?:send|ship|bring|take|put|get|drive)'
const LEAD = `(?:some )?(?:(?<n>${COUNT}) ?)?(?:more |of )*(?:${UNIT} )?(?:of )?(?:(?<p>.+?) )?`
const MOVES: Array<{ says: RegExp; soft?: true }> = [
  ...[MOVE, CARRY].flatMap((verb, i) => {
    const soft = i ? { soft: true as const } : {}
    return [
      { says: made(`${verb} ${LEAD}from (?<from>.+?) (?:over |back )?(?:to|into) (?<to>.+)`), ...soft },
      { says: made(`${verb} ${LEAD}(?:over |back )?(?:to|into) (?<to>.+?) from (?<from>.+)`), ...soft },
      { says: made(`${verb} ${LEAD}(?:over |back )?(?:to|into) (?<to>.+)`), ...soft },
    ]
  }),
  { says: made(`${MOVE} (?:some )?(?:stock|inventory|products?)(?: (?:of|for) (?<p>.+))?`) },
  // "Move 10 Glide 350": where to is asked.
  { says: made(`${MOVE} (?:some |(?<n>${COUNT}) )(?:more |of )*(?:${UNIT}(?: |$))?(?:of )?(?<p>.+)?`) },
]

const OFF = '(?:take|remove|subtract|deduct|write|knock|scrap|bin|throw|dispose of|get rid of|pull|count)'
const ADD = "(?:add|put|book in|book|receive|check in|log|(?:we|i)(?:'ve| have)? (?:just )?(?:received|got|found)|received|restock)"

/** Splits off why, and the place, from what stands after the number: "Glide 350 off in Bondi, they are damaged". */
function pieces(text: string): { rest: string; at?: string; reason?: string; why?: string } {
  let rest = text
  let reason: string | undefined
  let why: string | undefined
  const said = /(?:[,;:(–—-]+ ?| (?:because|since|as|due to|for being|for|cause|cos) )(.+?)\)?$/i.exec(rest)
  if (said) {
    const known = reasonSaid(said[1]!)
    if (known || !/^(?: ?(?:in|at|from|to) )/i.test(said[1]!)) {
      reason = known
      why = said[1]!
      rest = rest.slice(0, said.index).trim()
    }
  }
  const last = new RegExp(`(?:^| )(?:as |that (?:are|were|got) |(?:they|which) (?:are|were) )?(${REASON_WORD})$`, 'i').exec(rest)
  if (last) { reason ??= reasonSaid(last[1]!); rest = rest.slice(0, last.index).trim() }
  const before = new RegExp(`^(${REASON_WORD}) `, 'i').exec(rest)
  if (before) { reason ??= reasonSaid(before[1]!); rest = rest.slice(before[0].length) }
  rest = rest.replace(new RegExp(`(?:^| )(?:from|off|out of|of|in|to|into) (?:the |our |my )?${STOCK}(?= |$)`, 'gi'), ' ').replace(/\s+/g, ' ').trim()
  const place = /^(.*?)(?:^| )(?:in|at|from|to|into|inside) (.+)$/i.exec(rest)
  const at = place?.[2]?.trim()
  if (place) rest = place[1]!.trim()
  rest = rest.replace(/^(?:off|out|away|of)(?: of)?(?= |$)/i, '').replace(/(?:^| )(?:off|out|away|back)$/i, '').replace(new RegExp(`^${UNIT}(?: of)?(?= |$)`, 'i'), '').replace(/^(?:the )?(?:stock|inventory) (?:of|for) /i, '').trim()
  return { rest, ...(at ? { at } : {}), ...(reason ? { reason } : {}), ...(why && !reason ? { why } : {}) }
}

/** What a sentence says of stock; null when it is about something else. */
export function stockAsked(text: string): StockRead | null {
  const { t, back } = masked(request(text))
  if (NO_REQUEST.test(t)) return null
  const quoted = /NAME[A-Z]NAME/.test(t)
  const unquoted = (part: string) => back(part).replace(/[“”]/g, '')

  // ── From one place to another ──
  for (const { says, soft } of MOVES) {
    const found = says.exec(t)?.groups
    if (!found) continue
    const { from, to, n } = found
    const phrase = (found.p ?? '').trim()
    if ([phrase, from, to].some((part) => part && !quoted && NOT_STOCK.test(part)) || /^(?:me|us|him|her|you|people)$/i.test(phrase) || (/^(?:it|this|that)$/i.test(phrase) && !n && !from)) return null
    // "Take 3 Glide 350 from Bondi to repair": a place, or it is not this.
    const why = to ? /^(.+?)(?:,| because| since| as) (.+)$/i.exec(to) : null
    const place = why ? why[1]! : to
    return {
      ask: {
        job: 'move-stock', product: productSaid(back(phrase)), units: units(n),
        ...(from ? { from: unquoted(from) } : {}), ...(place ? { to: unquoted(place) } : {}),
      },
      sure: !soft && (n !== undefined || !to || quoted || /\b(?:stock|units?)\b/i.test(t)),
    }
  }

  const change = (way: 'off' | 'add' | 'set', said: string, n: string | undefined, sure: boolean, given?: string): StockRead | null => {
    // "Take 128872 out" is of an order.
    if (Number(units(n)) >= 100_000) return null
    const { rest, at, reason, why } = pieces(said)
    if (!quoted && (NOT_STOCK.test(rest) || NOT_STOCK.test(at ?? ''))) return null
    const because = given ?? reason
    return {
      ask: {
        job: 'change-stock', product: productSaid(back(rest)), units: units(n), way,
        ...(at ? { at: unquoted(at) } : {}), ...(because ? { reason: because } : {}), ...(why ? { unclear: back(why) } : {}),
      },
      sure,
    }
  }
  const about = new RegExp(`\\b${STOCK}\\b`, 'i').test(t)

  // ── How many there are now ──
  let found = made(`(?:set|change|update|make|put|correct|adjust|fix) (?:the )?${STOCK}(?: levels?)?(?: (?:of|for|on) (?<p>.+?))? (?:to|at|=) (?<n>${COUNT})(?<tail>.*)`).exec(t)?.groups
    ?? made(`(?:set|change|update|make|put|correct|adjust|fix) (?<p>.+?)(?:'s?)? ${STOCK}(?: (?<in>(?:in|at) .+?))? (?:to|at|=) (?<n>${COUNT})(?<tail>.*)`).exec(t)?.groups
  if (found) return change('set', `${found.p ?? ''} ${found.in ?? ''}${found.tail ?? ''}`.trim(), found.n, true)
  found = made(`(?:we|i)(?:'ve| have)? (?:just )?counted (?<n>${COUNT}) (?<p>.+)`).exec(t)?.groups
  if (found) return change('set', found.p!, found.n, false, 'Recount')
  // "Increase the stock of the Glide 350 by 20 in Florida".
  found = made(`(?:(?<up>increase|raise|up|add to|top up)|(?<down>decrease|reduce|lower|cut|drop)) (?:the )?${STOCK}(?: (?:of|for) (?<p>.+?))? (?:by|with) (?<n>${COUNT})(?<tail>.*)`).exec(t)?.groups
  if (found) return change(found.up ? 'add' : 'off', `${found.p ?? ''}${found.tail ?? ''}`.trim(), found.n, true)
  found = made(`restock (?<p>.+?) (?:with|by) (?<n>${COUNT})(?<tail>.*)`).exec(t)?.groups
  if (found) return change('add', `${found.p}${found.tail ?? ''}`.trim(), found.n, true, 'Received shipment')

  // ── Off, and on ──
  found = made(`${OFF} (?:off |out |away )?(?<n>${COUNT})(?: (?<rest>.+))?`).exec(t)?.groups
  // "Take 10 off" may be a discount, "take 3 off" may be three units: only with units, a product or a place.
  if (found) return change('off', found.rest ?? '', found.n, about || /\b(?:units?|pieces?)\b/i.test(t) || /^write\b|^off\b/i.test(found.rest ?? '') || /^write /i.test(t))
  found = made(`${ADD} (?<n>${COUNT})(?: more)?(?: (?<rest>.+))?`).exec(t)?.groups
  if (found) return change('add', found.rest ?? '', found.n, about || /\bwarehouse\b/i.test(t), /\b(?:receiv|got|book|check in|restock)/i.test(t) ? 'Received shipment' : /\bfound\b/i.test(t) ? 'Recount' : undefined)
  // "3 Glide 350 at Bondi are damaged", "20 Glide 350 arrived in Florida".
  found = made(`(?<n>${COUNT}) (?<p>.+?) (?:(?:are|is|were|was|got|have been|has been|went) )?(?<why>${REASON_WORD}|arrived|came in|were delivered|delivered|received)(?<tail>(?: (?:in|at) .+)?)`).exec(t)?.groups
  if (found) return change(/arrived|came|deliver|received|returned/i.test(found.why!) ? 'add' : 'off', `${found.p}${found.tail ?? ''}`, found.n, false, reasonSaid(found.why!))
  found = made(`(?:we|i)(?:'ve| have)? (?:just )?(?<why>lost|broke|damaged) (?<n>${COUNT}) (?<p>.+)`).exec(t)?.groups
  if (found) return change('off', found.p!, found.n, false, reasonSaid(found.why!))
  if (/^(?:adjust|correct|change|update|fix) (?:the )?(?:stock|inventory)(?: levels?)?(?: (?:of|for|on) (?<p>.+))?$/i.test(t)) return change('set', /(?:of|for|on) (.+)$/i.exec(t)?.[1] ?? '', undefined, true)
  return null
}

/** The request in the words stockAsked reads. */
export function stockSaid(ask: Omit<StockAsk, 'job' | 'product'>, name: string | null): string {
  const count = ask.units === null ? (name === null ? '' : 'some units of ') : ask.units === 'all' ? 'all ' : `${ask.units} `
  const what = name === null ? (ask.units === null ? 'stock' : 'units') : `“${name}”`
  if (!ask.way) return `Move ${count}${what}${ask.from ? ` from “${ask.from}”` : ''}${ask.to ? ` to “${ask.to}”` : ''}`
  const at = ask.at ? ` in “${ask.at}”` : ''
  const why = ask.reason ? `, ${ask.reason.toLowerCase()}` : ''
  if (ask.way === 'set') return ask.units === null ? `Adjust the stock of ${name === null ? 'a product' : what}` : `Set the stock of ${name === null ? 'a product' : what}${at} to ${ask.units}${why}`
  const unit = ask.units === 1 ? 'unit' : 'units'
  const of = name === null ? unit : `${unit} of ${what}`
  const many = ask.units === null ? 'some ' : count
  return ask.way === 'off' ? `Take ${many}${of} off the stock${at}${why}` : `Add ${many}${of} to the stock${at}${why}`
}

// ── Places ───────────────────────────────────────────────────────────────────

/** Where stock is kept. `address` and `kind` as src/commerce/stockLocations.ts has them, when it does. */
export interface StockPlace { id: string; name: string; address?: string; kind?: string }

/** What a region is called in full: "Texas" for the hub whose address says TX. */
const REGIONS: Record<string, string> = {
  tx: 'texas', fl: 'florida', ca: 'california', ny: 'new york', nsw: 'new south wales', vic: 'victoria', bc: 'british columbia canada',
  wa: 'washington', or: 'oregon', oh: 'ohio', il: 'illinois', nj: 'new jersey', ga: 'georgia', co: 'colorado', az: 'arizona', nv: 'nevada', ma: 'massachusetts', pa: 'pennsylvania',
}
const inWords = (text: string): string[] => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').split(/[^\p{L}\p{N}]+/u).filter(Boolean)
const FILLS = /^(?:the|our|my|a|an|in|at|of|to|from|location|branch|site|one|and)$/
const KIND: Record<string, RegExp> = { store: /^(?:store|shop|outlet)s?$/, warehouse: /^(?:warehouse|depot|hub|node)s?$/ }

/** The places a phrase fits: every word of it is in the place's name, its address, or says what kind of place it is. */
export function placesCalled(said: string, places: readonly StockPlace[]): StockPlace[] {
  const words = inWords(said).filter((word) => !FILLS.test(word))
  if (!words.length) return []
  const exact = places.filter((place) => inWords(place.name).join(' ') === inWords(said).join(' '))
  if (exact.length) return exact
  return places.filter((place) => {
    const own = new Set(inWords(`${place.name} ${place.address ?? ''}`))
    // The region stands at the end of the name or before the postcode: "Main Warehouse - FL", "Orlando FL 32805".
    for (const word of [...own]) for (const full of REGIONS[word]?.split(' ') ?? []) own.add(full)
    const kind = place.kind ?? (/warehouse/i.test(place.name) ? 'warehouse' : '')
    return words.every((word) => own.has(word) || !!KIND[kind]?.test(word))
  })
}

/** The answer to "How many?". */
export const unitsAnswered = (answer: string): number | 'all' | null => {
  const t = request(answer).replace(/^(?:just|only|make it|make that|about|move|take|add|it's) /i, '').replace(new RegExp(` ${UNIT}$`, 'i'), '').replace(/ of (?:them|it)$/i, '')
  return new RegExp(`^${COUNT}$`, 'i').test(t) ? units(t) : null
}
