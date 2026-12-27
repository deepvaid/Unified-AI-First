// "Move 10 Glide 350 from Florida to Texas", "take 3 off in Bondi, they are damaged", "add 20 to the Florida warehouse":
// how many units, of what, from where to where, and why. The product and the places are handed on as they were called:
// the first has to fit the catalogue, the others the shop's own locations. Pure — see tests/davinci/goods.test.ts.

import { productSaid, type ProductNamed } from './products.ts'
import { CORRECTS, COUNT, countOf, isShort, LATER, request } from './words.ts'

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
  /** Words that are not understood. `later`: they name a time to come, or a condition. */
  unclear?: string
  later?: true
  /** "Take 20 off the Glide 350": 20 units, or $20? */
  either?: true
  also?: string[]
}

/** `sure`: it can only be stock. Else it is when it names a product, or a place, of the shop. */
export interface StockRead { ask: StockAsk; sure: boolean }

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
const REASON_WORD = '(?:damaged|broken|faulty|defective|cracked|torn|scratched|smashed|dented|ruined|expired|lost|missing|stolen|returned)'
/** "Not damaged" gives none. */
const DENIED = new RegExp(`\\b(?:not|never|isn't|aren't|wasn't|weren't)(?: \\w+)? (?:${REASON_WORD}|delivered|received|counted|arrived)\\b`, 'gi')
export function reasonSaid(text: string): string | undefined {
  const t = text.replace(DENIED, ' ')
  return REASONS.find(([, words]) => words.test(t))?.[0]
}

/** What has a number and a place, and is no stock: "move 3 campaigns to the archive". */
const NOT_STOCK = /\b(?:orders?|parcels?|packages?|shipments?|campaigns?|journeys?|segments?|customers?|contacts?|subscribers?|people|users?|teammates?|emails?|messages?|tickets?|widgets?|charts?|dashboards?|reports?|coupons?|codes?|drafts?|carts?|lists?|folders?|tags?|collections?|categor(?:y|ies)|pages?|days?|weeks?|months?|hours?|minutes?|euros?|dollars?|percent|money|credits?|points|goals?|budgets?|plans?|accounts?|domains?|meetings?|sales|revenue|reviews?|photos?|pictures?|prices?|cart|wishlist|options?|variants?|sizes?|colou?rs?)\b/i
const NO_REQUEST = /^(?:how|why|what|when|where|which|who|should|shall|is|are|am|was|were|do|does|did|has|if|whether|don't|do not|never|not|stop|undo|explain|tell me|show me|remind|suppose)\b/i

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
      // "Move 5 brass bells from Bondi": where to is asked.
      ...(i ? [] : [{ says: made(`${verb} ${LEAD}(?:away |out )?from (?<from>.+)`) }]),
    ]
  }),
  { says: made(`${MOVE} (?:some )?(?:stock|inventory|products?)(?: (?:of|for) (?<p>.+))?`) },
  // "Move 10 Glide 350": where to is asked.
  { says: made(`${MOVE} (?:some |(?<n>${COUNT}) )(?:more |of )*(?:${UNIT}(?: |$))?(?:of )?(?<p>.+)?`) },
]

const OFF = '(?:take|remove|subtract|deduct|write|knock|scrap|bin|throw|dispose of|get rid of|pull)'
const ADD = "(?:add|put|book in|book|receive|check in|log|(?:we|i)(?:'ve| have)? (?:just )?(?:received|got|found)|received|restock)"

/** Why a move is made: it keeps no reason. */
const EXPLAINS = /^(?:because|since|as|so|due to|cause|cos|they|it|we|i|there|that|this|for the|for our)\b/i

/** A place, and what stands beside it: "Bondi, because they are sold out there", "SoHo as soon as they arrive". */
function besidePlace(said: string): { place: string; tail?: string } {
  const [, place, tail] = /^(.+?)(?: ?[,;(–—] ?| (?=(?:because|since|as|due to|so|but|if|when|once|unless|until|till|only|for (?:now|the|a|our)|tomorrow|tonight|later|next|this|on \w+day|by \w+day|i mean|i meant|no wait|wait)\b))(.+?)\)?$/i.exec(said) ?? []
  return tail ? { place: place!, tail } : { place: said.replace(/[ ,;]+$/, '') }
}

/** Splits off why, and the place, from what stands after the number: "Glide 350 off in Bondi, they are damaged". */
function pieces(text: string): { rest: string; at?: string; reason?: string; why?: string } {
  let rest = text
  let reason: string | undefined
  let why: string | undefined
  const said = /(?:[,;:(–—-]+ ?| (?:because(?: of)?|since|as|due to|for being|for|cause|cos|but|except) )(.+?)\)?$/i.exec(rest)
  if (said) {
    const known = reasonSaid(said[1]!)
    if (known || !/^(?: ?(?:in|at|from|to) )/i.test(said[1]!)) {
      // "Damaged, and 2 in SoHo", "2 were broken", "the delivery comes tomorrow": more than a reason.
      const more = LATER.test(said[1]!) || /\d|\b(?:but|except|also)\b/i.test(said[1]!.replace(/\b(?:all|both|the) \d+\b/gi, ''))
      reason = more ? undefined : known
      why = said[1]!
      rest = rest.slice(0, said.index).trim()
    }
  }
  const denied = new RegExp(`(?: ((?:(?:they|it|which|that) (?:are|is|were|was) |but )?(?:not|never) ${REASON_WORD}\\b.*))$`, 'i').exec(rest)
  if (denied) { why ??= denied[1]!; reason = undefined; rest = rest.slice(0, denied.index).trim() }
  const last = new RegExp(`(?:^| )(?:as |that (?:are|were|got) |(?:they|which) (?:are|were) )?(${REASON_WORD})$`, 'i').exec(rest)
  if (last) { reason ??= reasonSaid(last[1]!); rest = rest.slice(0, last.index).trim() }
  const before = new RegExp(`^(${REASON_WORD}) `, 'i').exec(rest)
  if (before) { reason ??= reasonSaid(before[1]!); rest = rest.slice(before[0].length) }
  rest = rest.replace(new RegExp(`(?:^| )(?:from|off|out of|of|in|to|into) (?:the |our |my )?(?:${STOCK}|shelf|shelves|books)(?= |$)`, 'gi'), ' ').replace(/\s+/g, ' ').trim()
  const place = /^(.*?)(?:^| )(?:in|at|from|to|into|inside) (.+)$/i.exec(rest)
  let at = place?.[2]?.trim()
  if (place) rest = place[1]!.trim()
  // "Add 20 to the brass bell in Bondi": the first is what they are added to.
  const [, what, where] = rest ? [] : /^(.+?) (?:in|at) (.+)$/i.exec(at ?? '') ?? []
  if (what) { rest = what; at = where }
  rest = rest.replace(/(?:^| )(?:off|out|away|back)$/i, '').replace(new RegExp(`^(?:(?:off|out|away|of|${UNIT})(?= |$) ?)+`, 'i'), '').replace(/^(?:the )?(?:stock|inventory) (?:of|for) /i, '').replace(/ (?:stock|inventory)$/i, '').trim()
  return { rest, ...(at ? { at } : {}), ...(reason ? { reason } : {}), ...(why && !reason ? { why } : {}) }
}

/** "10 brass bells, 5 helmets and 2 gloves": the first is done now, the others are offered next. */
const severalIn = (phrase: string): string[] => phrase.split(new RegExp(`(?:,? (?:and|&|plus) |, )(?=${COUNT} \\S)`, 'i'))
function withMore(ask: StockAsk, more: string[], back: (part: string) => string): StockAsk {
  if (!more.length) return ask
  return { ...ask, also: more.map((part) => {
    const [, n, name] = new RegExp(`^(${COUNT}) (.+)$`, 'i').exec(part)!
    return stockSaid({ ...ask, units: countOf(n) }, back(name!).replace(/[“”]/g, ''))
  }) }
}
/** What stands beside the place of a move: put right with it, asked about, or a reason, which a move does not keep. */
function besideMove(ask: StockAsk, tail: string): StockAsk {
  const instead = CORRECTS.test(tail) ? tail.replace(CORRECTS, '') : ''
  const right = instead && (stockChanged(instead, ask) ?? (isShort(instead, 4) && !/\d/.test(instead) ? { ...ask, [ask.to ? 'to' : 'from']: instead } : null))
  if (right) return right
  // "Move brass bells to Bondi, 10 of them".
  const units = ask.units === null ? unitsAnswered(tail) : null
  if (units !== null) return { ...ask, units }
  const later = LATER.test(tail)
  return !later && EXPLAINS.test(tail) && !/\d|\b(?:but|except|only|not)\b/i.test(tail) ? ask : { ...ask, unclear: tail, ...(later ? { later: true as const } : {}) }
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
    const [start, end] = [from ? besidePlace(from) : undefined, to ? besidePlace(to) : undefined]
    const tail = end?.tail ?? start?.tail
    const [first, ...more] = severalIn(phrase)
    const ask: StockAsk = {
      job: 'move-stock', product: productSaid(back(first!)), units: countOf(n),
      ...(start ? { from: unquoted(start.place) } : {}), ...(end ? { to: unquoted(end.place) } : {}),
    }
    return {
      ask: { ...withMore(tail ? besideMove(ask, back(tail)) : ask, more, back) },
      sure: !soft && (n !== undefined || !to || quoted || /\b(?:stock|units?)\b/i.test(t)),
    }
  }

  const change = (way: 'off' | 'add' | 'set', said: string, n: string | undefined, sure: boolean, given?: string): StockRead | null => {
    // "Take 128872 out" is of an order.
    if (Number(countOf(n)) >= 100_000) return null
    const { rest, at, reason, why } = pieces(said)
    if (!quoted && (NOT_STOCK.test(rest) || NOT_STOCK.test(at ?? ''))) return null
    const [first, ...more] = severalIn(rest)
    const known = reason ?? (why ? undefined : given)
    const ask: StockAsk = {
      job: 'change-stock', product: productSaid(back(first!)), units: countOf(n), way,
      ...(at ? { at: unquoted(at) } : {}), ...(known ? { reason: known } : {}), ...(why ? { unclear: back(why), ...(LATER.test(why) ? { later: true as const } : {}) } : {}),
    }
    return { ask: withMore(ask, more, back), sure }
  }
  const about = new RegExp(`\\b${STOCK}\\b`, 'i').test(t)

  // ── How many there are now ──
  let found = made(`(?:set|change|update|make|put|correct|adjust|fix) (?:the )?${STOCK}(?: levels?)?(?: (?:of|for|on) (?<p>.+?))?(?: from ${COUNT})? (?:to|at|=) (?<n>${COUNT})(?<tail>.*)`).exec(t)?.groups
    ?? made(`(?:set|change|update|make|put|correct|adjust|fix) (?<p>.+?)(?:'s?)? ${STOCK}(?: (?<in>(?:in|at) .+?))?(?: from ${COUNT})? (?:to|at|=) (?<n>${COUNT})(?<tail>.*)`).exec(t)?.groups
  if (found) return change('set', `${found.p ?? ''} ${found.in ?? ''}${found.tail ?? ''}`.trim(), found.n, true)
  found = made(`(?:(?:we|i)(?:'ve| have)? (?:just )?)?count(?:ed)? (?<n>${COUNT}) (?<p>.+)`).exec(t)?.groups
  if (found) return change('set', found.p!, found.n, false, 'Recount')
  // "Increase the stock of the Glide 350 by 20 in Florida".
  const TURNS = '(?:(?<up>increase|raise|up|add to|top up)|(?<down>decrease|reduce|lower|cut|drop))'
  found = made(`${TURNS} (?:the )?${STOCK}(?: (?:of|for) (?<p>.+?))? (?:by|with) (?<n>${COUNT})(?<tail>.*)`).exec(t)?.groups
    ?? made(`${TURNS} (?<p>.+?)(?:'s?)? ${STOCK}(?: (?<in>(?:in|at) .+?))? (?:by|with) (?<n>${COUNT})(?<tail>.*)`).exec(t)?.groups
  if (found) return change(found.up ? 'add' : 'off', `${found.p ?? ''} ${found.in ?? ''}${found.tail ?? ''}`.trim(), found.n, true)
  // "Restock Bondi with 10 brass bells", "restock the brass bell with 10 units in Bondi".
  found = made(`(?:restock|top up) (?<p>.+?) (?:with|by) (?<n>${COUNT})(?<tail>.*)`).exec(t)?.groups
  if (found) {
    const what = new RegExp(`^ (?!(?:${UNIT}|more|in|at|because|today|now)(?: |$))\\S`, 'i').test(found.tail ?? '')
    return change('add', what ? `${found.tail!.trim()} in ${found.p}` : `${found.p}${found.tail ?? ''}`.trim(), found.n, true, 'Received shipment')
  }
  // "Lower the brass bells to 12 in Bondi": with a place it is stock, without one a price.
  found = made(`(?:set|change|update|make|put|correct|adjust|fix|raise|increase|lower|reduce|drop|cut|bring) (?<p>.+?) (?:up |down )?to (?<n>${COUNT}) (?<in>(?:in|at) (?!(?:the |my |our )?(?:(?:online|web) )?(?:stores?|shops?|web ?sites?|sites?)$).+)`).exec(t)?.groups
  if (found) return change('set', `${found.p} ${found.in}`, found.n, false)

  // ── Off, and on ──
  found = made(`${OFF} (?:off |out |away )?(?<n>${COUNT})(?: (?<rest>.+))?`).exec(t)?.groups
  // "Take 10 off" may be a discount, "take 3 off" may be three units: only with units, a product or a place.
  if (found) {
    const ask = change('off', found.rest ?? '', found.n, about || /\b(?:units?|pieces?)\b/i.test(t) || /^write\b|^off\b/i.test(found.rest ?? '') || /^write /i.test(t))
    // "Knock 20 off the Glide 350": of its stock, or of its price?
    const bare = ask && /^(?:take|knock|get|pull) /i.test(t) && /^off(?: of| on| from)? (?!the (?:stock|inventory|shelf|shelves)\b)/i.test(found.rest ?? '') && typeof ask.ask.units === 'number' && !ask.ask.at && !ask.ask.reason && !ask.ask.unclear && ask.ask.product
    return bare ? { ...ask, ask: { ...ask.ask, either: true } } : ask
  }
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
  if (ask.either && name !== null) return `Take ${ask.units} off ${what}`
  const unit = ask.units === 1 ? 'unit' : 'units'
  const of = name === null ? unit : `${unit} of ${what}`
  const many = ask.units === null ? 'some ' : count
  return ask.way === 'off' ? `Take ${many}${of} off the stock${at}${why}` : `Add ${many}${of} to the stock${at}${why}`
}

/** What a few words change of a move or a count: "12", "to SoHo", "they were stolen". Null when they change nothing of it. */
export function stockChanged(t: string, before: StockAsk): StockAsk | null {
  const said = t.replace(/^(?:(?:no|make it|make that|change it to|just|only|rather|actually)[ ,]+)+/i, '').replace(/ instead$/i, '')
  const units = unitsAnswered(said)
  if (units !== null) return { ...before, units }
  const [, word, place] = /^(to|into|from|in|at) (.+)$/i.exec(said) ?? []
  if (place) {
    if (before.job === 'change-stock') return /^(?:in|at|from)$/i.test(word!) ? { ...before, at: place } : null
    return /^from$/i.test(word!) ? { ...before, from: place } : { ...before, to: place }
  }
  const reason = before.job === 'change-stock' && isShort(said, 5) ? reasonSaid(said) : undefined
  return reason ? { ...before, reason } : null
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
  return new RegExp(`^${COUNT}$`, 'i').test(t) ? countOf(t) : null
}
