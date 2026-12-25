// The jobs Da Vinci does in the account, and what a request for one says: which job, which order, how much
// off, until when. Pure: only the words are read here. Looking the order up, checking who may do it and
// doing it are src/composables/useDaVinciJobs.ts. Unit-tested under `node --test` (tests/davinci/jobs.test.ts).
//
// To add a job: its reader in READERS, its words in the advisor's list (src/server/gemini.ts, so that other
// wordings come back as one these rules read), and its card and action in useDaVinciJobs.ts.

import { CARRIERS } from '../../commerce/fulfillment.ts'
import { isoDate } from '../../segments/describedDates.ts'
import { asksForToday } from '../shopQuestions.ts'

/** Which order, as it was named: its number, the latest one, or a customer's (`latest`: the newest of theirs). */
export type OrderNamed = { by: 'number'; number: string } | { by: 'latest' } | { by: 'customer'; name: string; latest?: true }

/** Which orders to mark as shipped, as they were named. */
export type OrdersNamed =
  | { by: 'numbers'; numbers: string[] }
  /** A customer's: `all` for "Olivia's orders", one for "her order" or "her last order". */
  | { by: 'customer'; name: string; latest?: true; all?: true }
  | { by: 'latest' }
  /** "These", "all three", "the first two", "the second one": of the orders just shown. */
  | { by: 'shown'; first?: number; nth?: number; count?: number }
  /** Every order there is to send. That many are marked on their own page. */
  | { by: 'all' }

export type JobAsk =
  /** What is waiting in the shop, counted by the app. */
  | { job: 'today' }
  | {
      job: 'ship-orders'
      orders: OrdersNamed | null
      /** "All of them but 128873": the ones to leave alone. */
      except?: string[]
      carrier: string | null
      /** One that was named and is not offered here: "Royal Mail". */
      noCarrier?: string
      tracking: string | null
      /** Words that are not understood ("the wrist guards", "to her new address"), or "part of an order" and "two carriers": asked about, never passed over. */
      unclear?: string
      also?: string[]
    }
  | { job: 'find-order'; order: OrderNamed; also?: string[] }
  | {
      job: 'refund-order' | 'cancel-order'
      order: OrderNamed | null
      amount: number | null
      /** A share of what was paid ("half of it"), its shipping, or all of it but the shipping. */
      part?: number | 'shipping' | 'not-shipping'
      /** Words beside the order that are not understood ("the scooter"): how much is asked, never taken to be all of it. */
      unclear?: string
      /** Words that are not understood beside an amount that is ("$20 to Olivia Murphy"): a name in them may be another customer's. */
      beside?: string
      /** What else the request asks for, each a request of its own: "refund order 128872". */
      also?: string[]
    }
  | { job: 'low-stock' }
  | {
      job: 'new-coupon'
      off: { type: 'Percentage' | 'Fixed'; value: number } | null
      code: string | null
      starts: string
      ends: string | null
      unread: string | null
      /** How often it can be used in all. */
      limit: number | null
      freeShipping: boolean
      /** What the request says that a coupon here cannot do: "VIP customers", "orders over $50". */
      unused: string[]
    }

export type JobId = JobAsk['job']

const COUNTS: Record<string, number> = {
  a: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
  twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
}
const COUNT_WORD = `(?:${Object.keys(COUNTS).join('|')}|hundred|thousand)`
/** "Seventy five dollars", "one hundred and twenty dollars", "twenty percent": dictated amounts, as digits. */
const IN_WORDS = new RegExp(`\\b(${COUNT_WORD}(?:(?: and |[- ])${COUNT_WORD})*)(?= ?(?:dollars?|bucks|usd|percent|per cent|%))`, 'gi')
const inDigits = (words: string): string => {
  let total = 0
  let part = 0
  for (const word of words.toLowerCase().split(/[- ]| and /).filter((word) => word && word !== 'and')) {
    if (word === 'hundred') part = (part || 1) * 100
    else if (word === 'thousand') { total += (part || 1) * 1000; part = 0 }
    else part += COUNTS[word]!
  }
  return String(total + part)
}
const plain = (text: string): string => text.trim().replace(/[’‘]/g, "'").replace(/\s+/g, ' ').replace(IN_WORDS, inDigits)
const addDays = (date: Date, days: number) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)

// ── Which order ──────────────────────────────────────────────────────────────

/** "#128785", "order 128785", "POS-1042". Letters only before a hyphen, and three digits at least: "order 2 more" is not one, nor "orders over 100". */
const ORDER_NUMBER = /#\s?((?:[a-z]{2,5}-)?\d{3,})\b|\b(?:order|receipt)s?(?: (?:number|no\.?|nr\.?|id))?[ :]*#?\s?((?:[a-z]{2,5}-)?\d{3,})\b(?!\s+(?:more|new|extra|units?|pieces?|of(?!\s*[$€£\d]))\b)|\b(pos-\d{3,})\b/i
const LATEST_ORDER = /\b(?:last|latest|newest|most recent) (?:order|sale|one)\b/i

/** What a request says beside the order and whose it is. */
const SMALL = /^(?:has|have|had|did|do|does|is|are|was|were|will|can|could|would|please|pls|and|then|now|also|just|ok|okay|hey|hi|track|show|find|where|where's|what|what's|when|check|get|open|see|look|up|out|pull|tell|send|sent|refund(?:ed|ing)?|cancel(?:led|ing)?|void|give|back|status|happening|with|the|a|an|my|our|all|any|this|that|it|its|me|you|u|i|i'd|we|want|need|like|to|for|from|by|of|on|in|at|about|if|whether|orders?|receipts?|sales?|one|last|latest|newest|most|recent|first|customer|placed|made|go|gone|been|half|quarter|third|part|shipping|payment|money|whole|entire|full|total|her|his|their|him|them|she|he|they|no|not|but|only|or|so|as|whose|which|customers|people|person|everyone|everybody|anyone|anybody|someone|somebody|shoppers?|buyers?|subscribers?|vips?|members?|clients?|men|women|guys|folks|nobody|who|bought|buy|ordered|let|already|ship|deliver|pack|return|mark|update|print|email)$/i
/** What is never the first word of a customer's name: days, months, holidays, and the places the shop sells. */
const NO_NAME = /^(?:(?:mon|tues|wednes|thurs|fri|satur|sun)day|january|february|march|april|june|july|august|september|october|november|december|christmas|xmas|easter|cyber|week|weekend|month|year|quarter|night|morning|afternoon|evening|noon|earlier|second|third|day|tomorrow|valentine|kid|kids|today|yesterday|tonight|amazon|ebay|instagram|google|facebook|tiktok|walmart|temu|online|store|stores|shop|web|website|pos|register|company|business|team|supplier|over|under|above|below|than|more|less|every|each|unpaid|paid|pending|big|biggest|largest|small|smallest|wrong|broken|damaged|late|lost|new|other|same|next|previous|usual|average)$/i
const isName = (words: string[]): boolean => words.length > 0 && words.every((word) => /^\p{L}[\p{L}.'-]*$/u.test(word) && !SMALL.test(word)) && !NO_NAME.test(words[0]!)

const wordsOf = (text: string): string[] => text.split(/[^\p{L}\p{N}'.$€£%@#-]+/u).map((word) => word.replace(/^[.'-]+|[.']+$/g, '')).filter(Boolean)
/** The name that ends a text: its last two words, or three when they are written with capitals, as far back as they can be one. */
function nameAtEnd(text: string): string | null {
  const words: string[] = []
  for (const word of wordsOf(text).reverse()) {
    if (words.length >= (/^\p{Lu}/u.test(word) ? 3 : 2) || SMALL.test(word) || NO_NAME.test(word) && !words.length || !/^\p{L}[\p{L}.'-]*$/u.test(word)) break
    words.unshift(word)
  }
  // "Show Sarah": a sentence begins with a capital too, and SMALL has taken that word.
  return isName(words) ? words.join(' ') : null
}

const LAST = '(?:last|latest|newest|most recent)'
/** Whose the order is. Capitals help, and are not needed where only a name can stand: right before "'s order", right before "last order", or after "order from". */
function customerNamed(t: string): string | null {
  const address = /\borders? (?:from|by|of|for) ([\w.+-]+@[\w-]+\.[\w.]+)/i.exec(t)?.[1]
  if (address) return address
  const whose = new RegExp(`^(.*?)'s? (?:(?:${LAST}|recent|open|first) )?(?:orders?|one)\\b`, 'iu').exec(t)
  if (whose) return nameAtEnd(whose[1]!)
  const bought = /\bwhat (?:did|has) (\p{L}[\p{L}'.-]*(?: \p{L}[\p{L}'.-]*){0,2}) (?:order(?:ed)?|buy|bought)\b/iu.exec(t)
  if (bought) return isName(bought[1]!.split(' ')) ? bought[1]! : null
  const from = new RegExp(`\\b(${LAST} )?(?:orders?|one) (?:from|by|of|for|placed by) (?:customer )?(\\p{L}[\\p{L}'.-]*(?: \\p{L}[\\p{L}'.-]*){0,2}?)(?: (?:shipped|arrived|paid|refunded|cancell?ed|done|late|gone out|been (?:sent|shipped|delivered)|on its way|out yet|here yet))?\\s*[?.!]*$`, 'iu').exec(t)
  // "Orders from texas": in small letters it is a name only of the last order, or of one to refund.
  if (from) return isName(from[2]!.split(' ')) && (from[1] || UNDOES.test(t) || /^\p{Lu}/u.test(from[2]!)) ? from[2]! : null
  // "Refund Willa Evans on her last order", "refund the Emma Bryant order".
  const on = new RegExp(`\\b(?:refund|reimburse|cancel) (\\p{L}[\\p{L}'.-]*(?: \\p{L}[\\p{L}'.-]*)?) (?:on|for) (?:her|his|their) ${LAST} (?:order|one)\\b`, 'iu').exec(t)
  if (on && isName(on[1]!.split(' '))) return on[1]!
  const the = /\b(?:refund|reimburse|cancel|find|open|show me|where is|where's) the (\p{L}[\p{L}'.-]* \p{L}[\p{L}'.-]*) order\b/iu.exec(t)
  if (the && isName(the[1]!.split(' ')) && !new RegExp(`^${LAST}\\b`, 'i').test(the[1]!)) return the[1]!
  // "The last order Chloe placed".
  const placed = new RegExp(`\\b(?:${LAST} )?(?:orders?|one) (?:that )?(\\p{L}[\\p{L}'.-]*(?: \\p{L}[\\p{L}'.-]*)?) (?:placed|made|bought)\\b`, 'iu').exec(t)
  if (placed && isName(placed[1]!.split(' '))) return placed[1]!
  const before = new RegExp(`^(.*?) ${LAST} (?:order|one)\\b`, 'iu').exec(t)
  return before ? nameAtEnd(before[1]!.replace(/,? the$/i, '')) : null
}

/** "128,873" and "128 873" after "order" are one number; "orders 128873 128872" are two. */
const wholeNumbers = (t: string): string => t.replace(/((?:\b(?:orders?|receipts?)(?: (?:number|no\.?|nr\.?|id))?|#)[ :#]*)(\d{1,3})[, ](\d{3})(?!\d)/gi, '$1$2$3')

/** The last order OF something ("the last order over $50", "the last Amazon order", "the last order from yesterday") is not simply the last. */
const LAST_OF = new RegExp(`\\b${LAST} (?!order\\b|one\\b)[\\w-]+ (?:order|one)\\b|\\b${LAST} (?:orders?|sales?|one) (?:by|per|dates?|value|numbers?|with|over|above|under|below|more|less|worth|from|for|on|of|in|at|yesterday|today|(?:that|which)(?! (?:came|was|we|has)\\b))\\b|\\b(?:second|2nd|third|3rd|next|one before the)[- ](?:to[- ])?(?:the )?${LAST}\\b|\\b(?:whose|customers?'?s?|people'?s?|shoppers?'?s?) ${LAST}\\b`, 'i')
/** Said with a request, and nothing of it: "please", "for me", "thanks", "right away". */
const COURTESY = /\b(?:please|pls|thanks?(?: you)?|for me|for us|kindly|right away|right now|straight away|asap|as soon as possible|immediately|quickly|now|then|instead(?! of)|again|today)\b/gi
/** "Instead of order 128870", "not 128870": the one that is left alone. */
const NOT_THIS = /,? *\b(?:instead of|rather than|and not|but not|not) (?:(?:refund|cancel)(?:l?ing)? )?(?:the |my )?(?:order |#)?(?:#?(?:[a-z]{2,5}-)?\d{4,}|it|that|the other(?: one)?)\b/gi

export function orderNamed(text: string): OrderNamed | null {
  const t = withoutReason(wholeNumbers(plain(text)).replace(NOT_THIS, ' ')).replace(COURTESY, ' ').replace(/\s+/g, ' ').trim()
  const match = ORDER_NUMBER.exec(t)
  const number = match?.[1] ?? match?.[2] ?? match?.[3]
  // "orders 2025" is a year, "#2025" is an order.
  if (number && (match![1] || !/^20\d\d$/.test(number))) return { by: 'number', number: number.toUpperCase() }
  // How much, said after the name, is no part of it: "the last order from Chloe Rogers $20", "… but not the shipping".
  const name = customerNamed(t.replace(/,? *\bbut\b.*$/i, '').replace(new RegExp(`(?: (?:for|of|by))? ?(?:${AMOUNT.source})`, 'gi'), ' ').replace(/\s+/g, ' ').trim())
  if (name) return { by: 'customer', name, ...(LATEST_ORDER.test(t) ? { latest: true as const } : {}) }
  // "Her last order": nobody here knows whose, and it is never simply the shop's last.
  if (/\b(?:her|his|their|(?:the|this|that) (?:customer|person)'s) (?:last|latest|newest|most recent)?\s*orders?\b/i.test(t)) return null
  return LATEST_ORDER.test(t) && !LAST_OF.test(t) ? { by: 'latest' } : null
}

const FIND = /\b(?:where(?:'s| is| are)|find|look up|show(?: me)?|open|check|track|status|view|tell me about|bring up|what(?:'s| is| was) (?:in|the|my|our)|what(?:'s| is) happening with|what (?:did|has)|who|when|has|did|is|was|get|pull up|see|go to|take me to|details|search)\b/i
/** Something is done to the order, or has happened to it: no look-up. */
const DOES_MORE = /\b(?:ship|mark|edit|change|update|print|send|email|e-mail|text|write|draft|add|remove|delete|move|split|merge|duplicate|copy|return|replace|exchange|resend|arrived|broken|damaged|wrong|missing|complain\w*|angry|why|how do|how can|should)\b/i

/** A question about one order, or a look at it: "did order 128870 ship", "why hasn't …", "can you check …". */
const ASKS_ABOUT = /^(?:(?:so|and|ok(?:ay)?|hey|hi|please)\b[, ]*)*(?:(?:can|could) you (?:check|find|show|see|look|track|open)|where|when|did|has|have|hasn't|is|isn't|was|will|why (?:hasn't|isn't|has|is)|what|who|which|how much|find|show|track|open|check|look)\b/i

const NUMBER_WORDS: Record<string, number> = { five: 5, ten: 10, fifteen: 15, twenty: 20, 'twenty-five': 25, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90, 'a hundred': 100, 'one hundred': 100 }
const MONEY_WORD = '(?:dollars?|bucks|usd)'
const AMOUNT = new RegExp(`[$€£]\\s?(\\d[\\d,]*(?:\\.\\d{1,2})?)|\\busd ?(\\d[\\d,]*(?:\\.\\d{1,2})?)\\b|(?<![\\d#])\\b(\\d[\\d,]*(?:\\.\\d{1,2})?) ?(?:${MONEY_WORD}\\b|[$€£](?!\\d))|\\b(${Object.keys(NUMBER_WORDS).join('|').replace('twenty-five', 'twenty[- ]five')}) ${MONEY_WORD}\\b`, 'i')
/** "The last order over $50" names an order, and no amount. */
const CONDITION = /\b(?:over|under|above|below|more than|less than|at least)\s*[$€£]?\s?\d[\d,.]*/gi
const amountIn = (text: string): number | null => {
  const money = AMOUNT.exec(text.replace(CONDITION, ' '))
  if (!money) return null
  return money[4] ? NUMBER_WORDS[money[4].toLowerCase().replace('twenty five', 'twenty-five')]! : Number((money[1] ?? money[2] ?? money[3])!.replace(/,/g, ''))
}
/** "12.75%", "12,5 %", "20 percent": never from the middle of a number, which made 75% of 12.75%. */
const PERCENT = /(?<![\d.,])(\d{1,3}(?:[.,]\d{1,2})?)\s?(?:%|percent\b|per cent\b)/i
const percentIn = (text: string): number | null => {
  const said = PERCENT.exec(text)?.[1]
  return said ? Number(said.replace(',', '.')) : null
}
/** "Half of it", "50%": the share, or null for all of it. */
const shareIn = (text: string): number | null => {
  const share = /\bhalf\b/i.test(text) ? 0.5 : /\b(?:a|one) (?:quarter|fourth)\b/i.test(text) ? 0.25 : /\b(?:a|one) third\b/i.test(text) ? 1 / 3 : (percentIn(text) ?? 0) / 100
  return share > 0 && share < 1 ? share : null
}

// ── How much goes back ───────────────────────────────────────────────────────

/** Why, or something else to do about it: "because it was late", "she used a 20% coupon", "and email her a 10% coupon". No part of what goes back. */
const REASON = /[,;.–—-]*\s*(?:\b(?:because|since (?=he|she|they|it|the)|cause|cos|due to|as (?=he|she|they|it|the)|so (?=he|she|they|that))\b|\b(?:and|then|but) (?=(?:offer|e-?mail|send|tell|let|apologi[sz]e|write|text|say|message|call|add|make|create|give (?:her|him|them|the customer) (?:a|an)|(?:don't|do not) (?!refund|include|give))\b)|\bfor (?:the |a |an |his |her |their )?(?:late|wrong|delay\w*|delivery (?:issue|problem|delay)|inconvenience|damage|mistake|goodwill|same reason)\b|(?<=\d['s]{0,2},? |[,;–—-] )(?:wrong|too|late|damaged|broken|faulty|defective|never|didn't|doesn't|not as|changed|poor|bad)\b|(?:(?<=\d['s]{0,2},? )|(?<=[,;.–—-] ))(?:he|she|they|it|the customer|customer|the [a-z]+(?: [a-z]+)? (?:was|is|has|never|only|came|arrived|broke|stopped|doesn't|didn't|won't|keeps))\b).*$/i
const ENOUGH = /,? *\b(?:and (?:restock|(?:put|return)(?: the [a-z]+| them| it| everything)?(?: back)? (?:in|into|to) (?:stock|inventory))|out of stock|as (?:requested|agreed|promised|discussed)|(?:not|never) received|before it (?:ships|goes out|leaves)|payment (?:failed|declined)|(?<=\d['s]{0,2},? )(?:it was |it's |as )?a? ?duplicate(?: order)?|by (?:mistake|accident)|(?:ordered|charged) twice|changed (?:her|his|their) mind|no longer (?:needed|wanted)|(?:doesn't|didn't|does not) fit|customer(?:'s)? request|fraud(?:ulent)?|test order)\b.*$/i
/** How much, said in the reason: "she only wants $20 back", "overcharged by $20", "late delivery, $5". "She found it for $40 on Amazon" is a story. */
const SHE_WANTS = /\b(?:wants?|wanted|needs?|asked for|asks for|(?:is |was )?owed|(?:is |was )?due|gets?|overcharged|overpaid|paid too much)\b(?: (?:only|just|back|by|about|her|his|their))* (?:[$€£]\s?\d[\d,]*(?:\.\d{1,2})?|\d[\d,]*(?:\.\d{1,2})? (?:dollars|bucks)|half)\b|[,;:–—-] *(?:only |just )?[$€£]\s?\d[\d,]*(?:\.\d{1,2})?[.!?]*$/i
const ONLY_SOME = /\b(?:only|just)\b|\b(?:don't|do not) (?:refund|include|give)\b/i
const ANOTHER_WISH = /\b(?:coupon|voucher|discount|gift ?card|next time|next order|charges?)\b/i
export function withoutReason(t: string): string {
  return t.replace(REASON, '').replace(ENOUGH, '').trim() || t
}
/** The part of the reason that says how much, or null. */
function muchInReason(t: string): string | null {
  const reason = t.slice(withoutReason(t).length)
  if (ANOTHER_WISH.test(reason)) return null
  return SHE_WANTS.exec(reason)?.[0].replace(/^[\s,;:–—-]+/, '') ?? (ONLY_SOME.test(reason) ? reason.replace(/^[\s,;.–—-]+/, '') : null)
}

const SHIPPING = '(?:shipping|delivery|postage)(?: (?:costs?|fees?|charges?))?'
/** Said of the shipping, it stays: "minus the original shipping", "not including shipping", "keep the shipping". */
const KEEPS = '(?:(?:don\'t|do not) (?:refund|include|give back)|minus|less|except(?: for)?|excluding|excl\\.?|ex|without|not including|not|but|keep(?:ing)?|leav(?:e|ing) out|deduct(?:ing)?|no|apart from|other than)'
const KEEPS_SHIPPING = new RegExp(`\\b${KEEPS} (?:(?:the|my|our|their|his|her|original|for) )*${SHIPPING}\\b`, 'i')
const KEEPS_AMOUNT = new RegExp(`\\b(?:${KEEPS}|all but) (?:(?:a|an|the|our) )*[$€£]?\\s?\\d[\\d.,]*\\s?%?`, 'i')
/** The shipping is what goes back: named right after the verb, or as the only thing. "Because the delivery was late" is a reason. */
const ONLY_SHIPPING = new RegExp(`\\b(?:refund|refnd|refud|reimburse|just|only)\\b (?:back )?(?:(?:just|only|the|their|his|her|original) )*${SHIPPING}\\b(?! (?:was|is|never|took|came|did|has|had|issue|problem|delay))|^(?:(?:just|only|the) )*${SHIPPING}$`, 'i')
const WITH_SHIPPING = new RegExp(`\\b(?:and|plus|half of|part of|%\\s?of) (?:the )?${SHIPPING}\\b`, 'i')

const HELD_BACK = /\b(?:(?:with|minus|less|and|but) )?(?:(?:a|the|our) )?(?:[$€£]?\d[\d.,]*\s?%? )?(?:restocking|handling|return|cancellation) fee\b.*$|\b(?:take|knock) [$€£]?\d[\d.,]*%? off\b|\b(?:hold(?:ing)? back|withhold(?:ing)?|subtract(?:ing)?|deduct(?:ing)?|charge (?:her|him|them)|keep(?:ing)?)\b.*\d.*$/i

/** What of the order is refunded, or `ask` when it was said in a way this can't work out ("minus $20", "one helmet"). */
function howMuch(said: string): Pick<Extract<JobAsk, { job: 'refund-order' | 'cancel-order' }>, 'amount' | 'part' | 'unclear'> {
  // "5,50" is five and a half.
  const t = said.replace(/(?<![\d,])(\d{1,4}),(\d{2})(?![\d,])/g, '$1.$2')
  // "Refund 99999 on order 128785": before "on order" stands an amount, however long.
  const long = /\b(?:refund|refnd|refud|reimburse|give back) (\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?) (?:on|from|for|of) (?:the |my )?(?:order\b|#)/i.exec(t)?.[1]
  if (long) return { amount: Number(long.replace(/,/g, '')) }
  const numbers = t.replace(/(?<![$€£]\s?|[$€£]\s?[\d,]*)#?\b(?:[a-z]{2,5}-)?\d{5,}\b/gi, '#')
  if (KEEPS_SHIPPING.test(t)) return { amount: null, part: 'not-shipping' }
  // Something is held back: how much is left is asked, and the fee is never what goes back.
  const held = HELD_BACK.exec(t)?.[0]
  if (held) return { amount: null, unclear: held.trim() }
  const kept = KEEPS_AMOUNT.exec(numbers)?.[0]
  if (kept) return { amount: null, unclear: kept.trim() }
  // "Refund 20 on order 128872", "… for 50": money without its sign.
  const bare = /\b(?:refund|refnd|refud|reimburse|give(?: back)?) (?:(?:her|him|them|it|the customer) )?(\d{1,4}(?:\.\d{1,2})?)(?= (?:on|from|for|to|back|shipping|delivery)\b| of (?:the |my )?(?:order\b|#))|# for (\d{1,4}(?:\.\d{1,2})?)[.!?]*$/i.exec(numbers)
  // "Refund order 128870 20", "… : 20", "… amount 20.00".
  const named = ORDER_NUMBER.exec(t)
  const after = named && /^[ ,:–-]*(?:(?:amount|for|of|just|only|the amount of)[ :]*)?(\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?|\d{1,4}(?:\.\d{1,2})?)[.!?]*$/i.exec(t.slice(named.index + named[0].length))?.[1]
  const amount = amountIn(numbers) ?? (bare ? Number(bare[1] ?? bare[2]) : after ? Number(after.replace(/,/g, '')) : null)
  const share = shareIn(numbers)
  if (WITH_SHIPPING.test(t) && (amount !== null || share)) return { amount: null, unclear: share ? 'part of the shipping' : 'an amount and the shipping' }
  if (amount !== null) return { amount }
  if (share) return { amount: null, part: share }
  if (ONLY_SHIPPING.test(t)) return { amount: null, part: 'shipping' }
  if (/\bpartial(?:ly)?\b/i.test(t)) return { amount: null, unclear: 'partial' }
  // An item, named where one stands: "refund THE SCOOTER on order 128873", "… for the helmet".
  const item = /\b(?:refund|refnd|refud|reimburse) (?!for\b|on\b|from\b|of\b|to\b|order\b)(.{2,60}?) (?:on|from|in|of|off) (?:the |my |this |that )?(?:order\b|#|\p{L}+(?: \p{L}+)?'s)/iu.exec(t)?.[1]
    ?? /(?:#|order) ?\d* ?(?:for|:) (?:the|one|a|an|two|2|1) ((?!late|wrong|delay|delivery|customer|inconvenience|damage|mistake|goodwill|full|whole|same|reason)[\p{L}-]{3,}(?: [\p{L}-]{3,})?)[.!?]*$/iu.exec(numbers)?.[1]
  const words = item ? wordsOf(item).filter((word) => /\p{L}/u.test(word) && !SMALL.test(word) && !NOT_AN_ITEM.test(word)) : []
  return { amount: null, ...(words.length ? { unclear: words.join(' ') } : {}) }
}

/** The words that ask for it, the order and whose it is, and how much: what is left beside them was not understood. */
const ORDER_SAID = /(?:\b(?:the|my|our|this|that|a|an|her|his|their) )?(?:\border (?:number|no\.?|nr\.?|id) ?|\b(?:orders?|receipts?) ?)?#?\s?\b(?:[a-z]{2,5}-)?\d{3,}\b(?:'s)?/gi
const ALL_SAID = /\b(?:all(?: of)?(?: the)?(?: money)?(?: it)?|everything|(?:in )?full(?:y)?(?: amount| refund)?|the (?:rest|whole (?:thing|amount|order|lot)|total|lot)|whole|entire|complete(?:ly)?|total)\b/gi
const FILLS = /\b(?:to|for|of|on|from|in|by|with|and|the|a|an|it|its|that|this|one|her|him|them|his|their|she|he|they|customer|money|payment|back|amount|order|orders|worth|off|just|only|me|my|our|us|you|i|we)\b/gi
function besideOrder(text: string, order: OrderNamed | null): string {
  let t = text.replace(REFUNDS, ' ').replace(CANCELS, ' ').replace(COURTESY, ' ').replace(/\b(?:to|on) (?:the |their |his |her )?(?:customer's |original |credit |debit |bank )*(?:card|account|payment method|paypal)\b/gi, ' ')
  if (order?.by === 'customer') t = t.replace(new RegExp(`${order.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:'s?)?`, 'i'), ' ').replace(new RegExp(`\\b(?:${LAST} )?(?:orders?|one)\\b`, 'i'), ' ').replace(/\b(?:placed|made|bought)\b/i, ' ')
  if (order?.by === 'latest') t = t.replace(new RegExp(`\\b${LAST} (?:order|one|sale)\\b(?: (?:(?:we|i) (?:got|had|received|placed|took|made)|(?:that|which) (?:came (?:in|through)|came|was placed)|to come in))?`, 'i'), ' ')
  return t.replace(new RegExp(KEEPS_SHIPPING.source, 'gi'), ' ').replace(new RegExp(`\\b(?:including|incl\\.?|inclusive of|plus|with) (?:the )?${SHIPPING}\\b`, 'gi'), ' ').replace(new RegExp(AMOUNT.source, 'gi'), ' ').replace(ORDER_SAID, ' ').replace(new RegExp(PERCENT.source, 'gi'), ' ').replace(ALL_SAID, ' ')
    .replace(/\b(?:half|(?:a|one) (?:quarter|fourth|third))\b/gi, ' ').replace(new RegExp(`\\b${SHIPPING}\\b`, 'gi'), ' ')
    .replace(/(?<![\w/])\d{1,4}(?:\.\d{1,2})?(?![\w/])/g, ' ').replace(/^[^\p{L}\d]+|[^\p{L}\d]+$/gu, ' ').replace(/\s+/g, ' ').trim()
}
/** Whether anything but small words is left. */
const says = (left: string): boolean => /[\p{L}\d]/u.test(left.replace(FILLS, ' '))
const tidy = (left: string): string => {
  const words = left.split(' ')
  while (words.length && /^(?:to|for|of|on|from|in|by|with|and|the|a|an|it|its|but|just)$/i.test(words[words.length - 1]!)) words.pop()
  while (words.length && /^(?:to|for|of|on|from|in|by|with|and|its?|but)$/i.test(words[0]!)) words.shift()
  return words.join(' ')
}
const NOT_AN_ITEM = /^(?:everything|amount|cost|price|balance|remaining|rest|paid|customer|buyer|shopper|person|again|asap|quickly|right|away|refund|order's)$/i

// ── How long a coupon runs ───────────────────────────────────────────────────

const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']
const MONTH_NAME = '(january|february|march|april|may|june|july|august|september|october|november|december)'
const SHORT_MONTH = '(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)'
const NUMBER: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, ten: 10 }
const count = (word: string) => NUMBER[word] ?? Number(word)

/** The next day a date to come means: "Sunday", "31 December", "Dec 31", "12/31", "tomorrow". Null when it is none. */
export function dayToCome(text: string, now: Date): string | null {
  const t = plain(text).toLowerCase()
  if (/^today\b|^tonight\b/.test(t)) return isoDate(now)
  if (/^tomorrow\b/.test(t)) return isoDate(addDays(now, 1))
  if (/^(?:the )?end of (?:the |this )?week\b/.test(t)) return isoDate(addDays(now, (7 - now.getDay()) % 7))
  const later = /^in (a|an|one|two|three|four|five|six|seven|ten|\d{1,3}) (day|week|month)s?\b/.exec(t)
  if (later) return isoDate(later[2] === 'month' ? new Date(now.getFullYear(), now.getMonth() + count(later[1]!), now.getDate()) : addDays(now, count(later[1]!) * (later[2] === 'week' ? 7 : 1)))
  const nth = /^(?:the )?(\d{1,2})(?:st|nd|rd|th)\b(?! (?:of )?(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec))/.exec(t)
  if (nth) {
    const date = new Date(now.getFullYear(), now.getMonth() + (Number(nth[1]) < now.getDate() ? 1 : 0), Number(nth[1]))
    return date.getDate() === Number(nth[1]) ? isoDate(date) : null
  }
  if (/^(?:the )?end of (?:the |this )?month\b/.test(t)) return isoDate(new Date(now.getFullYear(), now.getMonth() + 1, 0))
  const endOf = new RegExp(`^(?:the )?end of (?:the month of )?${MONTH_NAME}\\b`).exec(t)
  if (endOf) {
    const at = MONTHS.indexOf(endOf[1]!.slice(0, 3))
    return isoDate(new Date(now.getFullYear() + (at < now.getMonth() ? 1 : 0), at + 1, 0))
  }
  if (/^(?:the )?end of (?:the |this )?year\b/.test(t)) return isoDate(new Date(now.getFullYear(), 11, 31))
  if (/^new year'?s'? eve\b/.test(t)) return isoDate(new Date(now.getFullYear(), 11, 31))
  if (/^(?:the )?new year(?:'?s'?)?(?: day)?\b/.test(t)) return coming(0, 1, now)
  if (/^christmas eve\b/.test(t)) return coming(11, 24, now)
  if (/^christmas(?: day)?\b/.test(t)) return coming(11, 25, now)
  const weekday = /^(?:next |this )?(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/.exec(t)
  if (weekday) return isoDate(addDays(now, (WEEKDAYS.indexOf(weekday[1]!) - now.getDay() + 7) % 7 || 7))
  const iso = /^(20\d\d)-(\d\d)-(\d\d)\b/.exec(t)
  if (iso) return real(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3]))
  const slashed = /^(\d{1,2})\/(\d{1,2})(?:\/(?:20)?(\d\d))?\b/.exec(t)
  // The month first, as the app writes dates; 31/12 can only be the day first.
  if (slashed && Number(slashed[1]) > 12) [slashed[1], slashed[2]] = [slashed[2]!, slashed[1]!]
  if (slashed) return slashed[3] ? real(2000 + Number(slashed[3]), Number(slashed[1]) - 1, Number(slashed[2])) : coming(Number(slashed[1]) - 1, Number(slashed[2]), now)
  const named = new RegExp(`^(?:(?:the )?(\\d{1,2})(?:st|nd|rd|th)?(?: of)? (${SHORT_MONTH})|(${SHORT_MONTH}) (\\d{1,2})(?:st|nd|rd|th)?(?!\\s?(?:%|percent|per cent)|[\\d.,]*\\d))(?:,? (20\\d\\d))?\\b`).exec(t)
  if (!named) return null
  const month = MONTHS.indexOf((named[2] ?? named[3])!.slice(0, 3))
  const day = Number(named[1] ?? named[4])
  if (month < 0) return null
  return named[5] ? real(Number(named[5]), month, day) : coming(month, day, now)
}
function real(year: number, month: number, day: number): string | null {
  const date = new Date(year, month, day)
  return date.getMonth() === month && date.getDate() === day ? isoDate(date) : null
}
/** This year's, or next year's once it has passed. */
function coming(month: number, day: number, now: Date): string | null {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return real(now.getFullYear() + (new Date(now.getFullYear(), month, day) < today ? 1 : 0), month, day)
}

const STARTS = /\b(?:from|starting(?: on| from)?|starts?(?: on)?|beginning(?: on)?)\s+(.{3,30})/gi
/** "to" and "by" say other things too ("to give VIPs 20% off"): asked last. */
const ENDS = [/\b(?:until|till|til|through|thru|ends?(?: on)?|ending(?: on)?|expir(?:es?|ing)(?: on)?|valid (?:until|through|till)|up to)\s+(.{3,30})/gi, /\b(?:to|by)\s+(.{3,30})/gi]

/** The first of the matches that is followed by a date, and the date. */
/** A weekday is the next one after `base`; a date is itself, so that an end before its start is seen. */
function dayAfter(patterns: RegExp[], t: string, now: Date, base = now): { iso: string; said: string } | null {
  for (const pattern of patterns) {
    for (const match of t.matchAll(pattern)) {
      const iso = dayToCome(match[1]!, /^(?:next |this )?\w+day\b/i.test(match[1]!) ? base : now)
      if (iso) return { iso, said: match[0] }
    }
  }
  return null
}

const A_DATE = `(?:the )?(?:${SHORT_MONTH} \\d{1,2}(?:st|nd|rd|th)?|\\d{1,2}(?:st|nd|rd|th)? (?:of )?${SHORT_MONTH}|\\d{1,2}(?:st|nd|rd|th))\\b`
const FROM_TO = new RegExp(`\\b(?:(from|between|for) )?(${A_DATE}) ?(to|until|till|through|thru|and|-|–) ?(${A_DATE}|(?:the )?\\d{1,2}\\b(?! ?(?:%|percent|dollars|off)))`, 'i')
const NO_END = /\b(?:no|without(?: an?)?) (?:end|expiry|expiration)(?: date)?\b|\bnever (?:ends?|expires?)\b|\buntil further notice\b|\bforever\b|\bdoes(?:n't| not) (?:end|expire)\b/i
const midnight = (iso: string) => new Date(`${iso}T00:00:00`)

/** From when until when: from today with no end, unless the request says otherwise. `unread`: a time it names that is not understood. */
export function runsFor(said: string, now: Date): { starts: string; ends: string | null; unread: string | null } {
  // "Jan 1 to Jan 7", "between Jan 1 and 7", "the 1st to the 5th", "Jan 1 - Jan 7" are all from the one to the other.
  const text = plain(said).replace(/(?<!\b(?:from|between|for) )\b((?:mon|tues|wednes|thurs|fri|satur|sun)day) (?:to|until|through|-) ((?:mon|tues|wednes|thurs|fri|satur|sun)day)\b/i, (_, first: string, last: string) => (WEEKDAYS[now.getDay()] === first.toLowerCase() ? `until ${last}` : `from ${first} to ${last}`)).replace(FROM_TO, (all, lead: string | undefined, first: string, link: string, last: string) => {
    if (/^and$/i.test(link) && !/^between/i.test(lead ?? '')) return all
    const month = new RegExp(SHORT_MONTH, 'i').exec(first)?.[0]
    return `from ${first.replace(/^the /i, '')} to ${/^(?:the )?\d{1,2}(?:st|nd|rd|th)?$/i.test(last) && month ? `${month} ${last.replace(/^the |\D+$/gi, '')}` : last.replace(/^the /i, '')}`
  })
  // "For January 1 to January 5" is from the one to the other.
  const t = plain(text).replace(new RegExp(`\\bfor (?=(?:the )?(?:${SHORT_MONTH} \\d{1,2}|\\d{1,2}(?:st|nd|rd|th)? (?:of )?${SHORT_MONTH}|\\w+day)(?:st|nd|rd|th)? ?(?:to|until|through|-|–) ?)`, 'i'), 'from ')
  const today = isoDate(now)
  const whole = (starts: Date, ends: Date) => ({ starts: starts < now ? today : isoDate(starts), ends: isoDate(ends), unread: null })
  if (/\b(?:today|tonight) only\b|\bonly (?:today|tonight)\b|\bfor (?:today|tonight)\b/i.test(t)) return { starts: today, ends: today, unread: null }
  if (/\b(?:this|for the|over the|next) weekend\b/i.test(t)) {
    const saturday = addDays(now.getDay() === 0 ? addDays(now, -1) : addDays(now, 6 - now.getDay()), /\bnext weekend\b/i.test(t) ? 7 : 0)
    return whole(saturday, addDays(saturday, 1))
  }
  const monday = addDays(now, (8 - now.getDay()) % 7 || 7)
  if (/\b(?:for|during|in|all) (?:the )?next week\b|(?<!\b(?:until|till|by|from|starting|starts?|beginning|to|through|end of|expiring|expires?|ends?|ending) )\bnext week\b/i.test(t)) return whole(monday, addDays(monday, 6))
  if (/\b(?:for|during|all) (?:the )?(?:this|rest of the) week\b/i.test(t)) return whole(now, addDays(monday, -1))
  if (/\b(?:for|during|in|all) (?:the )?next month\b/i.test(t)) return whole(new Date(now.getFullYear(), now.getMonth() + 1, 1), new Date(now.getFullYear(), now.getMonth() + 2, 0))
  if (/\b(?:for|during|all) (?:the )?(?:this|rest of the) month\b/i.test(t)) return whole(now, new Date(now.getFullYear(), now.getMonth() + 1, 0))
  const month = new RegExp(`\\b(?:for|during|in|all of|throughout) (?:the month of )?${MONTH_NAME}\\b(?! \\d{1,2}(?:st|nd|rd|th)?(?!\\s?(?:%|percent)|\\d))`, 'i').exec(t)
  if (month) {
    const at = MONTHS.indexOf(month[1]!.slice(0, 3).toLowerCase())
    const year = now.getFullYear() + (at < now.getMonth() ? 1 : 0)
    return whole(new Date(year, at, 1), new Date(year, at + 1, 0))
  }
  const from = /\b(?:from|starting|starts?|beginning)(?: on| from)? next (week|month)\b/i.exec(t)?.[1]?.toLowerCase()
  const single = /\btomorrow\b/i.test(t) && !/\b(?:until|till|til|through|by|to|ends?|ending|expir\w+) tomorrow\b/i.test(t) ? isoDate(addDays(now, 1)) : null
  // "No end date", "never expires", "until further notice".
  if (NO_END.test(t)) return { starts: dayAfter([STARTS], t, now)?.iso ?? single ?? today, ends: null, unread: null }
  const starts = from ? isoDate(from === 'week' ? monday : new Date(now.getFullYear(), now.getMonth() + 1, 1)) : dayAfter([STARTS], t, now)?.iso ?? single ?? today
  if (single && /\btomorrow only\b|\bonly tomorrow\b|\bfor tomorrow\b/i.test(t)) return { starts: single, ends: single, unread: null }
  // "From Monday to Friday" is the Friday after that Monday.
  const last = dayAfter(ENDS, t, now, starts === today ? now : midnight(starts))
  if (last) return { starts, ends: last.iso, unread: null }
  const long = /\b(?:for|valid) (?:the next )?(a|an|one|two|three|four|five|six|seven|ten|\d{1,3}) (hour|day|week|month|year)s?\b/i.exec(t)
  if (long) {
    const unit = long[2]!.toLowerCase() as 'hour' | 'day' | 'week' | 'month' | 'year'
    const days = unit === 'hour' ? Math.max(1, Math.ceil(count(long[1]!.toLowerCase()) / 24)) : count(long[1]!.toLowerCase()) * { day: 1, week: 7, month: 30, year: 365 }[unit]
    return { starts, ends: isoDate(addDays(midnight(starts), days - 1)), unread: null }
  }
  // "On Friday", "for New Year's Eve": that day alone.
  const on = dayAfter([/\b(?:on|for)\s+(.{3,30})/gi], t, now)
  // "For Saturday and Sunday" is more than that day, and is left to be named.
  if (on && starts === today && !/^\w* ?\w+ \S+ (?:and|or|&) \w+|^\w+ \w+ (?:and|or|&) /i.test(on.said)) return { starts: on.iso, ends: on.iso, unread: null }
  const named = /\b(?:until|till|ends?|ending|expires?|expiring|valid (?:until|through)) (.{3,30})/i.exec(t)?.[1] ?? /\bfor (?:the )?((?:next|coming|upcoming|whole) .{3,20})/i.exec(t)?.[1]
  return { starts, ends: null, unread: named ?? null }
}

// ── A coupon ─────────────────────────────────────────────────────────────────

const COUPON = /\b(?:coupons?|discount codes?|promo(?:tion)? codes?|vouchers?)\b/i
const MAKES = /\b(?:create|make|add|set ?up|new|generate|build|give (?:me|us|them)|i (?:want|need)|i'd like|launch|start|run)\b/i
/** What is asked about, or done to, a coupon that is there. */
const ABOUT_ONE = /^(?:how|why|when|should|what|where|who|which|whose|is|are|was|were|does|did|do|has|have|can i|could i)\b/i
const DOES_OTHER = /\b(?:delete|remove|edit|change|stop|disable|pause|deactivate|see|view|find|check|list|track|end|cancel|turn (?:off|on)|extend|fix|(?:to )?use (?:the|my|our|this|that|a)|redeem|apply|know|copy|duplicate|don't|do not|never|how to)\b/i
/** "The new coupon isn't working", "a banner for the coupon", "a gift voucher": no coupon to make. */
const NOT_ONE = /\b(?:coupons?|vouchers?) (?:is|isn't|is not|does|doesn't|don't|won't|didn't|was|wasn't|has|hasn't)\b(?! for\b)|\bcodes? (?:isn't|is not|doesn't|don't|won't|didn't|wasn't|hasn't)\b|\bfor (?:the|this|that|my|our) (?:new )?(?:coupons?|vouchers?|discount codes?|promo codes?)\b|\bgift (?:vouchers?|cards?|certificates?)\b/i
/** "The welcome20 coupon": a code has letters and digits. */
const HAS_CODE = /\b(?:the|my|our|this|that) (?=[a-z_-]*\d)(?=[\d_-]*[a-z])[a-z0-9_-]{4,} (?:coupon|voucher|discount code|promo code)\b/i
/** "The WELCOME10 coupon" is one the shop has. */
const HAS_ONE = /\b(?:the|my|our|this|that) ["“]?[A-Z][A-Z0-9_-]{2,}["”]? (?:coupon|voucher|discount code|promo code)\b/
/** What a coupon can be IN: a campaign about one is a campaign. */
const OTHER_THING = /\b(?:campaigns?|e-?mails?|newsletters?|sms|texts?|segments?|audiences?|journeys?|automations?|charts?|widgets?|reports?|tables?)\b/i
const NO_CODE = /^(?:for|with|that|the|code|until|till|which|worth|off|and|from|valid|on|of|to|a|an|in|this|next|all|any|only|called|named|using|like|says|is|which|worth|new|coupon|voucher|should|will|be)$/i
/** Dictated, a code comes in pieces: "the code save 20 for 20% off", "code winter sale 20% off", "call it friends". */
const CODE_LEAD = /\b(?:(?:with |use |using )?(?:the )?code(?: should be| will be| is|:)?|called|call it|named|name it|(?:with )?the name) (?:(["“'])(.+?)["”']|([a-z0-9][\w-]*(?: [a-z0-9][\w-]*){0,2}))/i
/** What follows a code and is none of it: "please", "ends sunday", "limit 100". */
const AFTER_CODE = /^(?:for|that|which|until|till|from|valid|with|and|off|on|starting|starts?|to|at|giving|worth|please|thanks?|ends?|ending|expir\w*|no|never|limit(?:ed)?|min(?:imum)?|max(?:imum)?|over|gets?|takes?|when|if|every|each|one|single|once|per|today|tomorrow|next|this|by|in|of|a|an|the|all|only|just|(?:mon|tues|wednes|thurs|fri|satur|sun)day|jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)$/i
function codeSaid(t: string): string | undefined {
  const match = CODE_LEAD.exec(t)
  if (!match) return undefined
  if (match[2]) return /^[\w-]+(?: [\w-]+){0,2}$/.test(match[2]) ? match[2] : undefined
  const words = match[3]!.split(' ')
  const rest = t.slice(match.index + match[0].length)
  const [first] = words
  const capitals = /^[A-Z0-9_-]+$/.test(first!) && /[A-Z]/.test(first!)
  if (!capitals && (NO_CODE.test(first!) || AFTER_CODE.test(first!) && !/\d/.test(first!)) || /^(?:should|be)$/i.test(first!)) return undefined
  const code = [first!]
  for (const [i, word] of words.slice(1).entries()) {
    const after = words[i + 2] ?? /^\s*(\S+)/.exec(rest)?.[1] ?? ''
    // "20" of "20% off", and of "20 percent", is what it takes off.
    const isOff = /^\d+$/.test(word) && (/^\s*%/.test(words[i + 2] ? '' : rest) || /^(?:%|percent|dollars|bucks)/i.test(after))
    if (AFTER_CODE.test(word) || isOff || (/\d/.test(code.join('')) && !/^\d+$/.test(word)) || (capitals && !/^[A-Z0-9_-]+$/.test(word))) break
    code.push(word)
  }
  const joined = code.join('')
  return /[a-z]/i.test(joined) ? joined : undefined
}
const CODES = [
  /\b(?:with (?:the )?code|code|called|named|using)(?: (?:called|named|using|is|says))?\s+["“']?([A-Za-z][A-Za-z0-9_-]{2,19})["”']?(?=$|[\s,.!])/,
  /\b(?:[Cc]oupons?|[Vv]ouchers?|[Cc]odes?)\s+["“']?([A-Z][A-Z0-9_-]{2,19})["”']?(?=$|[\s,.!])/,
]
/** "For orders over $50", "spend $100 and get": what must be bought, not what is taken off. */
const MINIMUM = /\b(?:(?:on|for|with|when|if)\s+)?(?:(?:a )?(?:minimum|min\.?) (?:order|spend|purchase)s?(?: of)?|(?:all )?(?:orders?|purchases?|baskets?|carts?)(?: (?:over|above|of|from|worth|more than|at least))+|(?:(?:they|you|people|customers) )?spend(?:s|ing)?(?: (?:over|above|at least|more than))?)\s*[$€£]?\s?\d[\d,]*(?:\.\d+)?(?:\s*(?:dollars|or more|and up|\+))?(?:\s+(?:and|to) (?:get|receive|save))?/i
const FREE_SHIPPING = /\bfree (?:shipping|delivery)\b/i
/** "Max 5 uses per customer", "one per customer", "single use": a limit for each shopper, which a coupon here has no place for. It is not the limit in all. */
const PER_CUSTOMER = /\b(?:(?:limit(?:ed)?(?: to)?|max(?:imum)?(?: of)?|up to|for|valid for)\s+)?(?:\d+|one|once|two|twice|a single|single)\s*(?:uses?|times?|coupons?)?\s*(?:per|for each|for every|a|an) (?:customer|person|shopper|buyer|user|household)\b|\b(?:for )?(?:one|single|1)[- ]?(?:time )?use\b(?! in all)/i
const LIMIT = /\b(?:limit(?:ed)?(?: (?:to|of))?|first|max(?:imum)?(?: of)?|up to)\s+(\d[\d,]*)\s*(?:uses?|times|customers?|redemptions?|people|shoppers?|orders?)?\b|\b(\d[\d,]*)\s+(?:uses?|times)\b/i

/** "$10 off $50", "10% off up to $20": what must be spent, and the most it takes off. */
const OFF_WHAT = /(?<=(?:[$€£]\s?\d[\d.,]*|%|percent|dollars) off )(?:of )?[$€£]\s?\d[\d,.]*(?: or more| and up|\+)?/i
const CAP = /\b(?:up to|max(?:imum)?(?: of)?|at most|capped at) [$€£]\s?\d[\d,.]*(?: off)?/i

/** What a coupon takes off: "20%", "20 percent", "$10 off". */
export function offOf(text: string): { type: 'Percentage' | 'Fixed'; value: number } | null {
  const said = text.replace(MINIMUM, ' ').replace(CAP, ' ').replace(OFF_WHAT, ' ')
  const percent = percentIn(said)
  if (percent !== null) return { type: 'Percentage', value: percent }
  const value = amountIn(said)
  return value === null ? null : { type: 'Fixed', value }
}

/** Words that ask for a coupon, or say when and how much: what is left beside them is a condition ("new customers", not "a new coupon"). */
const COUPON_WORDS = /^(?:please|can|could|would|you|i|we|us|me|want|need|like|to|i'd|let's|create|make|add|set|up|setup|new|generate|build|give|gives|get|launch|start|run|a|an|the|my|our|another|one|two|three|quick|coupons?|vouchers?|codes?|discounts?|promo|promotion|off|of|percent|for|on|with|and|that|which|is|it|its|takes?|taking|worth|valid|whole|entire|total|every|everything|everyone|all|any|order|orders|purchase|purchases|store|shop|online|customers?|shoppers?|called|named|using|only|just|from|until|till|by|in|during|at|checkout|each|per|sale|between|should|be|used|call|name)$/i
const DATE_WORDS = new RegExp(`\\b(?:(?:until|till|til|through|thru|from|to|by|starting|starts?|ends?|ending|expir\\w+|valid|for|during|in|on|over|all of)\\s+)*(?:the\\s+)?(?:next |this |last |end of (?:the )?|rest of (?:the )?|month of )*(?:today|tonight|tomorrow|weekend|week|month|year|christmas(?: day| eve)?|new year'?s'?(?: eve| day)?|(?:mon|tues|wednes|thurs|fri|satur|sun)day|${MONTH_NAME}(?: \\d{1,2}(?:st|nd|rd|th)?)?(?:,? 20\\d\\d)?|\\d{1,2}(?:st|nd|rd|th)? (?:of )?${MONTH_NAME}|(?:jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec) \\d{1,2}(?:st|nd|rd|th)?|\\d{1,2}/\\d{1,2}(?:/\\d{2,4})?|20\\d\\d-\\d\\d-\\d\\d|(?:a|an|one|two|three|four|five|six|seven|ten|\\d{1,3}) (?:hour|day|week|month|year)s?)\\b(?: only)?`, 'gi')

/** The conditions a request names that a coupon here has no place for, as they were written. */
function conditions(t: string, code: string | null, dated: boolean): string[] {
  const minimum = MINIMUM.exec(t)?.[0].replace(/^(?:on|for|with|when|if)\s+|\s+(?:and|to) (?:get|receive|save)$/gi, '').replace(/[\s,.;:]+$/, '')
  const each = PER_CUSTOMER.exec(t)?.[0].trim()
  const spend = minimum ? undefined : OFF_WHAT.exec(t)?.[0].trim()
  const cap = CAP.exec(t)?.[0].trim()
  const rest = (code ? t.replace(new RegExp(`\\b${code.split('').join(' ?')}\\b`, 'i'), ' | ') : t).replace(PER_CUSTOMER, ' | ').replace(MINIMUM, ' | ').replace(LIMIT, ' | ').replace(FREE_SHIPPING, ' | ').replace(NO_END, ' | ').replace(new RegExp(AMOUNT, 'gi'), ' | ').replace(dated ? DATE_WORDS : /$^/, ' | ').replace(/[$€£]?\s?\d[\d,.]*\s?(?:%|percent\b|dollars\b|usd\b)?(?:\s*off\b)?/gi, ' | ')
  const left = rest.split(/[|,.;:!?]/).map((part) => {
    const words = part.split(' ').filter(Boolean)
    while (words.length && COUPON_WORDS.test(words[0]!) && !(/^(?:new|first)$/i.test(words[0]!) && /^(?:customers?|shoppers?|subscribers?|buyers?|orders?|time)/i.test(words[1] ?? ''))) words.shift()
    while (words.length && /^(?:and|or|for|on|with|the|a|an|to|of|at|in|off|get|gets|coupon|code|discount)$/i.test(words[words.length - 1]!)) words.pop()
    return words.join(' ')
  }).filter((part) => /[a-z]{3}/i.test(part))
  return [...(minimum ? [minimum] : []), ...(spend ? [`on orders of ${spend}`] : []), ...(cap ? [cap] : []), ...(each ? [each.replace(/^for /i, '')] : []), ...left]
}

function couponAsked(t: string, now: Date): JobAsk | null {
  const at = COUPON.exec(t)?.index
  if (at === undefined || !MAKES.test(t) || OTHER_THING.test(t.replace(/\b(?:e-?mail|newsletter|sms|text) (?:subscribers?|list|customers?|sign-?ups?)\b/gi, ' ')) || ABOUT_ONE.test(t) || HAS_ONE.test(t) || HAS_CODE.test(t) || NOT_ONE.test(t) || DOES_OTHER.test(t.slice(0, at))) return null
  const said = codeSaid(t) ?? CODES.flatMap((pattern) => [...t.matchAll(new RegExp(pattern, 'g'))].map((match) => match[1])).find((word) => word && !NO_CODE.test(word))
  const inAll = t.replace(PER_CUSTOMER, ' ')
  const limit = LIMIT.exec(inAll)
  const runs = runsFor(t, now)
  const dated = !!runs.ends || runs.starts !== isoDate(now)
  return {
    job: 'new-coupon',
    off: offOf(inAll.replace(LIMIT, ' ')),
    code: said?.replace(/\s+/g, '').toUpperCase() ?? null,
    ...runs,
    limit: limit ? Number((limit[1] ?? limit[2])!.replace(/,/g, '')) : null,
    freeShipping: FREE_SHIPPING.test(t),
    unused: conditions(runs.unread ? t.replace(runs.unread, ' ') : t, said ?? null, dated),
  }
}

// ── The jobs ─────────────────────────────────────────────────────────────────

/** "Which products are running low?", "What's low on stock?": the list itself, not how to order more or a segment about it. */
const LOW_STOCK = /\b(?:running (?:low|out)|low (?:on|in) stock|low[- ]stock|almost (?:out|sold out)|need(?:s)? (?:restocking|to be restocked))\b/i
const ASKS_LIST = /^(?:(?:so|and|ok(?:ay)?|hey|hi)\b[, ]*)*(?:what|which|show|list|is|are|any|tell me|give me|how many)\b/i
/** Other things that run out. */
const NOT_STOCK = /\b(?:plan|trial|credits?|tokens?|time|money|budget|patience|customers?|subscribers?|contacts?|people|coupons?|contracts?)\b/i

/** "Are helmets running low", "… in Berlin": one product, kind or place, which the list does not answer. */
const OF_WHICH = /\b(?!(?:products?|items?|things?|anything|something|everything|goods|stock|stocks?|inventory|skus?|variants?|is|are|be|been|was|we|i|me|my|our|us|you|do|does|have|has|got|that|which|what|the|a|an|any|all|of|to|in|on|at|and|so|ok|okay|there|this|it|them|those|these|right|now|today|currently|moment|soon|still|about|getting|list|show|tell|give|see|many|how|please|shop|store|warehouse|or|out|nearly|almost|low|need|needs|restocking|reordering|reorder|must|should|critically|very|really|most|worst|first|week|for)\b)[a-z]{3,}\b/i

/** The job a request asks for, or null. */
export function jobAsked(text: string, now: Date): JobAsk | null {
  const t = plain(text)
  const coupon = couponAsked(t, now)
  if (coupon) return coupon
  if (LOW_STOCK.test(t) && ASKS_LIST.test(t) && !OTHER_THING.test(t) && !NOT_STOCK.test(t) && !OF_WHICH.test(t.replace(LOW_STOCK, ' ').replace(ASKS_LIST, ' ')) && !/^(?:how (?:do|can|should)|what (?:should|can|do) (?:i|we))\b|\bof (?:those|these|them)\b/i.test(t)) return { job: 'low-stock' }
  const undo = undoAsked(t)
  if (undo) return undo
  const ship = shipAsked(t)
  if (ship) return ship
  if (asksForToday(t)) return { job: 'today' }
  const order = orderNamed(t)
  if (!order || (/\bhow (?:many|much)\b/i.test(t) && !(order.by === 'number' && /^how much (?:was|is|did)\b/i.test(t))) || (OTHER_THING.test(t) && !(order.by === 'number' && ASKS_ABOUT.test(t)))) return null
  const found = (): JobAsk => {
    const at = order.by === 'number' ? ORDER_NUMBER.exec(wholeNumbers(t)) : null
    const also = at ? otherNumbers(wholeNumbers(t).slice(at.index + at[0].length)).map((number) => `Where is order ${number}?`) : []
    return { job: 'find-order', order, ...(also.length ? { also } : {}) }
  }
  // "How did our last sale do" is about a sale, not an order to look up.
  if (order.by === 'latest' && !/\border\b/i.test(t) && !/^(?:find|show|open|see|view)\b/i.test(t)) return null
  // A number names the order, however it is asked for, unless something is to be done with it or has happened to it.
  if (order.by === 'number') return /\b(?:should|how do|how can)\b/i.test(t) || (DOES_MORE.test(t) && !ASKS_ABOUT.test(t)) ? null : found()
  // "Orders from Amazon last month" is a figure: without a number an order is found by its customer, or as the last one.
  return FIND.test(t) || /^(?:the |all |my )?(?:last |latest )?orders? (?:from|by|of|for)\b|^(?:the |my |our )?(?:last|latest|newest|most recent) order\b/i.test(t) ? found() : null
}

const UNDO_LEAD = "(?:(?:please|pls|hi|hello|hey|ok|okay|and|then|now|also|just|actually|no|sorry|wait|i mean(?:t)?|but|so|kindly|let's|da ?vinci|can (?:you|u|we|i)|could (?:you|u|we|i)|would (?:you|u)|(?:i |we )?(?:want|need|would like|'d like|have) (?:you )?to|i'd like (?:you )?to)[,.!]? )*"
const REFUNDS = new RegExp(`^${UNDO_LEAD}(?:(?:a |make a |do a |issue a |partial(?:ly)? |full(?:y)? |(?:process|put through|start|arrange|create) (?:a |the )?)*(?:refund|refnd|refud|reimburse)\\b|give (?:back|a refund)\\b|give (?!me\\b|us\\b|customers\\b|shoppers\\b|people\\b)(?:[\\p{L}']+ ){0,3}(?:[$€£]?\\d[\\d.,]*|half|the money|his money|her money|their money)(?: \\p{L}+)? back\\b)`, 'iu')
/** "Stop order 128872 from shipping", not "stop" alone, nor "stop order emails". */
const CANCELS = new RegExp(`^${UNDO_LEAD}(?:(?:cancell?|void)\\b|stop (?=(?:the |my |this )?order (?:number )?#?\\d|(?:the |my |this )order(?: from (?:shipping|going out))?[.!]*$))`, 'i')
const UNDOES = new RegExp(`${REFUNDS.source}|${CANCELS.source}`, 'iu')

/** "… 128873 and 128872": the orders named after the first. */
const otherNumbers = (tail: string): string[] =>
  [...(/^(?:(?:\s*(?:,|and|&|\+|plus)\s*(?:order\s*)?#?\s?(?:[a-z]{2,5}-)?\d{4,}|\s+#?\d{5,})(?![\d.]))+/i.exec(tail)?.[0] ?? '').matchAll(/(?:[a-z]{2,5}-)?\d{4,}/gi)].map((match) => match[0])

/** "… and $20 on order 128869", "… and cancel order 128869": requests of their own. */
const AND_ANOTHER = /\s*(?:,|;|\band\b|&|\bthen\b)+\s*(?=(?:(?:refund|cancell?|void|mark|ship|fulfill?|dispatch)\b|[$€£]\s?\d|\d{1,3}\s?%|half\b)[^,;]*?#?\d{4,})/i

/** A refund or a cancellation. Every word of it is accounted for: what is not is asked about, and nothing is prepared on a guess. */
function undoAsked(text: string): JobAsk | null {
  const whole = wholeNumbers(text).replace(NOT_THIS, ' ').replace(/\s+/g, ' ').trim()
  // "Cancel and refund order 128872" is one order.
  const parts = whole.split(AND_ANOTHER)
  const [head, ...rest] = /\d{4,}/.test(parts[0]!) || customerNamed(parts[0]!) ? parts : [whole]
  let t = withoutReason(head!)
  const cancels = CANCELS.test(t)
  if ((!cancels && !REFUNDS.test(t)) || /\b(?:policy|policies|rules?|report|settings?|subscriptions?|rate|campaigns?)\b/i.test(t)) return null
  if (/\b(?:e-?mails?|notifications?|confirmations?)\b/i.test(t) && !ORDER_NUMBER.test(t)) return null
  // "Cancel the refund on order 128867": the refund, not the order.
  if (cancels && /\bcancell? (?:the |that |this |my )?refund\b/i.test(t)) return null
  // "Refund 128873": a number as long as an order's is one.
  if (!ORDER_NUMBER.test(t)) t = t.replace(/^(.*?\b(?:refund|refnd|cancell?|void) )(\d{5,})\b/i, '$1order $2')
  let order = orderNamed(t)
  // "Can I refund an order after 30 days?": how it works.
  if (!order && /^\W*can (?:i|we)\b/i.test(t)) return null
  // "Refund it" can only be an order. "Cancel it" can be a campaign, a coupon or a subscription.
  if (!order && !/\borders?\b/i.test(t) && (cancels || !/\b(?:it|this|that|one)\b/i.test(t))) return null

  const left = besideOrder(t, order)
  const beside = says(left) ? tidy(left) : ''
  // "The last order for a scooter": which one that is, is not known.
  if (order?.by === 'latest' && beside && !/^(?:partial(?:ly)?)$/i.test(beside)) order = null

  const verb = cancels ? 'cancel' : 'refund'
  // Only a whole order can be cancelled: "half of it" and "$20 of it" are said not to be.
  const inReason = cancels ? null : muchInReason(head!)
  let much: ReturnType<typeof howMuch> = !cancels ? howMuch(t) : { amount: null, ...(order && !beside && (shareIn(t) || (amountIn(t) && !/\bfor [$€£]/i.test(t))) ? { unclear: 'part of it' } : {}) }
  // "She only wants $20 back", "…, $5": one amount in the reason is it; "only the pump" is asked about.
  if (inReason && much.amount === null && !much.part && !much.unclear) {
    const own = howMuch(`refund ${/(?:[$€£]?\d[\d.,]*|half)(?: (?:dollars|bucks))?$/i.exec(inReason.replace(/[.!?]+$/, ''))?.[0] ?? inReason} on order 1`)
    much = own.amount !== null ? { amount: own.amount } : own.part ? { amount: null, part: own.part } : { amount: null, unclear: inReason }
  }
  // "Order 128870, shipping only": the shipping is all that is named beside the order.
  if (!cancels && much.amount === null && !much.part && !much.unclear && !beside && !KEEPS_SHIPPING.test(t) && new RegExp(`(?<!\\b(?:including|incl\\.?|inclusive of|plus|with|and) (?:the )?)\\b${SHIPPING}\\b`, 'i').test(t)) much = { amount: null, part: 'shipping' }
  // Cancelling is of a whole order: only a part that is named is refused, not a reason or a channel.
  const partly = !cancels || /\b(?:cancell?|void) (?:the |a |an |one |two |\d )?(?!order\b|it\b|this\b|that\b)[\p{L}' -]{3,40}? (?:on|from|in|of) (?:the |my |this )?(?:order\b|#)|\b(?:only|just|part|item|items|except|everything but|half|some)\b/iu.test(t)
  if (much.amount === null && !much.part && !much.unclear && beside && order && partly) much = { ...much, unclear: beside }

  // More than one order, or both things at once: the first is done, the rest is offered after it, for as much.
  const first = ORDER_NUMBER.exec(t)
  const share = typeof much.part === 'number' ? (much.part === 0.5 ? 'half of ' : `${Math.round(much.part * 1000) / 10}% of `) : ''
  const each = much.part === 'shipping' ? 'the shipping on ' : much.part === 'not-shipping' ? 'everything but the shipping on ' : much.amount ? `$${much.amount} on ` : share
  const more = (first ? otherNumbers(t.slice(first.index + first[0].length)) : []).filter((number) => Number(number) !== much.amount).map((number) => `${verb} ${each}order ${number}`)
  const number = order?.by === 'number' ? order.number : null
  const both = number && cancels && /\bcancell?(?:,| and| &) refund\b|\b(?:and|then) (?:(?:issue|give|do|process|make) )?(?:(?:her|him|them|the customer) )?(?:a |the )?(?:full )?refund\b/i.test(t) ? [`refund order ${number}`]
    : number && !cancels && /\brefund(?:,| and| &) cancell?\b|\band cancell? (?:it|this|that)\b/i.test(t) ? [`cancel order ${number}`] : []
  const also = [...both, ...more, ...rest.map((part) => (/^(?:refund|cancell?|void|mark|ship|fulfill?|dispatch)\b/i.test(part) ? part : `${verb} ${part}`))]
  // The numbers of the other orders are no part of this one.
  const own = more.length || both.length ? tidy(beside.replace(/\b(?:and|then|refund|cancell?|issue|give|do|process|make|a|the|her|him|them|customer|full|it|this|that)\b|[,&+]/gi, ' ').replace(/\s+/g, ' ').trim()) : beside
  if (much.unclear && much.unclear === beside && !own) much = { amount: null }
  return { job: cancels ? 'cancel-order' : 'refund-order', order, ...much, ...(own && !much.unclear ? { beside: own } : {}), ...(also.length ? { also } : {}) }
}

// ── Marking orders as shipped ────────────────────────────────────────────────

const SENT = '(?:shipp?ed(?: out)?|sent(?: out)?|dispatched|fulfill?ed)'
/** "Mark order 128874 as shipped", "set the status of these to fulfilled". */
const MARKS = new RegExp(`^${UNDO_LEAD}(?:mark|set|flag|update|change|record)\\b(?=.*\\b${SENT}\\b)`, 'i')
/** "Ship order 128874", "fulfil these". */
const SHIPS = new RegExp(`^${UNDO_LEAD}(?:partial(?:ly)? |partly )?(?:ship|fulfill?|dispatch|send out)\\b (?=.*(?:\\borders?\\b|#?\\d{4,}|\\b(?:it|this|that|them|these|those|both|everything)\\b))`, 'i')
/** "I've shipped order 128874", "send order 128874": meant so only with nothing more in it. "Send order 128874 a reminder" is not. */
const SAYS_SENT = new RegExp(`^${UNDO_LEAD}(?:(?:i|we)(?:'ve| have)? (?:just |already |now )*${SENT}|send) (?=(?:the |my )?(?:orders? )?#?\\d{4,}|(?:the |my )?orders? (?:for|from) )(?!.*\\?)`, 'i')
const NOT_SENT = /\b(?:not|un)[- ]?(?:yet )?(?:shipp?ed|sent|fulfill?ed|dispatched)\b/i
const PARTLY = /\b(?:half|part(?:ial(?:ly)?|ly)?|some)\b/i
const FEW: Record<string, number> = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 }
const NTH: Record<string, number> = { first: 1, second: 2, '2nd': 2, third: 3, '3rd': 3, fourth: 4, '4th': 4, fifth: 5, '5th': 5 }
const SOME = `(?:${Object.keys(FEW).join('|')}|\\d{1,2})`
const howMany = (word: string): number => FEW[word.toLowerCase()] ?? Number(word)
/** "It", "these three", "all four", "both", "the first two", "the second one". */
const SHOWN = new RegExp([
  `\\bthe (?:first|top) (${SOME})\\b(?: (?:orders|ones))?`,
  `\\bthe (${Object.keys(NTH).join('|')}) (?:order|one)\\b`,
  '\\b(both)\\b(?: of (?:them|these|those))?(?: orders)?',
  `\\b(?:all|these|those|the) (${SOME})\\b(?: of (?:them|these|those)| orders| ones)?`,
  '\\ball (?:of )?(?:them|these|those)\\b(?: orders)?|\\b(?:it|this|that|them|these|those)\\b(?: all\\b)?(?: (?:orders?|ones?)\\b)?|^all$',
].join('|'), 'i')
/** "The other two", "the rest": of what is not said. */
const OTHERS = /\bthe (?:rest|others?)\b/i

/** The carrier and the tracking number that were said, and the request without them. Digits of a tracking number are no order. */
function parcelSaid(text: string): { carrier: string | null; tracking: string | null; rest: string } {
  let rest = text
  let tracking: string | null = null
  const carrier = new RegExp(`\\b(${CARRIERS.join('|')})\\b`, 'i').exec(rest)?.[1] ?? null
  // Dictated, a tracking number comes in pieces: "1Z 999 AA1 0123".
  const PIECES = '((?:[a-z]{0,4}\\d[a-z0-9-]*|[A-Z]{1,4}(?= ?\\d))(?: (?:[a-z]{0,4}\\d[a-z0-9-]*|[A-Z]{2,4}(?=\\b)))*)'
  const said = new RegExp(`,? *\\b(?:(?:and|with|the|its|a|using) )*(?:tracking|consignment|waybill)(?: (?:number|code|no\\.?|nr\\.?|id))?(?: is)? ?:? ?#?${PIECES}`, 'i').exec(rest)
    ?? (carrier ? new RegExp(`\\b${carrier}\\b,? #?((?=[a-z0-9-]*\\d{4})[a-z0-9-]{8,})\\b`, 'i').exec(rest) : null)
  if (said) {
    tracking = said[1]!.replace(/ /g, '').toUpperCase()
    rest = rest.replace(said[0], carrier && said[0].toLowerCase().startsWith(carrier.toLowerCase()) ? ` ${carrier} ` : ' ')
  }
  if (carrier) rest = rest.replace(new RegExp(`,? *(?:\\b(?:and|with|via|by|using|through|on|carrier(?: is)?)\\b ?:? ?)*\\b${carrier}\\b`, 'i'), ' ')
  rest = rest.replace(/,? *\b(?:(?:and|but|with|has|there's|there is) )*(?:no|without|with)(?: (?:a|any|the))? tracking(?: (?:number|code|info(?:rmation)?))?\b/i, ' ')
  return { carrier: carrier && CARRIERS.find((name) => name.toLowerCase() === carrier.toLowerCase())!, tracking, rest: rest.replace(/\s+/g, ' ').replace(/ ,/g, ',').trim() }
}

const EXCEPT = /,? *\b(?:except(?: for)?|but not|excluding|without|apart from|other than|not|but) (?:orders? )?(#?\d{4,}(?:(?:,| and|, and| or) #?\d{4,})*)/i
const SPAN = /#?\b(\d{4,}) ?(?:to|through|thru|until|till|-|–) ?#?(\d{4,})\b/i
const NUMBERS = /(\borders? (?:numbers? )?#?|#)?\b((?:[a-z]{2,5}-)?\d{4,})\b/gi
/** The order numbers of a request: listed, or from the one to the other. Null for a span that makes no sense. */
function numbersIn(t: string): string[] | null {
  const span = SPAN.exec(t)
  const between: string[] = []
  if (span) {
    const [from, to] = [Number(span[1]), Number(span[2])]
    if (to < from || to - from > 200) return null
    for (let number = from; number <= to; number++) between.push(String(number))
  }
  const named = [...(span ? t.replace(span[0], ' ') : t).matchAll(NUMBERS)].filter(([, lead, number]) => lead || !/^20\d\d$/.test(number!)).map(([, , number]) => number!.toUpperCase())
  const first = ORDER_NUMBER.exec(t)
  const short = !named.length && !between.length && first ? [(first[1] ?? first[2] ?? first[3])!.toUpperCase()] : []
  return [...new Set([...between, ...named, ...short])]
}

/** What a request to ship says beside its orders: "the wrist guards", "tomorrow", "half". */
function besideShipment(text: string, orders: OrdersNamed | null): string {
  let t = text
  if (orders?.by === 'customer') t = t.replace(new RegExp(`${orders.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:'s?)?`, 'i'), ' ').replace(new RegExp(`\\b(?:${LAST} )?(?:orders?|one)\\b`, 'i'), ' ')
  if (orders?.by === 'latest') t = t.replace(new RegExp(`\\b${LAST} (?:order|sale|one)\\b`, 'i'), ' ')
  if (orders?.by === 'shown') t = t.replace(SHOWN, ' ')
  if (orders?.by === 'numbers') t = t.replace(SPAN, ' ').replace(NUMBERS, ' ').replace(ORDER_NUMBER, ' ').replace(/\b(?:both|all)\b/gi, ' ')
  if (orders?.by === 'all') t = t.replace(/\b(?:all|every|each|everything|any|open|unshipp?ed|unfulfilled|pending|remaining|outstanding|waiting|ready)\b/gi, ' ').replace(/\bto (?:be )?(?:ship(?:ped)?|sent?|fulfill?(?:ed)?)\b/gi, ' ')
  return t.replace(COURTESY, ' ').replace(/\b(?:mark|ship|status(?:es)?|parcels?|packages?|shipments?|numbers?|items? (?:in|on|of|from)(?= *$))\b/gi, ' ').replace(/[,–&+/-]+/g, ' ').replace(/\s+/g, ' ').trim()
}

/** "Mark orders 128874 and 128873 as shipped": which ones, and how they went. Nothing is taken to be all of them. */
function shipAsked(text: string): JobAsk | null {
  const told = SAYS_SENT.test(text)
  if (!told && !MARKS.test(text) && !SHIPS.test(text)) return null
  if (NOT_SENT.test(text) || OTHER_THING.test(text) || /\b(?:tickets?|messages?|settings?|rates?|labels?|invoices?|quotes?)\b/i.test(text)) return null
  const [head, ...others] = wholeNumbers(text).split(/\s*(?:,|;|\band\b|&|\bthen\b)+\s*(?=(?:refund|cancell?|void)\b)/i)
  const { carrier, tracking, rest } = parcelSaid(head!)
  const asked = withoutReason(rest.replace(told ? SAYS_SENT : MARKS, ' ').replace(SHIPS, ' ').replace(new RegExp(`\\b(?:(?:as|to|is|are|be|been|being|having|has|have) )*(?:now |already )?${SENT}\\b`, 'gi'), ' ').replace(/\s+/g, ' ').trim())
  const except = EXCEPT.exec(asked)?.[1]?.match(/\d{4,}/g) ?? undefined
  const t = asked.replace(EXCEPT, ' ').replace(/\s+/g, ' ').trim()
  const numbers = numbersIn(t)?.filter((number) => !except?.includes(number)) ?? null
  const shown = SHOWN.exec(t)
  const name = customerNamed(t) ?? customerNamed(`refund ${t}`)
  let orders: OrdersNamed | null = null
  if (numbers?.length) orders = { by: 'numbers', numbers }
  else if (numbers && name) orders = { by: 'customer', name, ...(LATEST_ORDER.test(t) ? { latest: true as const } : /\borders\b/i.test(t) ? { all: true as const } : {}) }
  else if (LATEST_ORDER.test(t) && !LAST_OF.test(t)) orders = { by: 'latest' }
  else if (numbers && shown) {
    const [, first, nth, both, count] = shown
    orders = { by: 'shown', ...(first ? { first: howMany(first) } : nth ? { nth: NTH[nth.toLowerCase()]! } : both ? { count: 2 } : count ? { count: howMany(count) } : {}) }
  } else if (/\b(?:all|every|each|any)\b.*\borders?\b|\beverything\b/i.test(t)) orders = { by: 'all' }
  // "Mark it as sent" may be a campaign: only "shipped" says a parcel by itself. "Can we ship to Canada?" names no order.
  if ((!orders || orders.by === 'shown') && !/\border/i.test(text)) {
    if (/\bsent\b/i.test(text)) return null
    if (!orders && !OTHERS.test(t) && !new RegExp(`^${UNDO_LEAD}mark (?:as )?(?:shipp?ed|fulfill?ed|dispatched)`, 'i').test(text)) return null
  }
  if (!orders && /^\W*(?:can|could|do|should) (?:i|we)\b/i.test(text)) return null
  const left = besideShipment(t, orders)
  const by = !!orders && says(left) && new RegExp(`\\b(?:via|by|using|through|with(?! (?:the|a|an|her|his|their|my|our)\\b)) ${tidy(left).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[.!]*$`, 'i').test(t)
  const two = CARRIERS.some((name) => tidy(left).toLowerCase().endsWith(name.toLowerCase()))
  const unclear = numbers === null ? 'that span of orders' : PARTLY.test(head!) ? 'part of an order' : two ? 'two carriers' : by || !says(left) ? undefined : orders ? tidy(left) : tidy(t)
  if (told && (unclear || !orders)) return null
  return {
    job: 'ship-orders', orders, ...(except && orders?.by !== 'numbers' ? { except } : {}), carrier, ...(by && !two ? { noCarrier: tidy(left) } : {}), tracking,
    ...(unclear ? { unclear } : {}), ...(others.length ? { also: others } : {}),
  }
}

// ── The answer to "Which order?" and "How much off?" ─────────────────────────

const NOT_A_NAME = /\b(?:don't|know|hold|wait|sales|revenue|today|yesterday|tomorrow|moment|minute|second|sorry|never ?mind|forget|nothing|yes|yeah|no|nope|ok(?:ay)?|help|hello|hi|hey|thanks?|later|maybe|sure|stop|skip|none|all|any|policy|refunds?|cancel|orders?|what|why|how|who|when|where|which|show|take|open|the|my|a|an|it|that|this)\b/i
const BARE_NUMBER = /^(?:(?:it's|its|for|from|the|order|number|no\.?) )*#?((?:[a-z]{2,5}-)?\d{3,})$/i
const BARE_NAME = /^(?:it's |from |for )?([\p{L}][\p{L}'.-]*(?: [\p{L}][\p{L}'.-]*){0,2})$/u

/** The job `said` asked for, with the answer to the one question it was waiting on. Null when `answer` is no answer to it. */
export function answerJob(said: string, slot: string, answer: string, now: Date): JobAsk | null {
  const ask = jobAsked(said, now)
  const t = plain(answer).replace(/[?!.]+$/, '').replace(/^please,? |,? (?:please|thanks|thank you)$/gi, '')
  if (!ask || ABOUT_ONE.test(t)) return null
  if (ask.job === 'new-coupon') return answerCoupon(ask, slot, t, now)
  if (ask.job === 'ship-orders') {
    const person = BARE_NAME.exec(t)?.[1]
    const named = /^#?(?:[a-z]{2,5}-)?\d{3,}\b/i.test(t) ? `orders ${t}` : person && !NOT_A_NAME.test(t) && isName(person.replace(/'s$/, '').split(' ')) ? `${person.replace(/'s$/, '')}'s order` : t
    const next = shipAsked(`mark ${named} as shipped`)
    return next?.job === 'ship-orders' && next.orders ? { ...next, carrier: next.carrier ?? ask.carrier, tracking: next.tracking ?? ask.tracking } : null
  }
  if (!('order' in ask) || ask.job === 'find-order') return null
  // An answer that is a request of its own wins: "actually cancel order 128873", said to "Which order should I refund?".
  const fresh = undoAsked(t)
  if (fresh && 'order' in fresh && fresh.order) return fresh.job === ask.job && 'amount' in fresh && fresh.amount === null && !fresh.part && !fresh.unclear ? { ...ask, ...fresh, amount: ask.amount, ...(ask.part ? { part: ask.part } : {}) } : fresh
  const refunds = ask.job === 'refund-order'
  // "Order 128873, but cancel it": the other of the two, in words that were not read. It is asked again, never done.
  if (refunds ? /\bcancell?\b/i.test(t) : /\brefund\b/i.test(t)) return null
  if (slot === 'amount') {
    const { unclear: _asked, part: _part, ...known } = ask
    if (/^(?:(?:yes|yeah|ok|just|please|refund|give|make it)\b[, ]*)*(?:(?:it|them) )?(?:all(?: of it)?|everything|(?:a |the |in )?full(?: (?:amount|refund))?|the (?:rest|whole (?:thing|amount|order))|the lot)$/i.test(t)) return { ...known, amount: null }
    const bare = /^(?:just |only )?(\d{1,6}(?:\.\d{1,2})?)$/.exec(t)?.[1]
    const much = bare ? { amount: Number(bare) } : howMuch(t)
    return much.amount || ('part' in much && much.part) ? { ...known, ...much } : null
  }
  // "Chloe Rogers, the last one", "order 128870, only the pump": read as the whole request it completes, words left over and all.
  const latest = new RegExp(`^(?:(.+?)(?:'s?)?,? (?:the |her |his |their )?${LAST}(?: (?:one|order))?|(?:the )?${LAST}(?: (?:one|order))?,? (?:from |by |of |for )?(.+))$`, 'i').exec(t)
  const theirs = (latest?.[1] ?? latest?.[2])?.replace(/^(?:from|for|by) /i, '')
  if (theirs && isName(theirs.split(' '))) return { ...ask, order: { by: 'customer', name: theirs, latest: true } }
  if (ORDER_NUMBER.test(t) || /^#?\d{4,}\b/.test(t)) {
    const whole = undoAsked(`${refunds ? 'refund' : 'cancel'} ${/^\d/.test(t) ? 'order ' : ''}${t}`)
    if (whole && (whole.job === 'refund-order' || whole.job === 'cancel-order') && whole.order) return { ...ask, ...whole, ...(whole.amount === null && !whole.part && !whole.unclear ? { amount: ask.amount, ...(ask.part ? { part: ask.part } : {}) } : {}) }
  }
  const number = BARE_NUMBER.exec(wholeNumbers(`order ${t.replace(AMOUNT, ' ').replace(/\b(?:instead|please|then)\b/gi, ' ').replace(/[\s,;]+(?:for|of|with)?\s*$/i, '')}`).replace(/\s+/g, ' ').replace(/^order (?=order\b|(?:it's|its|for|from|the|number)\b)/i, '').trim())?.[1]
  const name = NOT_A_NAME.test(t) ? undefined : BARE_NAME.exec(t)?.[1]?.replace(/'s$/, '')
  const order: OrderNamed | null = number ? { by: 'number', number: number.toUpperCase() }
    : orderNamed(t) ?? (/^(?:(?:the|my) )?(?:last|latest|newest|most recent)(?: (?:one|order))?$/i.test(t) ? { by: 'latest' } : name ? { by: 'customer', name } : null)
  if (!order) return null
  if (!refunds) return { ...ask, order }
  // "Order 128872, just the shipping", "128872, $20": how much is said with the order.
  const much = howMuch(t)
  return { ...ask, order, ...(much.amount || much.part || much.unclear ? { ...much } : {}) }
}

/** "January 31" is until then; "Dec 28 to Dec 30" and "Monday - Friday" are from the one to the other; "never" is no end. */
function datesAnswer(t: string): string {
  if (/^(?:no end(?: date)?|never|none|no|open|forever|always)$/i.test(t)) return 'with no end date'
  const span = /^(?:from |between )?(.{3,25}?)(?: ?(?:to|until|till|through|and|–|-) ?)(.{3,25})$/i.exec(t)
  if (span) return `from ${span[1]} to ${span[2]}`
  if (/^(?:a|an|one|two|three|four|five|six|seven|ten|\d{1,3}) (?:day|week|month|year)s?$/i.test(t)) return `for ${t}`
  return /^(?:until|till|from|starting|for|on|by|through|to|this|rest)\b/i.test(t) ? t : `until ${t.replace(/^next (?=\w+day\b)/i, '')}`
}

/** The answer read as a coupon of its own, laid over the first request: "15% until Sunday, code XMAS15" says three things. */
function answerCoupon(ask: Extract<JobAsk, { job: 'new-coupon' }>, slot: string, t: string, now: Date): JobAsk | null {
  if (/\b(?:revenue|sales|profit)\b/i.test(t)) return null
  const bare = slot === 'code' ? `code ${t.replace(/^(?:(?:use|try|make it|call it|the code|code|with|then|ok|okay)\b[ :]*)+/i, '')}` : /^\d{1,3}(?:[.,]\d{1,2})?$/.test(t) && slot === 'off' ? `${t}%` : slot === 'dates' ? datesAnswer(t) : t
  const more = couponAsked(COUPON.test(bare) && MAKES.test(bare) ? bare : `create a coupon ${bare}`, now)
  if (more?.job !== 'new-coupon') return null
  const dated = !!more.ends || more.starts !== isoDate(now)
  if (slot === 'code') return more.code ? { ...ask, code: more.code } : null
  if (slot === 'off' ? !more.off : !dated && !NO_END.test(bare)) return null
  return {
    ...ask,
    off: more.off ?? ask.off,
    code: more.code ?? ask.code,
    // "Until January 31", to a question about "from Dec 30 until Dec 28": the start stays the one that was given.
    ...(dated || more.unread || NO_END.test(bare) ? { starts: more.starts === isoDate(now) && !/\b(?:from|start\w*|today|now)\b/i.test(bare) && (!more.ends || more.ends >= ask.starts) ? ask.starts : more.starts, ends: more.ends, unread: more.unread } : {}),
    limit: more.limit ?? ask.limit,
    freeShipping: more.off ? more.freeShipping : ask.freeShipping,
    unused: [...new Set([...ask.unused, ...more.unused])],
  }
}
