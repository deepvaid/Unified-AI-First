// How a request is put into plain words before a job reads it. Pure — see tests/davinci/products.test.ts.

import { HELLO } from './ship.ts'

/** Numbers as words. */
export const COUNTS: Record<string, number> = {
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
/** One space between words, plain apostrophes, dictated amounts as digits. */
export const plain = (text: string): string => text.trim().replace(/[’‘]/g, "'").replace(/\s+/g, ' ').replace(IN_WORDS, inDigits)

/** Ends a request, and nothing of it. */
const GOODBYE = /(?:[ ,]+(?:please|pls|plz|thanks?(?: you)?(?: (?:so|very) much)?|thx|cheers|mate|for (?:me|us|now|the moment|the time being)|if (?:you|that)(?: can|'s ok(?:ay)?| is ok(?:ay)?)?|right (?:away|now)|straight ?away|asap|immediately|today|from now on|now|then|instead|again please))+$/i
const CAN_YOU = /^(?:(?:can|could|will|would) (?:you|u|we|i)(?: please| just| also| maybe)*|(?:i|we) (?:want|need|would like|'d like) (?:you )?to|i'd like (?:you )?to|we'd like to|go ahead and|let's|lets|help me(?: to)?)[ ,]+/i

/** The request itself: without its greeting, "can you" and "please", the full stop at its end, or two spaces in it. */
export function request(text: string): string {
  let t = plain(text).replace(/\p{Extended_Pictographic}|\uFE0F/gu, ' ').replace(/\s+/g, ' ').replace(/[\s.!?,;:]+$/, '').trim()
  for (let before = ''; before !== t;) {
    before = t
    t = t.replace(HELLO, '').replace(CAN_YOU, '').replace(GOODBYE, '').replace(/[\s.!?,;:]+$/, '').trim()
  }
  return t
}
