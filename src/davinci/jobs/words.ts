// How a request is put into plain words before a job reads it, and the words the readers share. Pure — see
// tests/davinci/goods.test.ts.

import { HELLO } from './ship.ts'

/** Numbers as words. */
export const COUNTS: Record<string, number> = {
  a: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
  twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
}
const ONES = 'one|two|three|four|five|six|seven|eight|nine'
const TEENS = 'ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen'
const TENS = 'twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety'
const UNDER_100 = `(?:(?:${TENS})(?:[- ](?:${ONES}))?|${TEENS}|${ONES})`
const HUNDREDS = `(?:(?:a |\\d{1,2} |${UNDER_100} )?hundred(?:(?: and)? ${UNDER_100})?)`
const THOUSANDS = `(?:(?:a |\\d{1,3} |${HUNDREDS} |${UNDER_100} )?thousand(?:,?(?: and)? (?:${HUNDREDS}|${UNDER_100}))?)`
const IS_MONEY = '(?= ?(?:dollars?|bucks|usd|percent|per cent|%))'
/** "Twenty five", "a hundred and twenty", "two thousand": of more than one word. "Fifteen percent", "four twenty nine dollars": before an amount. */
const IN_WORDS = new RegExp(`[“"][^“”"]*[”"]|\\b(?:(?:${ONES}) (?:(?:${TENS})(?:[- ](?:${ONES}))?|${TEENS})${IS_MONEY}|${THOUSANDS}|${HUNDREDS}|(?:${TENS})[- ](?:${ONES})|${UNDER_100}${IS_MONEY})\\b`, 'gi')
function inDigits(words: string): string {
  const said = words.toLowerCase().split(/[- ,]+/).filter((word) => word && word !== 'and')
  // "Four twenty nine dollars" is $429.
  if (said.length > 1 && COUNTS[said[0]!]! < 10 && !/hundred|thousand/.test(said[1]!)) return String(COUNTS[said[0]!]! * 100 + said.slice(1).reduce((sum, word) => sum + COUNTS[word]!, 0))
  let total = 0
  let part = 0
  for (const word of said) {
    if (word === 'hundred') part = (part || 1) * 100
    else if (word === 'thousand') { total += (part || 1) * 1000; part = 0 }
    else part += COUNTS[word] ?? Number(word)
  }
  return String(total + part)
}
/** One space between words, plain apostrophes, dictated numbers as digits. A name in quotes stays as it is. */
export const plain = (text: string): string => text.trim().replace(/[’‘]/g, "'").replace(/\s+/g, ' ').replace(IN_WORDS, (said) => (/^[“"]/.test(said) ? said : inDigits(said)))

/** How many of something. */
export const COUNT = `(?:\\d+(?:,\\d{3})*(?![\\d.%-]|[a-z])|(?:a|one|two|three|half a) dozen|${Object.keys(COUNTS).filter((word) => word !== 'a').join('|')}|a couple|all(?: of)?(?: the| my| our)?|every|everything|half(?: of)?(?: the)?)`
export function countOf(said: string | undefined): number | 'all' | null {
  if (!said) return null
  const t = said.toLowerCase().trim()
  if (/^(?:all|every)/.test(t)) return 'all'
  if (t === 'half a dozen') return 6
  const dozen = /^(a|one|two|three) dozen$/.exec(t)?.[1]
  if (dozen) return COUNTS[dozen]! * 12
  if (t === 'a couple') return 2
  if (/^\d/.test(t)) return Number(t.replace(/,/g, ''))
  return COUNTS[t] ?? null
}

const DAY = '(?:mon|tues|wednes|thurs|fri|satur|sun)day'
/** A time to come, or a condition. A button does its work when it is pressed: nothing waits for this. */
export const LATER = new RegExp(`\\b(?:tomorrow|tonight|later|soon|next (?:week|month|year|time|season|${DAY})|(?:on|by|from|this|until|till|til) (?:${DAY}|weekend)|(?:as soon as|once|when|after) (?:it|they|the \\S+|we|i|you) (?:arrives?|comes?|gets?|lands?|is|are|have|has)|until|till|til|if|unless|in (?:an?|one|two|three|\\d+) (?:day|week|month|hour)s?)\\b`, 'i')

/** Ends a request, and nothing of it. */
const GOODBYE = /(?:[ ,]+(?:please|pls|plz|thanks?(?: you)?(?: (?:so|very) much)?|thx|cheers|mate|for (?:me|us|now|the moment|the time being)|if (?:you|that)(?: can|'s ok(?:ay)?| is ok(?:ay)?)?|right (?:away|now)|straight ?away|asap|immediately|today|from now on|now|then|instead|again please))+$/i
const CAN_YOU = /^(?:(?:can|could|will|would) (?:you|u|we|i)(?: please| just| also| maybe)*|(?:i|we) (?:want|need|would like|'d like) (?:you )?to|i'd like (?:you )?to|we'd like to|go ahead and|let's|lets|help me(?: to)?)[ ,]+/i

/** A courtesy, and nothing a sentence can end in: "closed today", "shop now" and "thank you" are said to customers too. */
const PLEASE = /[ ,]+(?:please|pls|plz)$/i

/**
 * The request itself: without its greeting, "can you" and "please", the full stop at its end, or two spaces in it.
 * `toItsEnd`: what stands last can be what is meant ("who ordered today", "saying thank you"), and only a "please" goes.
 */
export function request(text: string, toItsEnd = false): string {
  let t = (toItsEnd ? plain(text) : plain(text).replace(/\p{Extended_Pictographic}|\uFE0F/gu, ' ')).replace(/\s+/g, ' ').replace(/[\s.!?,;:]+$/, '').trim()
  for (let before = ''; before !== t;) {
    before = t
    t = t.replace(HELLO, '').replace(CAN_YOU, '').replace(toItsEnd ? PLEASE : GOODBYE, '').replace(/[\s.!?,;:]+$/, '').trim()
  }
  return t
}

/** An answer is a few words: more is a message of its own. */
export const isShort = (text: string, most = 9): boolean => text.split(/\s+/).length <= most

/** Puts right what was just said: "…, no wait, 12", "…, I mean SoHo". */
export const CORRECTS = /^(?:(?:no|nope|wait|sorry|oops|actually|rather|or rather|i mean|i meant|make (?:it|that)|that should be)\b[ ,]*)+/i

/** Quoted names stand still while a sentence is read: a name can have "from", a comma or a number in it. */
export function masked(text: string): { t: string; back: (part: string) => string } {
  const names: string[] = []
  const t = text.replace(/[“"]([^“”"]+)[”"]/g, (_, name: string) => `NAME${String.fromCharCode(64 + names.push(name))}NAME`)
  return { t, back: (part) => part.replace(/NAME([A-Z])NAME/g, (_, letter: string) => `“${names[letter.charCodeAt(0) - 65]}”`) }
}
