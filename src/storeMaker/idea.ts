// Reading the merchant's first sentence without the AI: the shop's name, what it sells, who
// for and how it should feel, when the words say so. What they do not say stays null and is
// asked for. The AI's own reading (aiAnswers.ts) is laid over this one. Pure.

import { FEELS, KINDS, SHOP_KINDS, type Feel, type ShopKind } from './looks.ts'

export interface IdeaReading {
  name: string | null
  kind: ShopKind
  /** "fizzy energy tablets": lower case, a few words. Empty when the message does not say what is sold. */
  product: string
  audience: string | null
  feel: Feel | null
}

export const NAME_MAX = 40
export const AUDIENCE_MAX = 120
const PRODUCT_WORDS = 7

const FEEL_WORDS: Readonly<Record<Feel, RegExp>> = {
  bold: /\b(bold|playful|fun|cheeky|loud|bright|bubbly|colou?rful|punchy|vibrant|quirky|funky)\b/i,
  warm: /\b(warm|homemade|home-made|cosy|cozy|rustic|friendly|earthy|hearty|homely)\b/i,
  calm: /\b(calm|natural|gentle|soft|soothing|quiet and natural|organic feel|peaceful|serene|slow)\b/i,
  clean: /\b(clean|modern|minimal(?:ist)?|simple|crisp|sleek|scandinavian|technical)\b/i,
  premium: /\b(premium|luxur(?:y|ious)|elegant|refined|high-end|exclusive|sophisticated|classy|classic)\b/i,
}

/** The feel a message asks for; null when it names none. */
export function feelIn(text: string): Feel | null {
  const found = FEELS.map((feel) => ({ feel, hits: [...text.matchAll(new RegExp(FEEL_WORDS[feel], 'gi'))] })).filter(({ hits }) => hits.length)
  return found.sort((a, b) => b.hits.length - a.hits.length || a.hits[0]!.index - b.hits[0]!.index)[0]?.feel ?? null
}

/**
 * The feel in a first message, where most such words describe the goods ("natural dog treats",
 * "warm socks"): taken only when there are two of them, or one beside a word for how things look.
 */
function feelOfIdea(text: string, name: string | null): Feel | null {
  const words = name ? text.split(name).join(' ') : text
  const count = FEELS.reduce((sum, feel) => sum + [...words.matchAll(new RegExp(FEEL_WORDS[feel], 'gi'))].length, 0)
  return count >= 2 || (count && /\b(look|feel|style|vibe|design|branding)\b/i.test(words)) ? feelIn(words) : null
}

/** What kind of shop it is: the kind whose words come up most, the earliest first on a draw. */
export function kindIn(text: string): ShopKind {
  const lower = text.toLowerCase()
  const scored = SHOP_KINDS.map((kind) => {
    const hits = [...lower.matchAll(new RegExp(KINDS[kind].words, 'g'))]
    return { kind, hits: new Set(hits.map((hit) => hit[0])).size, at: hits[0]?.index ?? Infinity }
  }).filter(({ hits }) => hits)
  return scored.sort((a, b) => b.hits - a.hits || a.at - b.at)[0]?.kind ?? 'general'
}

const NAME = String.raw`((?:[A-Z][\p{L}\d'’.-]*|\d+)(?:\s+(?:&\s+|and\s+|of\s+|the\s+)?(?:[A-Z][\p{L}\d'’.-]*|\d+)){0,3})`
const NAME_PATTERNS = [
  // "called Oddfire", "the name is Oddfire": said outright, so it may be in lower case and in quotes too.
  /\b(?:called|named|name(?:'s|’s| is| it| will be| should be)?:?)\s+["“']([^"”']{2,40})["”']/iu,
  new RegExp(String.raw`\b(?:[Cc]alled|[Nn]amed|[Nn]ame(?:'s|’s| is| it| will be)?:?|[Bb]rand:?)\s+${NAME}`, 'u'),
  // "We're launching Bloom & Fizz, a …": only when the words after it show it was a name.
  new RegExp(String.raw`\b(?:launching|opening|starting|building|run|own|[Ww]e(?:'|’)re|[Ww]e are|[Tt]his is)\s+${NAME}(?=\s*(?:[,.:;–—-]\s|[.!]?$|\sis\b|\ssells?\b|\smakes?\b|\sand\s+we\b))`, 'u'),
  // "Oddfire is a pottery studio", "Oddfire: handmade mugs".
  new RegExp(String.raw`^\s*${NAME}(?=\s*(?::|\s[–—-]\s|,\s+an?\s|\s+is\s+an?\s|\s+(?:sells|makes)\b))`, 'u'),
]
/** Words a sentence starts with, or that name something other than a shop. */
const NOT_NAMES = /^(?:i|we|hi|hey|hello|my|our|the|a|an|it|this|that|small|handmade|help|please|can|could|mugs?|swedish|english|american|french|italian|japanese|indian|christmas)$/i

/** A shop's name as it can be kept: one line, no markup, not too long; null when nothing is left. */
export function cleanName(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const name = raw.replace(/[<>{}[\]\\"“”]/g, '').replace(/\s+/g, ' ').trim().replace(/[.,;:!]+$/, '').trim()
  return name && /[\p{L}\d]/u.test(name) && [...name].length <= NAME_MAX ? name : null
}

export function nameIn(text: string): string | null {
  for (const pattern of NAME_PATTERNS) {
    const name = cleanName(pattern.exec(text)?.[1])
    if (name && !NOT_NAMES.test(name)) return name
  }
  return null
}

const PEOPLE = /\b(people|person|women|men|kids|children|parents|famil(?:y|ies)|teens?|adults?|students?|anyone|everyone|folks|friends|babies|toddlers|couples|teams?|offices|restaurants?|caf[eé]s|hotels?|\p{L}{2,}(?:ers|ors|ists|ians|lovers|owners))\b/iu

/** "for people who …": who buys it, when the merchant said so. */
export function audienceIn(text: string): string | null {
  for (const match of text.matchAll(/\bfor\s+([^.!?;\n]{3,})/gi)) {
    let words = match[1]!.split(/,\s*(?:and\s+)?(?:we|i|it|they|with|in)\b|\s+(?:and|but)\s+(?:we|i|it)\b|\s+that\s+(?=\w+s\b)|,?\s+(?:it’?'?s\s+)?(?:called|named)\b/i)[0]!
    // "…with a bare wall, bold and colorful": how it should look, not who buys it.
    const comma = words.indexOf(',')
    if (comma > 0 && feelIn(words.slice(comma))) words = words.slice(0, comma)
    words = words.trim().replace(/[,\s]+$/, '')
    if (PEOPLE.test(words.split(/\s+/).slice(0, 5).join(' ')) && words.length <= AUDIENCE_MAX) return words.charAt(0).toUpperCase() + words.slice(1)
  }
  return null
}

const LEAD = /^(?:some|my|our|own|the|a|an|a few|a small range of|a range of|a line of|kinds of|lots of|things like|small|really|very)\s+/i

function productIn(text: string, name: string | null, kind: ShopKind): string {
  const sentence = text.replace(/\s+/g, ' ').trim()
  const stop = String.raw`(?=\s+(?:called|named|for|from|that|which|who|to|online|in|sent|with|(?:made|sewn|baked|built|poured|roasted|brewed|printed|knitted|woven|crafted|carved|grown) (?:in|by|at|on|with|from|to|here)|and (?:we|i|it|want|would|need)|because|so)\b|[,.!?;:]|$)`
  // "mugs, bowls and vases": a list is taken whole.
  const thing = String.raw`(?:[\p{L}\d'’&-]+(?: [\p{L}\d'’&-]+){0,3}(?:, [\p{L}\d'’&-]+(?: [\p{L}\d'’&-]+)?)+,? and [\p{L}\d'’&-]+|.+?)`
  const tries = [
    // "Bloom, a fizzy energy drink": what a named shop is.
    name ? new RegExp(String.raw`${name.replace(/[.*+?^${'$'}{}()|[\]\\]/g, '\\$&')}["”']?\s*(?:,|:|[–—-]|is|sells|makes)\s+(?:an?\s+|the\s+)?(${thing})${stop}`, 'iu') : null,
    new RegExp(String.raw`\b(?:sell(?:ing|s)?|mak(?:e|es|ing)|bak(?:e|es|ing)|roast(?:ing)?|build(?:ing)?|craft(?:ing)?|creat(?:e|ing)|sew(?:ing)?|knit(?:ting)?|print(?:ing)?|brew(?:ing)?|restor(?:e|ing)|grow(?:ing)?|design(?:ing)?|launch(?:ing)?|offer(?:ing)?|import(?:ing)?|store for|shop for|brand of|line of)\s+(${thing})${stop}`, 'giu'),
    new RegExp(String.raw`^(${thing})${stop}`, 'iu'),
  ]
  // "I want to create a store for candles": what is created is no product, so the next verb is tried too.
  for (const found of tries.flatMap((pattern) => (pattern?.global ? [...sentence.matchAll(pattern)] : [pattern?.exec(sentence)]))) {
    let words = found?.[1]?.trim() ?? ''
    while (LEAD.test(words)) words = words.replace(LEAD, '')
    if (name && words.toLowerCase().includes(name.toLowerCase())) continue
    const count = words.split(/\s+/).filter(Boolean).length
    // "Hi there" and "I want to open a shop" say nothing about what is sold.
    if (!count || count > PRODUCT_WORDS || (kind !== 'general' && kindIn(words) === 'general') || /^(?:i|we|hi|hey|hello|help|please|can|could)\b/i.test(words) || /\b(?:store|shop|web ?shop|web ?store|storefront|website|business|brand|studio|company|roastery|bakery|label|maker)$/i.test(words)) continue
    return words.charAt(0).toLowerCase() + words.slice(1)
  }
  return kind === 'general' ? '' : KINDS[kind].goods
}

export function readIdea(text: string): IdeaReading {
  const kind = kindIn(text)
  const name = nameIn(text)
  return { name, kind, product: productIn(text, name, kind), audience: audienceIn(text), feel: feelOfIdea(text, name) }
}
