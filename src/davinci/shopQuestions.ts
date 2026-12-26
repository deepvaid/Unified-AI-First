// Two questions about the shop whose answer is better shown than told: what needs doing today, which the app answers
// itself, and what sells best, where the advisor answers and the card stands under its words. Whole questions only:
// anything more specific ("top sellers on Amazon last week") keeps the advisor's own card, since ours would show
// other figures than were asked for. Pure — tests/davinci/shopQuestions.test.ts.

const plain = (text: string): string =>
  text.toLowerCase().replace(/[’`]/g, "'").replace(/[^\p{L}\p{N}'\s-]/gu, ' ').replace(/\s+/g, ' ').trim()
    .replace(/^(?:(?:hi|hey|hello|good morning|morning|ok|okay|right|so|and|da vinci|please|can you|could you|tell me|show me|i(?:'d like| want| need) to know) )+/, '')
    .replace(/ (?:please|thanks|thank you)$/, '')

const IN_SHOP = 'in (?:my|our|the) (?:shop|store|business)'
const WHEN = `(?: (?:today|right now|now|first|this (?:morning|afternoon)|at the moment|then|${IN_SHOP}))*`
/** "What should I do?" alone can be about anything that was just said. */
const WHEN_SAID = `(?: (?:first|now))?(?: (?:today|first|this (?:morning|afternoon)|${IN_SHOP}))+(?: first)?`
const WHAT_IS = "(?:what(?:'s| is)?|whats|wat)"
const ATTENTION = [
  `(?:${WHAT_IS}|which orders and products) (?:needs?|needing|requires?|wants?) (?:(?:my|our) )?at+ention${WHEN}`,
  `(?:(?:does|is there) )?anything (?:that )?(?:needs?|requires?|needing) (?:(?:my|our) )?at+ention${WHEN}`,
  `what (?:should|do|must|have) (?:i|we) (?:(?:need|have|got) to )?(?:do|work on|look at|focus on|take care of|deal with|tackle|handle|get done)${WHEN_SAID}`,
  `what (?:should|do|must) (?:i|we) (?:(?:need|have) to )?start with${WHEN_SAID}`,
  `what to do${WHEN_SAID}`,
  `where (?:should|do) (?:i|we) (?:start|begin)${WHEN_SAID}`,
  `(?:what's|what is|whats) (?:there |still |left )*to do${WHEN}`,
  `${WHAT_IS} (?:still )?(?:needs? doing|needs? sorting|(?:needs?|has) to (?:be|get) (?:done|sorted))${WHEN}`,
  `${WHAT_IS} (?:on (?:my|our|the) (?:plate|list|agenda|to-? ?do(?: list)?)|on(?: for)? today|waiting(?: for (?:me|us))?|(?:the )?(?:most )?urgent(?: thing)?|outstanding|(?:my |the |our |top )*priority)${WHEN}`,
  `what (?:are (?:my|our|the) (?:tasks|priorities|to-? ?dos|jobs)|(?:tasks|jobs) (?:do|have) (?:i|we)(?: have| got)?)(?: for)?${WHEN}`,
  `(?:(?:is|do (?:i|we) have|have (?:i|we) got|is there|are there) )?(?:anything|any) (?:urgent|pressing|important|outstanding|to do|to-? ?dos?|for me|waiting(?: for (?:me|us))?|(?:i|we) (?:should|need to|must|have to) (?:do|know(?: about)?|look at|deal with|take care of))${WHEN}`,
  `do (?:i|we) (?:need|have) to do anything${WHEN_SAID}`,
  `(?:(?:my|our|the|today's|todays) )*(?:to-? ?do(?:s| list)?|tasks|task list)(?: for)?${WHEN}`,
  `(?:give (?:me|us) )?(?:(?:a|my|our|the|quick|daily|morning) )*(?:briefing|run-?down)(?: (?:for today|for the day|of what needs doing))?${WHEN}|brief me${WHEN}`,
  "what does (?:today|my day) look like|how does (?:today|my day) look|what(?:'s|s| is) my day look(?:ing)? like|plan my day",
].map((words) => new RegExp(`^(?:${words})$`))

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
