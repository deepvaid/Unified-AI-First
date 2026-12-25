// Da Vinci's side of the catalog conversation: what a message changes, what is said about it,
// and what is asked next. Works from the brief and the message alone. The AI is handed in, asked
// only for what the rules cannot give (a description, a message they could not follow), and may
// not answer. Pure apart from that: `npm run test:store-maker` runs it in Node.

import { nextCatalogQuestion, type CatalogQuestion, type StoreBrief, type Turn } from './brief.ts'
import { mergeCatalog } from './aiAnswers.ts'
import {
  describePlainly, describeSet, isMany, listed, placePhotos, priceText, readCatalog, setItem, startCatalog, suggestSet, thinkingAloud, understood, withoutPrice,
  type CatalogItem, type CatalogReading,
} from './catalog.ts'
import { AGAIN, CATALOG_NOT_FOLLOWED, approves, CHANGE_WHAT, ask, isEverything, notNow, openCatalog, saysAllDone } from './conversation.ts'

export interface CatalogHelp {
  /** The AI's answer to the catalog task; null when it gave none. */
  ai: (input: Record<string, unknown>) => Promise<unknown>
  id: (prefix: string) => string
  /** Da Vinci is seen to be working on the products. */
  busy: () => void
}

const say = (brief: StoreBrief, help: CatalogHelp, text: string): StoreBrief => {
  // The products are shown when they are not as they last were: a question alone does not repeat them.
  const shown = [...brief.turns].reverse().find((turn) => turn.catalog)?.catalog
  const changed = brief.catalog.length > 0 && JSON.stringify(shown) !== JSON.stringify(brief.catalog)
  return { ...brief, turns: [...brief.turns, { id: help.id('d'), by: 'davinci', text, ...(changed && { catalog: brief.catalog }) }] }
}

/** Asks what is still open, after `said`. The set is worked out as it is offered, from the prices as they are then. */
function onward(brief: StoreBrief, help: CatalogHelp, said = ''): StoreBrief {
  const asking = nextCatalogQuestion(brief)
  const next = { ...brief, asking, offer: asking === 'set' ? suggestSet(brief.catalog) : null }
  return say(next, help, [said, ask(asking, next)].filter(Boolean).join(' '))
}

const settle = (brief: StoreBrief, question: CatalogQuestion): StoreBrief => ({ ...brief, settled: [...new Set([...brief.settled, question])] })

/** The catalog begins: with what the first message named, and any photo whose name says what it is of. */
export function beginCatalog(brief: StoreBrief, help: CatalogHelp): StoreBrief {
  const items = brief.catalog.length ? brief.catalog : startCatalog(brief.product, brief.kind, () => help.id('p'))
  const placed = placePhotos(items, brief.photos, '', items.length === brief.photos.length)
  const started = { ...brief, catalog: placed.items }
  return onward(started, help, openCatalog(started))
}

const areOrIs = (names: readonly string[]): string => (names.length > 1 || isMany(names[0] ?? '') ? 'are' : 'is')

/** What was understood, said back in one short sentence. */
function summary(reading: CatalogReading, before: readonly CatalogItem[], brief: StoreBrief): string {
  const named = (ids: readonly string[]) => reading.items.filter((item) => ids.includes(item.id))
  const added = named(reading.added)
  const priced = named(reading.priced).filter((item) => !reading.added.includes(item.id))
  const said: string[] = []
  if (added.length) said.push(`${listed(added.map((item) => item.name))} ${areOrIs(added.map((item) => item.name))} in`)
  if (reading.removed.length) said.push(`${listed(reading.removed.map((name) => `the ${name.toLowerCase()}`))} ${areOrIs(reading.removed)} out`)
  // A price said for the first time is only noted; one that was there before is said back, since it changed.
  const moved = priced.filter((item) => before.find((each) => each.id === item.id)?.price != null)
  if (moved.length) said.push(listed(moved.map((item) => `the ${item.name.toLowerCase()} ${areOrIs([item.name])} ${priceText(item.price!, brief.currency)} now`)))
  if (reading.counted.length && (added.length || moved.length)) said.push('the stock is counted')
  // Choices that came with a price need no words of their own: the card shows them.
  if (reading.renamed.length && !added.length && !priced.length) said.push(`${listed(reading.renamed)} ${areOrIs(reading.renamed)} updated`)
  // A set that no longer saves anything is not one to sell: the merchant names its new price.
  const dear = reading.items.filter((item) => item.parts && item.price !== null && item.price >= reading.items.filter((each) => item.parts!.includes(each.id)).reduce((sum, each) => sum + (each.price ?? Infinity), 0))
  const words = said.length ? `${listed(said).replace(/^./, (first) => first.toUpperCase())}.` : 'Got it.'
  return dear.length ? `${words} The ${dear[0]!.name} now costs as much as its parts, so tell me a new price for it.` : words
}

/** Descriptions for the products without one: the AI's, or a plain line of what is known. */
async function described(brief: StoreBrief, message: string, help: CatalogHelp, follow: boolean): Promise<CatalogItem[]> {
  const products = brief.catalog.filter((item) => !item.parts)
  const shop = brief.brand?.name ?? brief.name ?? 'the shop'
  let list = brief.catalog
  if (follow || products.some((item) => !item.description)) {
    help.busy()
    const own = [brief.idea, brief.wish, ...brief.turns.filter((turn) => turn.by === 'merchant').map((turn) => turn.text)].join(' ')
    const raw = await help.ai({
      shop, sells: brief.product, audience: brief.brand?.audience, voice: brief.brand?.voice, message,
      products: products.map(({ id, name, price, stock, option, description }) => ({ id, name, price: price ?? 0, stock: stock ?? 0, ...(option && { choices: option.values }), description })),
    })
    list = mergeCatalog(list, raw, { message, own, kind: brief.kind, id: () => help.id('p'), follow })
  }
  return list.map((item) => (item.description ? item : { ...item, description: item.parts ? describeSet(item, list) : describePlainly(item, shop) }))
}

const RESTING: Partial<Record<CatalogQuestion, string>> = {
  products: '',
  prices: 'No problem. The store can’t open until each product has a price, so I’ll ask once more at the end.',
  stock: 'Then I won’t count them.',
  photos: 'Then the drawings stay. You can add photos whenever you like.',
}

/**
 * Answers a message in the catalog stage. Null when the message is not about the products at
 * all, so the caller can take it for one about the brand (`aboutBrand` says it reads like one).
 */
export async function answerCatalog(brief: StoreBrief, turn: Turn, help: CatalogHelp, aboutBrand: boolean): Promise<StoreBrief | null> {
  const { text } = turn
  // With the store made, the talk of products is as it was when the catalog was done.
  let asking = (brief.asking === null || brief.asking === 'launch' ? 'catalog' : brief.asking) as CatalogQuestion
  const saved = brief.done.includes('catalog')

  // Photos, with or without words about them.
  const photos = brief.photos.filter((photo) => turn.photoIds?.includes(photo.id))
  let current = brief
  let photoWords = ''
  if (photos.length) {
    const { items, placed, left } = placePhotos(brief.catalog, photos, text)
    current = settle({ ...brief, catalog: items }, 'photos')
    const got = items.filter((item, index) => item.photoIds.length > brief.catalog[index]!.photoIds.length).map((item) => `the ${item.name.toLowerCase()}`)
    photoWords = placed ? `${placed === 1 ? 'The photo is' : 'The photos are'} on ${listed(got)}.` : ''
    if (left) photoWords += ` ${left === 1 ? 'One photo is' : `${left} photos are`} not on a product yet: press a product to choose.`
  }

  const context = { kind: brief.kind, asking: asking === 'products' || asking === 'prices' || asking === 'stock' ? asking : ('other' as const), id: () => help.id('p') }
  // "Later", "I have no idea yet": nothing to read, though the words could pass for a product.
  // "That's everything" before the end: nothing more to say to this question, so on to the next.
  const resting = asking !== 'catalog' && asking !== 'set' && !photos.length && (notNow(text) || saysAllDone(text)) && !/\d/.test(text)
  if (resting) return onward(settle(current, asking), help, RESTING[asking] ?? '')
  if (/^\W*add (?:another|a new|one more)(?: product| one)?\W*$/i.test(text)) return say(settle({ ...brief, asking: 'products' }, 'products'), help, 'What is it, and what does it cost?')
  // "Try again" is about the brand anywhere but here, where only the store is left to make.
  const retry = asking === 'catalog' && /\b(?:try|make it) again\b/i.test(text)
  if (aboutBrand && !retry && !photos.length && !/\d/.test(text)) return null
  const reading = readCatalog(text, current.catalog, context)

  // "That's everything", said to the offer of a set: no set, and the catalog is done.
  if (asking === 'set' && saysAllDone(text)) {
    current = settle(current, 'set')
    asking = 'catalog'
  }
  if (asking === 'set' && brief.offer && !reading.added.length && !reading.removed.length) {
    const wanted = brief.catalog.filter((item) => !item.parts && item.name.toLowerCase().split(' ').some((word) => text.toLowerCase().includes(word)))
    const named = moneyFor(text)
    // "Bump the mug up to 30" is about the mug, not a yes; "$50", "make it 50" and "yes but at 50" are about the set.
    const oneProduct = wanted.length === 1 && !/\b(set|together|both)\b/i.test(text)
    const yes = !oneProduct && (approves(text) || /\b(add (?:the|that|a|it)|yes|sure|ok(?:ay)?|good idea)\b/i.test(text) || wanted.length >= 2 || (named !== null && text.split(/\s+/).length <= 6))
    if (/^\W*(?:no\b|nope|nah|not now|skip)/i.test(text) || (!yes && notNow(text))) return onward(settle(current, 'set'), help, 'No set, then.')
    if (yes) {
      const idea = suggestSet(brief.catalog, wanted) ?? brief.offer
      if (named !== null && named >= idea.apart) return say(brief, help, `One by one they cost ${priceText(idea.apart, brief.currency)}, so the set should cost less. What price would you like?`)
      const item = setItem({ ...idea, price: named ?? idea.price }, help.id('p'))
      const catalog = [...current.catalog, { ...item, description: describeSet(item, current.catalog) }]
      return onward(settle({ ...current, catalog }, 'set'), help, `The ${item.name} is in, at ${priceText(item.price!, brief.currency)}.`)
    }
  }

  if (!photos.length && thinkingAloud(text)) {
    const read = await described(current, text, help, true)
    const fresh = read.filter((item) => !brief.catalog.some((each) => each.id === item.id && each.name === item.name))
    const priced = (items: readonly CatalogItem[]) => items.filter((item) => item.price !== null).length
    // Only when it made at least as much of the message as the rules did: a price must not be lost to a nicer reading.
    if (JSON.stringify(read) !== JSON.stringify(current.catalog) && priced(read) >= priced(reading.items) && (fresh.length || priced(read) > priced(current.catalog))) {
      const catalog = fresh.length ? read.filter((item) => !item.guess) : read
      return afterChange(settle({ ...current, catalog, currency: reading.currency ?? current.currency }, 'products'), help, fresh.length ? `${listed(fresh.map((item) => item.name))} ${areOrIs(fresh.map((item) => item.name))} in.` : 'Got it.', saved)
    }
  }

  if (understood(reading)) {
    // The merchant's first products, in place of Da Vinci's guess or of none: the photos sent before go to them.
    const first = current.catalog.every((item) => item.guess) && !reading.removed.length
    const loose = first ? current.photos.filter((photo) => !reading.items.some((item) => item.photoIds.includes(photo.id))) : []
    const items = loose.length ? placePhotos(reading.items, loose).items : reading.items
    const priced = { ...current, catalog: items, currency: reading.currency ?? current.currency }
    const settled = reading.items.some((item) => !item.guess) ? settle(priced, 'products') : priced
    const catalog = await described(settled, text, help, false)
    // A set follows its parts out; one whose parts changed price keeps its own.
    return afterChange({ ...settled, catalog }, help, [summary(reading, brief.catalog, settled), photoWords].filter(Boolean).join(' '), saved)
  }

  if (asking === 'photos' && !photos.length && approves(text)) return say(brief, help, 'Add them with the picture button below. I’ll put each one on its product.')

  if (photos.length) return afterChange({ ...current, catalog: await described(current, text, help, false) }, help, photoWords, saved)

  if (saved && /\bchange (?:something|a few things|it)\b/i.test(text)) return say(brief, help, CHANGE_WHAT)
  if (asking === 'catalog' && isEverything(text)) {
    const missing = withoutPrice(brief.catalog.filter((item) => !item.parts))
    if (missing.length) {
      const reopened = { ...brief, settled: brief.settled.filter((question) => question !== 'prices'), asking: 'prices' as const }
      return say(reopened, help, `Almost: the store can’t open with a product that has no price. ${ask('prices', reopened)}`)
    }
    // The store comes next: the caller builds it, and says so.
    return { ...current, asking: 'launch', offer: null, done: [...new Set([...brief.done, 'catalog' as const])] }
  }
  if (aboutBrand) return null

  // The rules could not follow it: the AI reads the message against the list.
  const before = JSON.stringify(brief.catalog.map(({ description: _description, guess: _guess, art: _art, ...rest }) => rest))
  const catalog = await described(brief, text, help, true)
  const after = JSON.stringify(catalog.map(({ description: _description, guess: _guess, art: _art, ...rest }) => rest))
  const rewritten = /\b(descri\w*|words?|text|shorter|longer|rewrite|write)\b/i.test(text) && catalog.some((item) => item.description !== brief.catalog.find((each) => each.id === item.id)?.description)
  if (after !== before || rewritten) return afterChange({ ...brief, catalog }, help, rewritten && after === before ? 'I rewrote the descriptions.' : 'Done.', saved)
  const again = AGAIN[asking]
  return say(brief, help, again && /\d/.test(text) ? again : CATALOG_NOT_FOLLOWED)
}

const moneyFor = (text: string): number | null => {
  const match = /(\d{1,6}(?:\.\d{1,2})?)/.exec(text.replace(/(\d),(\d{3})\b/g, '$1$2'))
  return match ? Number(match[1]) : null
}

/** After a change: the next question, or, once the catalog is saved, only what was done. */
function afterChange(brief: StoreBrief, help: CatalogHelp, said: string, saved: boolean): StoreBrief {
  return saved && !withoutPrice(brief.catalog).length ? say({ ...brief, asking: 'launch' }, help, said) : onward(saved ? { ...brief, done: brief.done.filter((stage) => stage !== 'catalog'), settled: brief.settled.filter((question) => question !== 'prices') } : brief, help, said)
}

/** After the merchant changed a product by hand: moves on when that answered what was asked, and says nothing when it did not. */
export function afterEdit(brief: StoreBrief, help: CatalogHelp): StoreBrief {
  if (brief.done.includes('catalog')) return withoutPrice(brief.catalog).length ? onward({ ...brief, done: brief.done.filter((stage) => stage !== 'catalog'), settled: brief.settled.filter((question) => question !== 'prices') }, help) : brief
  return brief.done.includes('brand') && nextCatalogQuestion(brief) !== brief.asking ? onward(brief, help, 'Saved.') : brief
}
