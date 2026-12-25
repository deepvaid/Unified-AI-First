import { ref } from 'vue'
import { defineStore } from 'pinia'
import { askStoreBrief } from '@/services/storeBriefClient'
import { makeId } from '@/davinci/conversation'
import { aboutBrand, brandFor, changeBrand, wantsAnotherLook, type Brand } from '@/storeMaker/brand'
import { nextQuestion, type BriefPhoto, type Question, type StoreBrief, type Turn } from '@/storeMaker/brief'
import type { CatalogItem } from '@/storeMaker/catalog'
import { afterEdit, answerCatalog, beginCatalog, type CatalogHelp } from '@/storeMaker/catalogReplies'
import { mergeBrand, mergeChange, mergeIdea, line } from '@/storeMaker/aiAnswers'
import { colorsNamedIn, colorsTogether } from '@/storeMaker/colors'
import { AGAIN, NAME_NOTE, NOT_FOLLOWED, WORKING, approves, ask, askAfterChange, heard, leavesIt, reasonFor } from '@/storeMaker/conversation'
import { AUDIENCE_MAX, NAME_MAX, cleanName, feelIn, nameIn, readIdea } from '@/storeMaker/idea'
import { KINDS, looksFor } from '@/storeMaker/looks'
import { MAX_BRIEF_PHOTOS, briefsKey, readBriefs, withBrief, writeBriefs } from '@/storeMaker/storage'
import { browserStorage } from './demoKeep'

// The stores a merchant is making with Da Vinci: their briefs, and the conversation that fills
// them (/accounts/:id/da-vinci/store). The rules and the words are in src/storeMaker/; this
// keeps the briefs per account and asks the AI. A reply is worked out from the brief alone, so
// one that was under way when the page was reloaded or left is picked up again (`catchUp`).

/** The least time a reply takes: an answer that lands at once reads as a page glitch, not as a reply. */
const PACE_MS = 700
/** A message this short is one the rules can follow word for word; a longer one the AI reads better. */
const PLAIN_WORDS = 6

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

export const useStoreMakerStore = defineStore('storeMaker', () => {
  const lists = ref<Record<string, StoreBrief[]>>({})
  /** What Da Vinci is doing, by brief. */
  const working = ref<Record<string, keyof typeof WORKING>>({})
  /** False once the browser refused to keep a brief: the page says a reload will lose it. */
  const kept = ref(true)
  let pace = PACE_MS

  function briefs(accountId: string): StoreBrief[] {
    lists.value[accountId] ??= readBriefs(browserStorage(), accountId)
    return lists.value[accountId]!
  }

  const find = (accountId: string, id: string): StoreBrief | undefined => briefs(accountId).find((brief) => brief.id === id)

  /** Puts a changed brief in its place and keeps it. */
  function save(brief: StoreBrief): StoreBrief {
    const next = { ...brief, updatedAt: new Date().toISOString() }
    lists.value = { ...lists.value, [brief.accountId]: withBrief(briefs(brief.accountId), next) }
    kept.value = writeBriefs(browserStorage(), brief.accountId, lists.value[brief.accountId]!)
    return next
  }

  function remove(accountId: string, id: string): void {
    const rest = briefs(accountId).filter((brief) => brief.id !== id)
    lists.value = { ...lists.value, [accountId]: rest }
    kept.value = writeBriefs(browserStorage(), accountId, rest)
  }

  const withTurn = (brief: StoreBrief, turn: Omit<Turn, 'id'>): StoreBrief => ({ ...brief, turns: [...brief.turns, { id: makeId(turn.by === 'davinci' ? 'd' : 'm'), ...turn }] })

  /** The merchant's message, with the photos that came with it. */
  function withMessage(brief: StoreBrief, text: string, photos: readonly BriefPhoto[]): StoreBrief {
    const room = photos.slice(0, Math.max(0, MAX_BRIEF_PHOTOS - brief.photos.length))
    const all = [...brief.photos, ...room]
    return withTurn({ ...brief, photos: all, photoColors: colorsTogether(all.map((photo) => photo.colors)) }, { by: 'merchant', text, ...(room.length && { photoIds: room.map((photo) => photo.id) }) })
  }

  /** Starts a store from the merchant's first message. Returns the brief's id at once; the reply follows. */
  function start(accountId: string, idea: string, photos: readonly BriefPhoto[] = []): string {
    const now = new Date().toISOString()
    const text = idea.trim()
    const brief = save(withMessage({
      id: makeId('store'), accountId, createdAt: now, updatedAt: now, idea: text, ...readIdea(text), wish: '',
      photos: [], photoColors: [], ideas: { names: [], buyers: [] }, asking: null, settled: [], brand: null, lookIndex: 0, catalog: [], currency: 'USD', offer: null, done: [], turns: [],
    }, text, photos))
    void reply(accountId, brief.id)
    return brief.id
  }

  /** The merchant's next message. Nothing happens while Da Vinci is still answering the last one. */
  function say(accountId: string, id: string, text: string, photos: readonly BriefPhoto[] = []): Promise<void> {
    const brief = find(accountId, id)
    if (!brief || working.value[id] || (!text.trim() && !photos.length)) return Promise.resolve()
    save(withMessage(brief, text.trim(), photos))
    return reply(accountId, id)
  }

  /** Answers a message that never got its answer (the page was reloaded while Da Vinci was at it). */
  function catchUp(accountId: string, id: string): Promise<void> {
    const brief = find(accountId, id)
    return brief && !working.value[id] && brief.turns[brief.turns.length - 1]?.by === 'merchant' ? reply(accountId, id) : Promise.resolve()
  }

  async function reply(accountId: string, id: string): Promise<void> {
    const brief = find(accountId, id)
    const turn = brief?.turns[brief.turns.length - 1]
    if (!brief || turn?.by !== 'merchant') return
    const began = Date.now()
    doing(brief, 'thinking')
    const answer = await answerTo(brief, turn)
    const rest = pace - (Date.now() - began)
    if (rest > 0) await new Promise((resolve) => setTimeout(resolve, rest))
    const { [id]: _done, ...others } = working.value
    working.value = others
    // Deleted, or answered in another tab, while this one was being worked out.
    if (find(accountId, id)?.turns.length === brief.turns.length) save(answer)
  }

  const doing = (brief: StoreBrief, what: keyof typeof WORKING) => {
    working.value = { ...working.value, [brief.id]: what }
  }

  async function answerTo(brief: StoreBrief, turn: Turn): Promise<StoreBrief> {
    const text = turn.text
    const settle = (question: Question, over: Partial<StoreBrief>): StoreBrief => ({ ...brief, ...over, settled: [...new Set([...brief.settled, question])] })
    const again = (question: Question) => withTurn(brief, { by: 'davinci', text: AGAIN[question] ?? ask(question, brief) })
    if (brief.asking === null && !brief.brand) return next(await readFirst(brief), { first: true })
    if (brief.brand && brief.done.includes('brand')) return await answerCatalog(brief, turn, helpFor(brief), aboutBrand(text)) ?? rebranded(brief, brief.brand, text)

    switch (brief.asking) {
      case 'goods': {
        const idea = `${brief.idea}. ${text}`
        const own = readIdea(text)
        // "Candles" alone says what it sells; a sentence that names nothing does not.
        const product = own.product || (text.split(/\s+/).length <= 6 && !leavesIt(text) ? line(text.toLowerCase().replace(/[.!?]+$/, ''), 60) : null)
        if (!product) return again('goods')
        const read = await readFirst({ ...brief, idea, kind: own.kind, product, name: brief.name ?? own.name, audience: brief.audience ?? own.audience })
        return next({ ...read, settled: [...brief.settled, 'goods'] }, { said: heard('goods', read, false) })
      }
      case 'name': {
        const ideas = brief.ideas.names
        const chose = leavesIt(text) || /^\W*(?:no|nope|not yet|none)\b.{0,20}$/i.test(text)
        const typed = cleanName(text.replace(/^\W*(?:yes|yeah|yep|sure)?[\s,.:]*(?:(?:it(?:'|’)?s|it is|it will be|we(?:'|’)re|we are|the name is|call it|let(?:'|’)?s (?:call it|go with|use)|i like|maybe)\s+)?(?:called\s+|named\s+)?/i, ''))
        const name = chose ? ideas[0]! : nameIn(text) ?? (typed && typed.split(' ').length <= 5 ? capital(typed) : null)
        if (!name || [...name].length > NAME_MAX) return again('name')
        const named = settle('name', { name })
        return next(named, { said: heard('name', named, chose) + (chose || ideas.includes(name) ? ` ${NAME_NOTE}` : '') })
      }
      case 'audience': {
        const chose = leavesIt(text)
        const known = settle('audience', { audience: chose ? brief.ideas.buyers[0]! : capital(text.replace(/\s+/g, ' ').replace(/[.!]+$/, '').slice(0, AUDIENCE_MAX)) })
        return next(known, { said: heard('audience', known, chose) })
      }
      case 'look':
        return next(settle('look', { feel: feelIn(text), wish: leavesIt(text) ? '' : text }), {})
      default:
        return brief.brand ? changed(brief, brief.brand, turn) : next(brief, {})
    }
  }

  /** Reads the first message, with the AI's help when it answers, and has something to offer for every question. */
  async function readFirst(brief: StoreBrief): Promise<StoreBrief> {
    doing(brief, brief.photos.length ? 'photos' : 'idea')
    const read = mergeIdea(brief, await askStoreBrief('idea', { idea: brief.idea }), brief.idea)
    const { names, buyers } = KINDS[read.kind]
    return {
      ...brief, name: read.name, kind: read.kind, product: read.product, audience: read.audience, feel: read.feel,
      ideas: { names: read.names.length === 3 ? read.names : [...names], buyers: read.buyers.length === 3 ? read.buyers : [...buyers] },
    }
  }

  /** Goes on: asks the next question, or draws the brand when there is nothing left to ask. */
  async function next(brief: StoreBrief, { first = false, said = '' }: { first?: boolean; said?: string }): Promise<StoreBrief> {
    const question = nextQuestion(brief)
    if (question && question !== 'approve') {
      return withTurn({ ...brief, asking: question }, { by: 'davinci', text: [said, ask(question, brief, first)].filter(Boolean).join(' ') })
    }
    return shown(brief, await draw(brief), said)
  }

  /** Shows a brand in the conversation and asks what the merchant thinks of it. */
  function shown(brief: StoreBrief, { brand, said }: { brand: Brand; said: string }, before = ''): StoreBrief {
    const earlier = brief.turns.filter((turn) => turn.brand).length
    const question = earlier ? askAfterChange(earlier - 1) : ask('approve', brief)
    return withTurn({ ...brief, brand, name: brand.name, asking: 'approve' }, { by: 'davinci', brand, text: [before, said, question].filter(Boolean).join(' ') })
  }

  async function draw(brief: StoreBrief, avoid: string[] = []): Promise<{ brand: Brand; said: string }> {
    doing(brief, 'brand')
    const colors = colorsNamedIn(brief.wish).map((color) => color.hex)
    const base = brandFor(brief, brief.lookIndex, colors)
    const own = [brief.idea, brief.wish].join(' ')
    const raw = await askStoreBrief('brand', {
      name: base.name, product: brief.product, audience: base.audience, feel: brief.feel ?? undefined, wish: brief.wish || undefined,
      photoColors: brief.photoColors.length ? brief.photoColors : undefined, avoid: avoid.length ? avoid : undefined,
      looks: looksFor(brief.kind, brief.feel ?? undefined).slice(brief.lookIndex % 8, (brief.lookIndex % 8) + 4).map(({ palette, headingFont, feel }) => ({ main: palette.main, pop: palette.pop, soft: palette.soft, headingFont, feel })),
    })
    // The merchant's photos and the colours they named decide; so does the next look on the list, which the AI only puts in words.
    const merged = mergeBrand(base, raw, own, { keepColors: base.source !== 'davinci' || avoid.length > 0 })
    const brand = avoid.length ? { ...merged, headingFont: base.headingFont, bodyFont: base.bodyFont, corner: base.corner } : merged
    const why = raw && base.source === 'davinci' && !avoid.length ? line((raw as { said?: unknown }).said, 240) : null
    return { brand, said: why ? `Here is ${brand.name}. ${why}` : reasonFor(brand, brief) }
  }

  /** What the merchant thinks of the brand: happy, another one, or this one changed. */
  async function changed(brief: StoreBrief, brand: Brand, { text, photoIds }: Turn): Promise<StoreBrief> {
    if (photoIds?.length) {
      const redrawn = await draw({ ...brief, wish: text })
      return shown(brief, { brand: { ...redrawn.brand, headingFont: brand.headingFont, bodyFont: brand.bodyFont, corner: brand.corner }, said: redrawn.said })
    }
    if (approves(text)) return beginCatalog({ ...brief, asking: null, done: [...new Set([...brief.done, 'brand' as const])] }, helpFor(brief))
    const result = await anotherBrand(brief, brand, text)
    return result ? shown(result.brief, result) : withTurn(brief, { by: 'davinci', text: NOT_FOLLOWED })
  }

  /** The brand as a message asks for it: the next look, or this one changed. Null when neither could be made of it. */
  async function anotherBrand(brief: StoreBrief, brand: Brand, text: string): Promise<{ brief: StoreBrief; brand: Brand; said: string } | null> {
    if (wantsAnotherLook(text)) {
      const onward = { ...brief, lookIndex: brief.lookIndex + 1, wish: '', photoColors: [] }
      return { brief: { ...onward, photoColors: brief.photoColors }, ...(await draw(onward, [brand.palette.main])) }
    }
    doing(brief, 'change')
    const plain = changeBrand(brand, text)
    if (plain && text.split(/\s+/).length <= PLAIN_WORDS) return { brief, ...plain }
    const { palette, ...rest } = brand
    const raw = await askStoreBrief('brand', { change: text, product: brief.product, current: { ...rest, main: palette.main, pop: palette.pop, soft: palette.soft } })
    const result = mergeChange(brand, raw, [brief.idea, brief.wish, text].join(' ')) ?? plain
    return result && { brief, ...result }
  }

  /** The brand changed while the talk is of products: the new one is shown, and the open question asked again. */
  async function rebranded(brief: StoreBrief, brand: Brand, text: string): Promise<StoreBrief> {
    const result = await anotherBrand(brief, brand, text)
    const question = brief.asking ? ask(brief.asking, brief) : ''
    if (!result) return withTurn(brief, { by: 'davinci', text: NOT_FOLLOWED })
    return withTurn({ ...result.brief, brand: result.brand, name: result.brand.name }, { by: 'davinci', brand: result.brand, text: [result.said, question].filter(Boolean).join(' ') })
  }

  const helpFor = (brief: StoreBrief): CatalogHelp => ({ ai: (input) => askStoreBrief('catalog', input), id: makeId, busy: () => doing(brief, 'catalog') })

  // ── The merchant's own hand on the catalog ──

  /** Saves a product changed in its form, with any photos added there. Not while Da Vinci is answering: its answer would not know of it. */
  function saveProduct(accountId: string, id: string, item: CatalogItem, photos: readonly BriefPhoto[] = []): boolean {
    const brief = find(accountId, id)
    if (!brief || working.value[id]) return false
    const known = brief.catalog.some((each) => each.id === item.id)
    const mine = { ...item, guess: false }
    const settled = [...new Set([...brief.settled, 'products' as const])]
    save(afterEdit({ ...brief, settled, photos: [...brief.photos, ...photos].slice(0, MAX_BRIEF_PHOTOS), catalog: known ? brief.catalog.map((each) => (each.id === item.id ? mine : each)) : [...brief.catalog, mine] }, helpFor(brief)))
    return true
  }

  /** Takes a product out, and any set it was in. Returns the way back; null while Da Vinci is answering. */
  function removeProduct(accountId: string, id: string, itemId: string): (() => void) | null {
    const brief = find(accountId, id)
    if (!brief || working.value[id]) return null
    save({ ...brief, catalog: brief.catalog.filter((item) => item.id !== itemId && !item.parts?.includes(itemId)) })
    return () => {
      const now = find(accountId, id)
      if (now) save({ ...now, catalog: brief.catalog })
    }
  }

  // The same store open in another tab: follow it, but not under a reply being worked out here.
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', (event) => {
      for (const accountId of Object.keys(lists.value)) {
        if (event.key !== briefsKey(accountId) || lists.value[accountId]!.some((brief) => working.value[brief.id])) continue
        lists.value = { ...lists.value, [accountId]: readBriefs(browserStorage(), accountId) }
      }
    })
  }

  return {
    briefs, find, start, say, catchUp, remove, saveProduct, removeProduct, working, kept,
    /** Tests only: replies without the wait. */
    setPace: (ms: number) => { pace = ms },
  }
})
