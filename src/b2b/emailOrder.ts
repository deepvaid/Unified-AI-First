// An order somebody emailed, read into one that staff can check. Pure rules, so the same email always reads the same
// (`npm run test:b2b`). In the product Da Vinci does the reading; what it hands over, and what staff see, is this.
//
// Every line says what in the email it came from and whether it is sure. What is not sure is a question with its
// answers ready, never a guess put into an order.

import { emailKey } from './accounts.ts'
import type { TradeBuyer } from './accounts.ts'
import type { Company } from './companies.ts'
import { plainCode } from './orderList.ts'
import type { ListRow } from './orderList.ts'

export interface EmailedOrder { id: string; from: { name: string; email: string }; at: string; subject: string; body: string }
export interface ReadLine<R extends ListRow = ListRow> {
  /** The words of the email it was read from. */
  from: string
  qty: number | null
  row?: R
  options: R[]
}
export interface ReadOrder<R extends ListRow = ListRow> {
  /** Who it is from, by the address it was sent from. */
  buyer?: TradeBuyer
  company?: Company
  /** Where it goes, when the email names one of the business's locations. */
  shipTo?: Company
  poNumber: string
  lines: ReadLine<R>[]
}

const WORDS: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, dozen: 12, twenty: 20 }
const FILLER = new Set('please send us we need can you could would like to order also and plus the of for some more our usual sets set pairs pair boxes box pcs pieces units bottles bottle with in on low inch inches them these asap x thanks'.split(' '))
const stem = (word: string): string => word.replace(/(?<=..[^s])s$/, '')
const tokens = (text: string): string[] => text.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(Boolean).map(stem)

/** The pieces of an email that ask for something: a line, or a part of a sentence with its own number. */
function asks(body: string): { from: string; qty: number; words: string[] }[] {
  const pieces = body.split(/\r?\n/).flatMap((line) => line.split(/(?<=[.!?])\s+|,\s*|\s+(?:and|plus)\s+/i)).map((piece) => piece.trim().replace(/^[-•*]\s*/, '')).filter(Boolean)
  const found: { from: string; qty: number; words: string[] }[] = []
  let before = ''
  for (const piece of pieces) {
    const plain = piece.toLowerCase().replace(/\ba dozen\b/, '12').replace(/\b(po|purchase order)\b.*$/, '')
    const words = plain.replace(/[^a-z0-9 -]+/g, ' ').split(/\s+/).filter(Boolean)
    const at = words.findIndex((word, index) => /^\d+$/.test(word) || (word in WORDS && index < words.length - 1 && !['a', 'an'].includes(word)))
    if (at < 0) { before = piece; continue }
    const qty = Number(words[at]) || WORDS[words[at]!]!
    let rest = words.filter((_, index) => index !== at).map(stem).filter((word) => !FILLER.has(word))
    let from = piece
    // "We’re low on front pads, can you send 8 sets": the product is in the words before.
    if (!rest.length && before) { rest = tokens(before).filter((word) => !FILLER.has(word)); from = `${before}, ${piece}` }
    if (rest.length) found.push({ from, qty, words: rest })
    before = piece
  }
  return found
}

/** Reads the products, the PO number and the address; `buyers` and `companies` are the store's. */
export function readEmailedOrder<R extends ListRow>(email: EmailedOrder, rows: readonly R[], buyers: readonly TradeBuyer[], companies: readonly Company[]): ReadOrder<R> {
  const buyer = buyers.find((one) => emailKey(one.email) === emailKey(email.from.email))
  const business = buyer && (buyer.company.parentId ?? buyer.companyId)
  const places = companies.filter((one) => one.id === business || one.parentId === business)
  const text = `${email.subject}\n${email.body}`
  const shipTo = places.find((one) => one.parentId && new RegExp(`\\b${one.address.city}\\b`, 'i').test(text))
  const poNumber = /\b(?:PO|purchase order)\b(?:\s*(?:number|no\.?|#|is|:))*\s*([A-Z0-9][A-Z0-9-]{2,})/i.exec(text)?.[1] ?? ''

  const texts = rows.map((row) => ({ row, code: plainCode(row.sku), words: new Set(tokens(`${row.name} ${row.variantTitle}`)) }))
  /** A word that is in every name says little; one that is in a few says much. */
  const weight = (word: string): number => { const within = texts.filter(({ words }) => words.has(word)).length; return within ? 1 / Math.sqrt(within) : 0 }
  const lines = asks(email.body).flatMap(({ from, qty, words }): ReadLine<R>[] => {
    const bySku = texts.find(({ code }) => code.length > 4 && plainCode(from).includes(code))
    if (bySku) return [{ from, qty, row: bySku.row, options: [] }]
    const known = words.filter((word) => weight(word) > 0)
    if (!known.length) return []
    const scored = texts.map(({ row, words: has }) => ({ row, score: known.reduce((sum, word) => sum + (has.has(word) ? weight(word) : 0), 0) })).sort((a, b) => b.score - a.score)
    const best = scored.filter(({ score }) => score > 0 && score >= scored[0]!.score - 1e-9)
    const all = known.reduce((sum, word) => sum + weight(word), 0)
    return [{ from, qty, ...(best.length === 1 && best[0]!.score >= all * 0.6 ? { row: best[0]!.row, options: [] } : { options: best.slice(0, 6).map(({ row }) => row) }) }]
  })
  return { ...(buyer && { buyer, company: shipTo ?? buyer.company }), ...(shipTo && { shipTo }), poNumber, lines }
}
/** The email in pieces, with what each line was read from marked by that line's place in `lines`. */
export function markedEmail(body: string, lines: readonly Pick<ReadLine, 'from'>[]): { text: string; line?: number }[] {
  const pieces: { text: string; line?: number }[] = []
  let done = 0
  lines.forEach(({ from }, line) => {
    const words = body.indexOf(from, done) >= 0 ? from : from.split(', ').slice(-1)[0]!
    const at = body.indexOf(words, done)
    if (at < 0) return
    if (at > done) pieces.push({ text: body.slice(done, at) })
    pieces.push({ text: words, line })
    done = at + words.length
  })
  return done < body.length ? [...pieces, { text: body.slice(done) }] : pieces
}
/** How many things staff still have to answer. */
export const openQuestions = (order: ReadOrder): number => (order.company ? 0 : 1) + order.lines.filter((line) => !line.row || !line.qty).length
