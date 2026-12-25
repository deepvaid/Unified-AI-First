// The home page of a store Da Vinci made, as parts with names: which there are, in what order,
// and the words in them. The merchant changes these by talking ("the headline should say …",
// "move the set above the products"); blueprint.ts draws the page from them. Pure.

/** The parts every store starts from; the strip of names, the set and the bookings only when the shop has them. */
export const HOME_PARTS = ['hero', 'names', 'products', 'set', 'booking', 'about'] as const

/** Parts that can be added. Each says only what is true of the store, or what the merchant said. */
export const ADDED_KINDS = ['story', 'text', 'questions', 'promises', 'newsletter'] as const
export type AddedKind = (typeof ADDED_KINDS)[number]

export interface AddedPart {
  /** "story", then "story-2". */
  key: string
  kind: AddedKind
  title: string
  text: string
  /** The product whose picture stands beside a story. */
  itemId?: string
  /** Questions with their answers, or promises with a line each. */
  rows?: { title: string; text: string }[]
}

export interface HomeLayout {
  /** Every part in order, by key; null while it is the usual order. */
  order: string[] | null
  hidden: string[]
  added: AddedPart[]
}
export const USUAL_LAYOUT: HomeLayout = { order: null, hidden: [], added: [] }

/** Words the merchant chose over Da Vinci's, by place ("hero.headline"). */
export type StoreWords = Record<string, string>

/** The parts to show, in order. `present`: the ones this store has something for. */
export function homeOrder(layout: HomeLayout, present: readonly string[]): string[] {
  const has = (key: string) => (present.includes(key) || layout.added.some((part) => part.key === key)) && !layout.hidden.includes(key)
  const usual = [...present.filter((key) => key !== 'about'), ...layout.added.filter((part) => part.kind !== 'newsletter').map((part) => part.key), ...present.filter((key) => key === 'about'), ...layout.added.filter((part) => part.kind === 'newsletter').map((part) => part.key)]
  if (!layout.order) return usual.filter(has)
  const order = layout.order.filter((key, index, all) => all.indexOf(key) === index)
  // A part that came since the order was set goes where it usually stands: after the one before it.
  for (const key of usual) {
    if (order.includes(key)) continue
    const before = usual.slice(0, usual.indexOf(key)).reverse().find((each) => order.includes(each))
    order.splice(before ? order.indexOf(before) + 1 : 0, 0, key)
  }
  return order.filter(has)
}

/** Longest a line can be, by the last word of its place. */
const LIMITS: Readonly<Record<string, number>> = { headline: 80, title: 70, line: 150, button: 24, second: 24, strip: 90, text: 600 }
export const limitOf = (place: string): number => LIMITS[place.split('.').pop()!] ?? 150

export interface Place {
  place: string
  /** As it reads in "The … says" : "headline". */
  label: string
  /** What people call it. */
  words: RegExp
}

/** Every line on the page that can be changed by name, the most particular first. */
export const PLACES_FOR_WORDS: readonly Place[] = [
  { place: 'hero.line', label: 'line under the headline', words: /\b(?:sub-?head(?:line|ing)|sub-?title|(?:line|text|sentence|words?) (?:under|below|beneath) (?:the )?(?:headline|main title|title))\b/i },
  { place: 'strip.text', label: 'line at the very top', words: /\b(?:announcement(?: bar| line)?|top (?:bar|line|strip|banner)|(?:bar|line|strip|text|words?|banner) (?:at|on|along) the (?:very )?top)\b/i },
  { place: 'hero.second', label: 'second button', words: /\b(?:second|other|about) button\b/i },
  { place: 'newsletter.button', label: 'sign-up button', words: /\b(?:newsletter|sign-?up) button\b/i },
  { place: 'hero.button', label: 'button', words: /\b(?:(?:first|main|top|shop(?: all)?|hero) )?button(?: text| label)?\b/i },
  { place: 'products.title', label: 'title over the products', words: /\b(?:title|heading|words?|line) (?:of|over|above|for) the products\b|\bproducts? (?:title|heading)\b/i },
  { place: 'set.title', label: 'title beside the set', words: /\b(?:title|heading) (?:of|over|beside|for) the (?:set|bundle)\b|\bset (?:title|heading)\b/i },
  { place: 'newsletter.title', label: 'line over the sign-up box', words: /\b(?:newsletter|sign-?up)(?: box| form)? (?:title|heading|text|line|words?)\b|\b(?:title|heading|line|text) (?:of|over|above) the (?:newsletter|sign-?up)\b/i },
  { place: 'about.title', label: 'title of the About part', words: /\babout (?:us )?(?:title|heading)\b/i },
  { place: 'about.text', label: 'About text', words: /\babout (?:us )?(?:text|section|part|page|words?|paragraph|line)\b/i },
  { place: 'footer.line', label: 'line in the footer', words: /\bfooter (?:line|text|words?)\b|\b(?:line|text|words?) (?:in|at) the (?:footer|bottom)\b/i },
  { place: 'hero.headline', label: 'headline', words: /\b(?:headline|main (?:title|heading|text|line)|big (?:title|text|words?)|home ?page (?:title|heading)|hero (?:title|text)|title at the top)\b/i },
]

/** What people call a part of the page. "The set" alone is the product, so the part needs a word more. */
export const PART_NAMES: readonly { key: string; label: string; words: RegExp }[] = [
  { key: 'names', label: 'moving strip', words: /\b(?:(?:moving|scrolling|running|sliding) (?:strip|text|names?|line|banner|words?|band)|ticker|marquee)\b/i },
  { key: 'set', label: 'part about the set', words: /\b(?:set|bundle) (?:section|part|block|picture)\b|\b(?:section|part|block) (?:about|with|for) the (?:set|bundle)\b/i },
  { key: 'booking', label: 'part about booking', words: /\bbookings? (?:section|part|block|picture)\b|\b(?:section|part|block) (?:about|for|with) (?:the )?bookings?\b/i },
  { key: 'newsletter', label: 'sign-up part', words: /\b(?:newsletter|(?:e-?mail )?sign-?up|mailing list)\b/i },
  { key: 'questions', label: 'questions', words: /\b(?:faqs?|frequently asked questions|questions(?: (?:and|&) answers)?|q ?(?:&|and) ?a)\b/i },
  { key: 'promises', label: 'promises', words: /\b(?:promises|icon row|row of icons|icons|reasons to buy|why (?:buy|shop)(?: with us| from us| here)?)\b/i },
  { key: 'story', label: 'story', words: /\b(?:our story|story (?:section|part)|the story)\b/i },
  { key: 'about', label: 'About part', words: /\babout (?:us )?(?:section|part|block|bit)\b/i },
  { key: 'products', label: 'products', words: /\b(?:products? (?:section|part|row|grid|block)|the products|product list)\b/i },
  { key: 'hero', label: 'top of the page', words: /\b(?:hero|main banner|(?:top|big) (?:picture|photo|image|section)|banner)\b/i },
]

/** What a part is called when Da Vinci speaks of it. */
export function partLabel(key: string, layout: HomeLayout): string {
  const added = layout.added.find((part) => part.key === key)
  if (added && (added.kind === 'story' || added.kind === 'text')) return `part “${added.title}”`
  return PART_NAMES.find((part) => part.key === (added?.kind ?? key))?.label ?? key
}
