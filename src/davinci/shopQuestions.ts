// Two questions about the shop whose answer is better shown than told: what needs doing today, and what sells
// best. The advisor still answers them; these only say which card stands under its words. Whole questions only:
// anything more specific ("top sellers on Amazon last week") keeps the advisor's own card, since ours would show
// other figures than were asked for. Pure — tests/davinci/shopQuestions.test.ts.

const plain = (text: string): string =>
  text.toLowerCase().replace(/[’`]/g, "'").replace(/[^\p{L}\p{N}'\s-]/gu, ' ').replace(/\s+/g, ' ').trim()
    .replace(/^(?:(?:hi|hey|hello|ok|okay|so|and|da vinci|please|can you|could you|tell me|show me) )+/, '')
    .replace(/ (?:please|thanks|thank you)$/, '')

const TODAY = '(?: (?:today|right now|now|first|this morning|at the moment|in (?:my|the) (?:shop|store)))*'
const ATTENTION = [
  `(?:what|which orders and products)(?:'s| is)? (?:needs?|needing|requires?|wants?) (?:my|our) attention${TODAY}`,
  `(?:does )?anything (?:that )?(?:needs?|requires?) (?:my|our) attention${TODAY}`,
  `(?:is there )?anything (?:that )?(?:needs?|requires?|needing) (?:my|our) attention${TODAY}`,
  `what (?:should|do|must) i (?:need to )?(?:do|work on|look at|focus on|take care of|deal with|start with)${TODAY}`,
  `what(?:'s| is) (?:on my plate|on my list|waiting for me|urgent)${TODAY}`,
  `what(?:'s| is)? (?:needs doing|to do)${TODAY}`,
  `(?:is there |do i have |have i got )?anything (?:urgent|pressing|important|to do|waiting(?: for (?:me|us))?|(?:i|we) (?:should|need to|must|have to) (?:do|know|look at|deal with|take care of))${TODAY}`,
].map((words) => new RegExp(`^${words}$`))

/** "What needs my attention today?" */
export const asksForToday = (text: string): boolean => ATTENTION.some((ask) => ask.test(plain(text)))

const MONTH = '(?: (?:right now|now|at the moment|lately|recently|currently|(?:in|over|for|from)? ?(?:the )?(?:last|past) 30 days))?'
const TOP = '(?:(?:top|best) (?:\\d+ )?(?:selling |performing )?(?:products?|items?)|(?:top|best) ?-?sell(?:ers?|ing)(?: (?:products?|items?))?)'
const SELLERS = [
  `(?:(?:what|which)(?:'s| is| are|'re)? )?(?:my|our|the)? ?${TOP}${MONTH}`,
  `(?:what|which)(?: products?| items?)? (?:sells?|is selling|are selling) (?:the )?(?:best|most)${MONTH}`,
].map((words) => new RegExp(`^${words}$`))

/** "What are my top selling products?" */
export const asksForTopSellers = (text: string): boolean => {
  const asked = plain(text).replace(/top-selling/g, 'top selling').replace(/best-selling/g, 'best selling')
  return SELLERS.some((ask) => ask.test(asked))
}

// ── A takeaway that only says the answer again ───────────────────────────────

/** Words that carry nothing on their own. "Not", "no", "only" and the like are not among them: they change what is said. */
const EMPTY = new Set(
  'a an and are as at be been by for from has have here i in into is it its me my of on or our so that the their them there these they this those to was we were which will with you your across over currently need needs need attention today now'.split(' '),
)
/** "awaiting" and "await", "orders" and "order". */
const stem = (word: string): string => word.replace(/'s$/, '').replace(/(?:ing|ed|es|s|e)$/, (end, at) => (at >= 3 ? '' : end))
const wordsIn = (text: string): string[] => (text.toLowerCase().replace(/’/g, "'").match(/\p{L}[\p{L}'-]*/gu) ?? []).filter((word) => !EMPTY.has(word)).map(stem)
const numbersIn = (text: string): string[] => (text.match(/\d[\d,.]*%?/g) ?? []).map((number) => number.replace(/,/g, '').replace(/\.(%?)$/, '$1'))

/**
 * Whether the advisor's card says nothing its answer does not: every number and every word of substance in the card
 * is in the answer. One that is not, or a card with nothing in it to compare, keeps the card.
 */
export function onlyRepeats(reply: string, card: { headline: string; description: string }): boolean {
  const said = `${card.headline} ${card.description}`
  const words = wordsIn(said)
  const numbers = numbersIn(said)
  if (!words.length) return false
  const known = new Set(wordsIn(reply))
  const counted = new Set(numbersIn(reply))
  return numbers.every((number) => counted.has(number)) && words.every((word) => known.has(word))
}
