// Changes to the page itself, asked for in plain words: what it says, and which parts it has and
// where. A closed list: anything else is not guessed at. Changes of look are the brand's
// (brand.ts), of products and prices the catalog's (catalogReplies.ts). Pure.

import type { StoreCore } from './brief.ts'
import { findProduct, listed } from './catalog.ts'
import { ADDED_KINDS, PART_NAMES, PLACES_FOR_WORDS, limitOf, partLabel, type AddedKind, type AddedPart, type HomeLayout } from './home.ts'

export type StoreEdit =
  | { do: 'words'; place: string; text: string }
  | { do: 'add'; kind: AddedKind; title?: string; text?: string; near?: { side: 'before' | 'after'; key: string } }
  | { do: 'remove'; key: string }
  /** Back on the page: a part that was taken out, or the strip of names a quiet shop starts without. */
  | { do: 'show'; key: string }
  | { do: 'move'; key: string; to: 'top' | 'bottom' | 'up' | 'down' | { side: 'before' | 'after'; key: string } }
  | { do: 'order'; itemId: string; to: 'first' | 'last' | { side: 'before' | 'after'; itemId: string } }

/** What the page says and has now, for reading a request against it. */
export interface PageView {
  /** Parts on the home page, in order. */
  parts: string[]
  /** What each place says now. */
  words: Record<string, string>
}

export interface EditResult {
  core: StoreCore
  /** What Da Vinci says about it. */
  said: string
  /** The part to bring into view; "top" and "bottom" for the lines above and below the page. */
  at: string
}

// ── Reading a request ────────────────────────────────────────────────────────

const ADDS = /\b(?:add|include|insert|put in|create|make|build|give me|i(?:'|’)?d like|i want|we need|i need|can (?:we|you|i) (?:have|get|add))\b/i
const REMOVES = /\b(?:remove|delete|hide|take (?:out|off|away|down)|get rid of|lose|drop|without|no more|i don(?:'|’)?t (?:want|need|like))\b/i
const RETURNS = /\b(?:bring back|put back|show .*\bagain|restore|unhide)\b/i
const MOVES = /\b(?:move|put|shift|bring|place|show|swap)\b/i

/** Quotes, a trailing "please" and the space around the merchant's words, off. The words themselves stay as typed. */
export function cleanWords(raw: string, place: string): string {
  let words = raw.replace(/\s+/g, ' ').trim().replace(/[\s,]*(?:please|thanks|thank you)[.!]?$/i, '').trim()
  const quoted = /^["“‘'](.+)["”’'][.!]?$/.exec(words)
  if (quoted) words = quoted[1]!.trim()
  words = words.replace(/[<>]/g, '')
  return words.length > limitOf(place) ? '' : words.charAt(0).toUpperCase() + words.slice(1)
}

/** The new words in "… to Color for breakfast", "… should say “Order now”", "headline: Hello". */
function newWords(text: string): string | null {
  const quoted = /["“]([^"”]+)["”]\s*[.!]?\s*(?:please)?[.!]?\s*$/i.exec(text)
  if (quoted) return quoted[1]!
  const said = /\b(?:should (?:say|read|be)|(?:to|must) (?:say|read|be)|says?|reads?)\s*:?\s+(.+)$/i.exec(text) ?? /:\s*(.+)$/.exec(text) ?? /\b(?:change|set|update|make|turn|edit|rename)\b.*?\b(?:to|into)\s+(.+)$/i.exec(text)
  return said ? said[1]! : null
}
/** "Shorter", "something funnier": how the words should be, not the words. */
const ABOUT_WORDS = /^(?:be |a (?:bit|little) |much |something |sound )*(?:shorter|longer|funnier|better|simpler|warmer|bolder|punchier|catchier|clearer|softer|nicer|less|more|different|new|else|friendly|playful|serious|fun)\b/i

const partNamed = (text: string, view: PageView, layout: HomeLayout): string | null => {
  // A part the merchant had made is known by its own title first.
  const lower = text.toLowerCase()
  const own = layout.added.find((part) => part.title.length > 3 && lower.includes(part.title.toLowerCase()))
  if (own) return own.key
  const named = PART_NAMES.find((part) => part.words.test(text))
  if (!named) return null
  return view.parts.find((key) => key === named.key) ?? layout.added.find((part) => part.kind === named.key)?.key ?? named.key
}

/** Reads a request about the page. Null when it is about something else, or needs someone to write the words. */
export function readEdit(text: string, core: StoreCore, view: PageView): StoreEdit | null {
  const said = text.replace(/\s+/g, ' ').trim()
  const { layout } = core

  // "Change “Shop all” to “Order now”": words that are on the page, whatever they are called.
  const swap = /\b(?:change|replace|swap|rename|turn|edit)\s+(?:the\s+)?(?:words?\s+|text\s+)?["“']?(.+?)["”']?\s+(?:to|with|into|by|for)\s+["“']?(.+?)["”']?[.!]?$/i.exec(said)
  if (swap) {
    const place = Object.keys(view.words).find((key) => view.words[key]!.toLowerCase().replace(/[.!]$/, '') === swap[1]!.toLowerCase().replace(/[.!]$/, ''))
    const words = place && cleanWords(swap[2]!, place)
    if (words) return { do: 'words', place, text: words }
  }

  // "The headline should say …", "change the line at the top to …".
  const own = layout.added.find((part) => said.toLowerCase().includes(part.title.toLowerCase()) && part.title.length > 3)
  const place = PLACES_FOR_WORDS.find((each) => each.words.test(said) && (each.place in view.words || each.place === 'footer.line'))
  if (place && !REMOVES.test(said)) {
    const fresh = newWords(said)
    if (fresh && !ABOUT_WORDS.test(fresh)) {
      const words = cleanWords(fresh, place.place)
      if (words) return { do: 'words', place: place.place, text: words }
    }
    if (!MOVES.test(said) && !ADDS.test(said)) return null
  }
  if (own && !MOVES.test(said) && !REMOVES.test(said)) {
    const fresh = newWords(said)
    const at = /\b(?:title|heading)\b/i.test(said) ? `${own.key}.title` : `${own.key}.text`
    const words = fresh && !ABOUT_WORDS.test(fresh) ? cleanWords(fresh, at) : ''
    if (words) return { do: 'words', place: at, text: words }
  }

  // "Put the vase first": the order products are shown in.
  const order = /\b(?:put|move|show|list|place|have)\s+(?:the\s+|my\s+)?(.+?)\s+(?:(?:to\s+(?:the\s+)?|at\s+(?:the\s+)?|in\s+(?:the\s+)?)?(first|last|front|start|top|end|back)(?:\s+(?:in|of|on)\b.*)?|(before|after|ahead of|behind)\s+(?:the\s+|my\s+)?(.+?))[.!]?$/i.exec(said)
  if (order && !PART_NAMES.some((part) => part.words.test(order[1]!)) && !/\b(?:section|part|text|title)\b/i.test(order[1]!)) {
    const item = findProduct(core.catalog, order[1]!)
    const other = order[4] ? findProduct(core.catalog, order[4]) : undefined
    if (item && order[2]) return { do: 'order', itemId: item.id, to: /first|front|start|top/i.test(order[2]) ? 'first' : 'last' }
    if (item && other && other !== item) return { do: 'order', itemId: item.id, to: { side: /before|ahead/i.test(order[3]!) ? 'before' : 'after', itemId: other.id } }
  }

  const key = partNamed(said, view, layout)
  if (key && layout.hidden.includes(key) && (RETURNS.test(said) || ADDS.test(said))) return { do: 'show', key }
  if (key && REMOVES.test(said)) return { do: 'remove', key }

  if (key && MOVES.test(said) && view.parts.includes(key)) {
    const beside = /\b(above|before|over|below|after|under|beneath|behind)\s+(.+)$/i.exec(said)
    const first = /^.*?\b(?:above|before|over|below|after|under|beneath|behind)\b/i.exec(said)?.[0] ?? said
    const moving = partNamed(first, view, layout) ?? key
    const other = beside && partNamed(beside[2]!, view, layout)
    if (other && other !== moving && view.parts.includes(other)) return { do: 'move', key: moving, to: { side: /above|before|over/i.test(beside![1]!) ? 'before' : 'after', key: other } }
    if (/\b(?:to the (?:very )?top|first)\b/i.test(said)) return { do: 'move', key, to: 'top' }
    if (/\b(?:to the (?:very )?(?:bottom|end)|last)\b/i.test(said)) return { do: 'move', key, to: 'bottom' }
    if (/\b(?:up|higher)\b/i.test(said)) return { do: 'move', key, to: 'up' }
    if (/\b(?:down|lower)\b/i.test(said)) return { do: 'move', key, to: 'down' }
  }

  if (ADDS.test(said) || /^(?:a|an|some)\b/i.test(said)) {
    const kind = (['newsletter', 'questions', 'promises'] as const).find((each) => PART_NAMES.find((part) => part.key === each)!.words.test(said))
    if (kind) return { do: 'add', kind, ...nearOf(said, view, layout) }
    if (key === 'names' && !view.parts.includes('names')) return { do: 'show', key }
    // "Add a section about our studio: we fire twice a week": the words after the colon are the merchant's.
    const about = /\b(?:section|part|block|bit|paragraph|text|something|page)\s+(?:about|on|for|with|that (?:says|tells)(?: about)?)\s+(.+)$/i.exec(said)
    if (about) {
      const [topic, ...rest] = about[1]!.split(/:\s+/)
      const title = cleanWords(topic!.replace(/\b(?:above|below|before|after|under)\b.*$/i, '').replace(/[.!]+$/, ''), 'story.title')
      if (title) return { do: 'add', kind: 'story', title, ...(rest.length && { text: cleanWords(rest.join(': '), 'story.text').replace(/[\p{L}\d]$/u, '$&.') }), ...nearOf(said, view, layout) }
    }
    if (/\bour story\b/i.test(said)) return { do: 'add', kind: 'story', title: 'Our story' }
  }
  return null
}

function nearOf(text: string, view: PageView, layout: HomeLayout): { near?: { side: 'before' | 'after'; key: string } } {
  const end = /\b(?:at|to|on) the (?:very )?(top|bottom|end)\b/i.exec(text)?.[1]?.toLowerCase()
  if (end && view.parts.length) return { near: end === 'top' ? { side: 'before', key: view.parts[0]! } : { side: 'after', key: view.parts[view.parts.length - 1]! } }
  const beside = /\b(above|before|below|after|under)\s+(.+)$/i.exec(text)
  const key = beside && partNamed(beside[2]!, view, layout)
  return key && view.parts.includes(key) ? { near: { side: /above|before/i.test(beside![1]!) ? 'before' : 'after', key } } : {}
}

/** The place a request is about, when it says which but not what to put there. */
export const placeAsked = (text: string, view: PageView): { place: string; label: string } | undefined =>
  PLACES_FOR_WORDS.find((each) => each.words.test(text) && each.place in view.words)
/** "Add a part to the page", without saying what about. */
export const wantsPart = (text: string): boolean => /^\W*(?:(?:please|can you|could you|i want to|i(?:'|’)d like to|let(?:'|’)?s)\s+)*(?:add|put in|create|make|insert)\s+(?:a|an|another|one more|some)?\s*(?:new\s+)?(?:part|section|block|something)(?:\s+(?:to|on|in)\s+(?:the|my)\s+(?:home ?)?(?:page|store|shop|site))?\W*$/i.test(text)

/** Things that are never written for a merchant: they have to come from real people. */
export const wantsReviews = (text: string): boolean => /\b(?:reviews?|testimonials?|customer quotes?|ratings?|star rating|press (?:quotes?|logos?)|what (?:our |my |the |other )?(?:customers?|clients?|buyers?|shoppers?|people|others|fans) (?:say|said|think|thought)|(?:customers?|clients?|buyers?) (?:saying|love us))\b/i.test(text)

// ── Making the change ────────────────────────────────────────────────────────

const own = (core: StoreCore) => ({ ...core, layout: { order: core.layout.order, hidden: [...core.layout.hidden], added: core.layout.added.map((part) => ({ ...part })) } })

/** The facts a question-and-answer part, or a row of promises, may state: what the checkout does. */
function rowsFor(kind: AddedKind, payments: readonly string[]): AddedPart['rows'] {
  if (kind === 'questions') return [
    { title: 'How long does delivery take?', text: 'It takes 3 to 5 business days, and it’s free.' },
    ...(payments.length ? [{ title: 'How can I pay?', text: `By ${listed(payments.map((method) => method.replace(/^Credit/, 'credit')))}.` }] : []),
    { title: 'What if something is wrong with my order?', text: 'Tell us, with your order number, and we will put it right.' },
  ]
  if (kind === 'promises') return [
    { title: 'Free delivery', text: 'On every order.' }, { title: '3 to 5 business days', text: 'From our shelf to your door.' }, { title: 'Secure checkout', text: 'Your card details stay with the payment provider.' },
  ]
  return undefined
}

const TITLES: Readonly<Record<AddedKind, (name: string) => string>> = {
  story: () => 'Our story', text: (name) => `More about ${name}`, questions: () => 'Good to know', promises: () => 'Shopping here', newsletter: (name) => `News from ${name}`,
}

/** The store with one change made, and what to say about it. A string: why it was not. */
export function applyEdit(core: StoreCore, edit: StoreEdit, view: PageView, payments: readonly string[] = []): EditResult | string {
  const next = own(core)
  const { layout } = next
  const label = (key: string) => partLabel(key, layout)
  const setOrder = (order: string[]) => { layout.order = order }

  if (edit.do === 'words') {
    const place = PLACES_FOR_WORDS.find((each) => each.place === edit.place)
    if (view.words[edit.place] === edit.text) return 'It says that already.'
    next.words = { ...core.words, [edit.place]: edit.text }
    const [part] = edit.place.split('.') as [string]
    return { core: next, said: `The ${place?.label ?? (edit.place.endsWith('.title') ? 'title' : 'text')} says “${edit.text}” now.`, at: part === 'strip' ? 'top' : part === 'footer' || (part === 'newsletter' && !view.parts.some((key) => key.startsWith('newsletter'))) ? 'bottom' : view.parts.find((key) => key === part) ?? part }
  }

  if (edit.do === 'order') {
    const item = core.catalog.find((each) => each.id === edit.itemId)!
    const rest = core.catalog.filter((each) => each !== item)
    const to = edit.to
    const index = to === 'first' ? 0 : to === 'last' ? rest.filter((each) => !each.parts).length : rest.findIndex((each) => each.id === to.itemId) + (to.side === 'after' ? 1 : 0)
    next.catalog = [...rest.slice(0, index), item, ...rest.slice(index)]
    return { core: next, said: `The ${item.name.toLowerCase()} comes ${to === 'first' ? 'first' : to === 'last' ? 'last' : `${to.side} the ${core.catalog.find((each) => each.id === to.itemId)!.name.toLowerCase()}`} now.`, at: 'products' }
  }

  if (edit.do === 'remove') {
    if (!view.parts.includes(edit.key)) return `There is no ${label(edit.key)} on the page.`
    if (edit.key === 'products') return 'I would keep the products: they are what the page is for. I can move them, or take a product out.'
    const added = layout.added.some((part) => part.key === edit.key)
    const said = `The ${label(edit.key)} is gone.`
    const at = view.parts[Math.max(0, view.parts.indexOf(edit.key) - 1)]!
    if (added) layout.added = layout.added.filter((part) => part.key !== edit.key)
    else layout.hidden.push(edit.key)
    return { core: next, said, at }
  }

  if (edit.do === 'move') {
    const order = view.parts.filter((key) => key !== edit.key)
    const from = view.parts.indexOf(edit.key)
    if (from < 0) return `There is no ${label(edit.key)} on the page.`
    const to = edit.to
    const index = to === 'top' ? 0 : to === 'bottom' ? order.length : to === 'up' ? Math.max(0, from - 1) : to === 'down' ? Math.min(order.length, from + 1) : order.indexOf(to.key) + (to.side === 'after' ? 1 : 0)
    if (index === from) return `The ${label(edit.key)} is already there.`
    order.splice(index, 0, edit.key)
    setOrder(order)
    return { core: next, said: `The ${label(edit.key)} ${edit.key === 'products' || edit.key === 'questions' || edit.key === 'promises' ? 'are' : 'is'} ${index === 0 ? 'at the top' : index === order.length - 1 ? 'at the end of the page' : `after the ${label(order[index - 1]!)}`} now.`, at: edit.key }
  }

  if (edit.do === 'show') {
    if (view.parts.includes(edit.key)) return `The ${label(edit.key)} is there already.`
    layout.hidden = layout.hidden.filter((key) => key !== edit.key)
    if (edit.key === 'names' && !layout.order?.includes('names')) setOrder([...view.parts.slice(0, 1), 'names', ...view.parts.slice(1)])
    return { core: next, said: `The ${label(edit.key)} is on the page.`, at: edit.key }
  }

  if (layout.added.length >= MAX_ADDED) return 'The page is long enough: take a part out first, and I’ll add this one.'
  const once = edit.kind !== 'story' && edit.kind !== 'text'
  if (once && layout.added.some((part) => part.kind === edit.kind)) return `The ${label(edit.kind)} ${edit.kind === 'newsletter' ? 'is' : 'are'} there already. Tell me what to change.`
  let key: string = edit.kind
  for (let n = 2; layout.added.some((part) => part.key === key); n++) key = `${edit.kind}-${n}`
  const title = edit.title || TITLES[edit.kind](core.brand.name)
  const rows = rowsFor(edit.kind, payments)
  // Beside the merchant's own words, only what is known already.
  const text = edit.text || (once ? '' : core.words['about.text'] ?? view.words['about.text'] ?? '')
  const used = new Set(layout.added.map((part) => part.itemId))
  const itemId = edit.kind === 'story' ? (core.catalog.filter((item) => !item.parts).find((item, index) => index > 0 && !used.has(item.id)) ?? core.catalog[0])?.id : undefined
  layout.added.push({ key, kind: edit.kind, title, text, ...(itemId && { itemId }), ...(rows && { rows }) })
  // Where it was asked for; else the About part stays last, and a sign-up closes the page.
  const order = [...view.parts]
  const end = edit.kind !== 'newsletter' && order[order.length - 1] === 'about' ? order.length - 1 : order.length
  order.splice(edit.near ? order.indexOf(edit.near.key) + (edit.near.side === 'after' ? 1 : 0) : end, 0, key)
  setOrder(order)
  const said = edit.kind === 'story' || edit.kind === 'text' ? (edit.text ? `“${title}” is on the page.` : `“${title}” is on the page. I only wrote what I know: tell me what it should say.`)
    : edit.kind === 'questions' ? `I added ${rows!.length} questions with the answers I’m sure of. Tell me others you hear a lot.`
      : edit.kind === 'promises' ? 'I added a row with three things that are true of your checkout: free delivery, 3 to 5 business days, and secure payment.'
        : 'There is a place to sign up for your news on the page.'
  return { core: next, said, at: key }
}
const MAX_ADDED = 6

export const isAddedKind = (value: unknown): value is AddedKind => (ADDED_KINDS as readonly unknown[]).includes(value)
