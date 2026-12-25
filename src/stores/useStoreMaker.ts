import { ref } from 'vue'
import { defineStore } from 'pinia'
import { askStoreBrief } from '@/services/storeBriefClient'
import { makeId } from '@/davinci/conversation'
import { aboutBrand, brandFor, changeBrand, wantsAnotherLook, type Brand } from '@/storeMaker/brand'
import { MAX_CHANGES, NO_STORE_YET, coreOf, hasDraft, nextQuestion, numbered, sameCore, type BriefPhoto, type Question, type StoreBrief, type StoreCore, type Turn } from '@/storeMaker/brief'
import { readCatalog, stems, type CatalogItem } from '@/storeMaker/catalog'
import { afterEdit, answerCatalog, beginCatalog, type CatalogHelp } from '@/storeMaker/catalogReplies'
import { applyEdit, cleanWords, placeAsked, readEdit, wantsPart, wantsReviews, type EditResult, type StoreEdit } from '@/storeMaker/storeEdits'
import { FEATURES, aboutBooking, asksWhoBooked, changeBooking, changeSubscribe, changeTrade, featureFrom, featureNamed, missing, readSaid, together, wantsFeature, wantsOff, type Adding, type Feature, type FeatureQuestion, type FeatureSaid } from '@/storeMaker/features'
import { FEATURE_AGAIN, FEATURE_NAMES, FEATURE_OFF, NOT_THEN, NO_TIMES_LEFT, OTHER_MONEY, WHICH_FEATURE, WHO_BOOKED, askFeature, featureAdded, featureChanged, featureLines, notOn, onAlready } from '@/storeMaker/featureReplies'
import { mergeBrand, mergeChange, mergeEdits, mergeFeature, mergeIdea, line } from '@/storeMaker/aiAnswers'
import { colorsNamedIn, colorsTogether } from '@/storeMaker/colors'
import {
  AGAIN, ASK_PART, CATALOG_NOT_FOLLOWED, CHANGE_WHAT, DRAFT_FIRST, DRAFT_MORE, HOW_TO_LAUNCH, NAME_NOTE, NOTHING_TO_PUBLISH, NOTHING_TO_UNDO, NOT_FOLLOWED, NO_REVIEWS, NO_ROOM, NO_STORE_LEFT, ONLY_PRODUCT, RESTORED, SAME_CURRENCY, STORE_FOLLOWS, STORE_GONE, WORKING,
  anotherTheme, approves, ask, askAfterChange, askWords, cannot, foundElsewhere, heard, leavesIt, notNow, published, quoted, reasonFor, sameAsCompany, storeOpened, storeReady, undone, undoneAll, wantsLaunch, wantsPublish, wantsUndo, wantsUndoAll,
} from '@/storeMaker/conversation'
import { AUDIENCE_MAX, NAME_MAX, cleanName, feelIn, nameIn, readIdea } from '@/storeMaker/idea'
import { KINDS, looksFor } from '@/storeMaker/looks'
import { SAMPLE_HERO, isSampleIdea, sampleAnswer } from '@/storeMaker/sample'
import { forgetMade, madeStoreOf, saveMade } from '@/storeMaker/madeStores'
import { MAX_BRIEF_PHOTOS, briefsKey, readBriefs, withBrief, writeBriefs } from '@/storeMaker/storage'
import { browserStorage } from './demoKeep'
import { TRIAL_WORKSPACE_FALLBACK, useAccountsStore } from './useAccounts'
import { useDemoStores } from './useDemoStores'
import { useOnboardingStore } from './useOnboarding'
import { useSalesChannelsStore } from './useSalesChannels'
import { useStoreChangesStore } from './useStoreChanges'

// The stores a merchant is making with Da Vinci: their briefs, and the conversation that fills
// them (/accounts/:id/da-vinci/store). The rules and the words are in src/storeMaker/; this
// keeps the briefs per account and asks the AI. A reply is worked out from the brief alone, so
// one that was under way when the page was reloaded or left is picked up again (`catchUp`).

/** The least time a reply takes: an answer that lands at once reads as a page glitch, not as a reply. */
const PACE_MS = 700
/** Longer the first time the store is built: it is the moment the merchant came for, and it should be seen. */
const BUILD_MS = 2200
/** A message this short is one the rules can follow word for word; a longer one the AI reads better. */
const PLAIN_WORDS = 6

/** What Get started asks for that a store Da Vinci fills has: products, and a look. */
const FILLED_TASKS = ['first-product', 'theme']

const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

export const useStoreMakerStore = defineStore('storeMaker', () => {
  const lists = ref<Record<string, StoreBrief[]>>({})
  /** What Da Vinci is doing, by brief. */
  const working = ref<Record<string, keyof typeof WORKING>>({})
  /** False once the browser refused to keep a brief: the page says a reload will lose it. */
  const kept = ref(true)
  /** The AI's answer; for the rehearsed shop the written one, where there is one. */
  const askAi = async (brief: StoreBrief, task: Parameters<typeof askStoreBrief>[0], input: Parameters<typeof askStoreBrief>[1]): Promise<unknown> =>
    (isSampleIdea(brief.idea) && sampleAnswer(task, input)) || askStoreBrief(task, input)

  let pace = PACE_MS
  /** What the merchant asked Da Vinci for elsewhere ("open a store for my candles"), until the page takes it up. */
  let suggested = ''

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

  /** Whether Da Vinci can make this account a store: its plan has room for one, or the one it came with is still empty. */
  const canMake = (accountId: string): boolean => !!useDemoStores().ownStoreOf(accountId) || !useDemoStores().storesFull(accountId)

  const accountOf = (accountId: string) => useAccountsStore().accounts.find((account) => account.id === accountId)

  /** Deletes a brief, and the store it made if that never opened: nothing else leads to it. One that is open stays, and the one the account came with is empty again. */
  function remove(accountId: string, id: string): void {
    const brief = find(accountId, id)
    if (brief && channelOf(brief)?.webStore?.unopened) {
      const { channelId, own } = brief.store!
      if (own) useDemoStores().unfill(channelId, accountOf(accountId)?.name ?? 'My store')
      else useDemoStores().remove(channelId)
      if (own) for (const task of FILLED_TASKS) useOnboardingStore().uncomplete(task)
    }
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
      ...(isSampleIdea(text) && { hero: SAMPLE_HERO }),
      id: makeId('store'), accountId, createdAt: now, updatedAt: now, idea: text, ...readIdea(text), wish: '',
      photos: [], photoColors: [], ideas: { names: [], buyers: [] }, asking: null, settled: [], brand: null, lookIndex: 0, catalog: [], currency: 'USD', offer: null, ...NO_STORE_YET, done: [], turns: [],
    }, text, photos))
    void reply(accountId, brief.id)
    return brief.id
  }

  /** The merchant's next message. Nothing happens while Da Vinci is still answering the last one. */
  function say(accountId: string, id: string, text: string, photos: readonly BriefPhoto[] = []): Promise<void> {
    if (!find(accountId, id) || working.value[id] || (!text.trim() && !photos.length)) return Promise.resolve()
    checkStore(accountId, id)
    const brief = find(accountId, id)!
    save(withMessage(brief, text.trim(), photos))
    return reply(accountId, id)
  }

  /** Answers a message that never got its answer (the page was reloaded while Da Vinci was at it). */
  function catchUp(accountId: string, id: string): Promise<void> {
    checkStore(accountId, id)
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
    const building = !answer.store && answer.done.includes('catalog')
    if (building) doing(brief, 'store')
    const rest = building ? (pace && BUILD_MS) : pace - (Date.now() - began)
    if (rest > 0) await new Promise((resolve) => setTimeout(resolve, rest))
    const { [id]: _done, ...others } = working.value
    working.value = others
    // Deleted, or answered in another tab, while this one was being worked out.
    if (find(accountId, id)?.turns.length === brief.turns.length) save(settle(brief, answer, quoted(turn.text || 'the photos')))
  }

  const doing = (brief: StoreBrief, what: keyof typeof WORKING) => {
    working.value = { ...working.value, [brief.id]: what }
  }

  async function answerTo(brief: StoreBrief, turn: Turn): Promise<StoreBrief> {
    const text = turn.text
    const settle = (question: Question, over: Partial<StoreBrief>): StoreBrief => ({ ...brief, ...over, settled: [...new Set([...brief.settled, question])] })
    const again = (question: Question) => withTurn(brief, { by: 'davinci', text: AGAIN[question] ?? ask(question, brief) })
    if (brief.asking === null && !brief.brand) return next(await readFirst(brief), { first: true })
    if (brief.brand && brief.store) return changedStore(brief, brief.brand, turn)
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
        // Da Vinci's own: the company's name, offered first, is the merchant's.
        const ideas = brief.ideas.names.filter((idea) => idea !== companyOf(brief))
        if (sameAsCompany(text)) {
          const account = cleanName(accountOf(brief.accountId)?.name)
          if (!account || account === TRIAL_WORKSPACE_FALLBACK) return again('name')
          const same = settle('name', { name: account })
          return next(same, { said: heard('name', same, false) })
        }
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
    const read = mergeIdea(brief, await askAi(brief, 'idea', { idea: brief.idea }), brief.idea)
    const { names, buyers } = KINDS[read.kind]
    return {
      ...brief, name: read.name, kind: read.kind, product: read.product, audience: read.audience, feel: read.feel,
      ideas: { names: withCompany(brief, read.names.length === 3 ? read.names : [...names]), buyers: read.buyers.length === 3 ? read.buyers : [...buyers] },
    }
  }

  /** What someone who just signed up said their company is called. Not for the rehearsed shop, which has a name of its own. */
  function companyOf({ accountId, idea }: StoreBrief): string | null {
    const account = useDemoStores().ownStoreOf(accountId) && !isSampleIdea(idea) ? accountOf(accountId)?.name : undefined
    return account && account !== TRIAL_WORKSPACE_FALLBACK ? cleanName(account) : null
  }
  /** The company's own name is the first one to offer. */
  function withCompany(brief: StoreBrief, names: string[]): string[] {
    const company = companyOf(brief)
    return company ? [company, ...names.filter((name) => name !== company)].slice(0, 3) : names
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
    const raw = await askAi(brief, 'brand', {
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
    const raw = await askAi(brief, 'brand', { change: text, product: brief.product, current: { ...rest, main: palette.main, pop: palette.pop, soft: palette.soft } })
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

  const helpFor = (brief: StoreBrief): CatalogHelp => ({ ai: (input) => askAi(brief, 'catalog', input), id: makeId, busy: () => doing(brief, 'catalog') })

  // ── The store, and changing it ──

  const answered = (brief: StoreBrief, text: string, over: Partial<StoreBrief> = {}) => withTurn({ ...brief, wordsFor: null, adding: null, ...over }, { by: 'davinci', text })

  /**
   * What the merchant says once there is a store. In order: taking back and publishing, what the
   * store can do (bookings, subscriptions, business accounts), the page itself (its words and parts),
   * what it sells, how it looks; and for words no rule follows, the AI says which of these it is.
   */
  async function changedStore(asked: StoreBrief, brand: Brand, turn: Turn): Promise<StoreBrief> {
    let brief = asked
    const { text } = turn
    const changes = useStoreChangesStore()
    const open = !!brief.live
    const other = changes.runsAnotherTheme(brief)
    if (other) return answered(brief, anotherTheme(other))
    // Asked for words, and they would rather not: that is what is dropped, not the last change.
    if (brief.wordsFor && (notNow(text) || leavesIt(text) || /\b(?:never ?mind|cancel|forget it|leave it|no,? thanks)\b/i.test(text))) return answered(brief, 'Then it stays as it is.')
    if (brief.adding && /\b(?:never ?mind|cancel|forget it|leave it|not now|later|skip|undo|no,? thanks|stop)\b/i.test(text)) return answered(brief, NOT_THEN)
    if (wantsUndoAll(text) && brief.changes.length) return takenBack(brief, brief.changes.length)
    if (wantsUndo(text)) return brief.changes.length ? takenBack(brief, 1) : answered(brief, NOTHING_TO_UNDO)
    if (open && wantsPublish(text)) return hasDraft(brief) ? putLive(brief) : answered(brief, NOTHING_TO_PUBLISH)
    if (!open && wantsLaunch(text)) return answered(brief, HOW_TO_LAUNCH)

    const core = coreOf(brief)
    const view = changes.view(brief)
    const edit = readEdit(text, core, view)
    // Not while words were asked for: "Book a class" may be the headline.
    const feature = brief.wordsFor ? null : await featured(brief, text, !!edit)
    if (feature) return feature
    // Asked about a feature, the merchant went on to something else: that is dropped.
    brief = { ...brief, adding: null }
    // The words Da Vinci asked for, unless the merchant went on to something else.
    const priced = /^\W*(?:the|our|my)\b.+\b(?:is|are|costs?)\b\D{0,4}\d/i.test(text)
    if (brief.wordsFor && !edit && !priced) {
      const given = brief.wordsFor === 'part' ? readEdit(`add a section about ${text}`, core, view) : cleanWords(text, brief.wordsFor) && { do: 'words' as const, place: brief.wordsFor, text: cleanWords(text, brief.wordsFor) }
      if (given) return edited(brief, [given])
    }
    if (edit) return edited(brief, [edit])
    if (wantsReviews(text)) return answered(brief, NO_REVIEWS)
    if (/\bchange (?:something|a few things)\b/i.test(text)) return answered(brief, CHANGE_WHAT)
    if (wantsPart(text)) return answered(brief, ASK_PART, { wordsFor: 'part' })

    const elsewhere = foundElsewhere(text)
    if (elsewhere) return answered(brief, elsewhere)

    // In the middle of something about the products, a photo, or words the catalog's rules follow.
    const midway = !brief.done.includes('catalog')
    const reading = readCatalog(text, brief.catalog, { kind: brief.kind, asking: 'other', id: () => makeId('p') })
    const products = midway || !!turn.photoIds?.length || /\d/.test(text) || [reading.added, reading.removed, reading.priced, reading.counted, reading.renamed].some((some) => some.length)
    if (!aboutBrand(text) && products) {
      // A long message about nothing the store sells may not be about a new product either: the AI says which.
      const known = reading.removed.length > 0 || [...reading.priced, ...reading.counted, ...reading.renamed].some((id) => brief.catalog.some((item) => item.id === id))
      const unsure = !midway && !turn.photoIds?.length && !known && text.split(/\s+/).length > PLAIN_WORDS * 2
      const told = unsure ? await askEdit(brief, text) : null
      const other = told && mergeEdits(told, { view, layout: brief.layout, own: ownWords(brief) }).about === 'feature' ? mergeFeature(told, { message: text, own: ownWords(brief), catalog: brief.catalog, now: brief.features.booking }) : null
      if (other?.feature) return onFeature(brief, other.feature, other.said, other.off, '')
      return sold(brief, turn)
    }
    if (aboutBrand(text)) return rebranded(brief, brand, text)

    const place = placeAsked(text, view)
    const raw = await askEdit(brief, text, place && { place: place.place })
    const read = mergeEdits(raw, { view, layout: brief.layout, own: ownWords(brief) })
    if (read.edits.length) return edited(brief, read.edits)
    if (read.about === 'feature') {
      const told = mergeFeature(raw, { message: text, own: ownWords(brief), catalog: brief.catalog, now: brief.features.booking })
      if (told.feature) return onFeature(brief, told.feature, told.said, told.off, '')
    }
    if (read.about === 'brand') return rebranded(brief, brand, text)
    if (read.about === 'products') return sold(brief, turn)
    if (place) return answered(brief, askWords(place.label, view.words[place.place] ?? ''), { wordsFor: place.place })
    if (raw) return answered(brief, wantsReviews(read.missing ?? '') ? NO_REVIEWS : cannot(read.missing))
    // Without the AI: it may still be about the look ("something for the winter").
    const look = await anotherBrand(brief, brand, text)
    return look ? rebranded(brief, brand, text) : answered(brief, cannot(null))
  }

  /** Asks the AI what a change is, with the page and what the store does now. */
  function askEdit(brief: StoreBrief, message: string, more: object = {}): Promise<unknown> {
    doing(brief, 'page')
    const view = useStoreChangesStore().view(brief)
    const { name, audience, voice } = brief.brand!
    return askAi(brief, 'edit', {
      message, shop: name, sells: brief.product, audience, voice,
      page: view.parts.map((key) => ({ key, title: view.words[`${key}.title`] ?? view.words[`${key}.headline`], text: view.words[`${key}.text`] ?? view.words[`${key}.line`] })),
      words: view.words, products: brief.catalog.map((item) => item.name),
      ...(brief.features.booking && { bookings: { ...brief.features.booking, week: factsOf(brief, 'booking') } }), ...more,
    })
  }

  // ── What the store can do ──

  /** What a feature is set to now, in a line. */
  const factsOf = (brief: StoreBrief, feature: Feature): string => featureLines(brief.features, brief.catalog, brief.currency).find((each) => each.feature === feature)?.value ?? ''

  /**
   * A message about bookings, subscriptions or business accounts: the answer to what Da Vinci asked
   * about one, or a request. Null when it is about something else. `edits`: it reads as a change to the page.
   */
  async function featured(brief: StoreBrief, text: string, edits: boolean): Promise<StoreBrief | null> {
    const { adding, features: { booking } } = brief
    const reading = (asking: FeatureQuestion | null) => ({ asking, currency: brief.currency, catalog: brief.catalog, ...(booking && { now: booking }) })
    if (adding?.feature) {
      const question = missing(adding)!
      const ask = (reply: string) => answered(brief, reply, { adding })
      if (leavesIt(text)) return ask(`That one is yours to say. ${FEATURE_AGAIN[question]}`)
      const said = readSaid(adding.feature, text, reading(question))
      if (said.otherMoney) return ask(OTHER_MONEY)
      if (Object.keys(said).length) return goOn(brief, { feature: adding.feature, said: together(adding.said, said) })
      if (edits || aboutBrand(text) || (featureNamed(text) ?? adding.feature) !== adding.feature) return edits || aboutBrand(text) ? null : featured({ ...brief, adding: null }, text, false)
      const told = mergeFeature(await askEdit(brief, text, { asked: FEATURE_AGAIN[question] }), { message: text, own: ownWords(brief), catalog: brief.catalog, now: brief.features.booking })
      return told.feature === adding.feature && Object.keys(told.said).length ? goOn(brief, { feature: adding.feature, said: together(adding.said, told.said) }) : ask(FEATURE_AGAIN[question])
    }
    if (booking && asksWhoBooked(text)) return answered(brief, WHO_BOOKED)
    // "The Saturday mug is $30": a product named outright is what it is about.
    const words = stems(text)
    const product = brief.catalog.some((item) => stems(item.name).every((word) => words.includes(word)))
    const feature = featureNamed(text) ?? (booking && !edits && !product && aboutBooking(text, booking) ? 'booking' : null)
    if (!feature) return !edits && wantsFeature(text) ? answered(brief, WHICH_FEATURE, { adding: { feature: null, said: {} } }) : null
    const said = readSaid(feature, text, reading(null))
    if (said.otherMoney) return answered(brief, OTHER_MONEY, brief.features[feature] ? {} : { adding: { feature, said: together({}, said) } })
    // It is on, and the rules found nothing in the message to change: the AI may.
    if (brief.features[feature] && !Object.keys(said).length && !wantsOff(text) && text.split(/\s+/).length > PLAIN_WORDS) {
      const told = mergeFeature(await askEdit(brief, text), { message: text, own: ownWords(brief), catalog: brief.catalog, now: brief.features.booking })
      if (told.feature === feature) return onFeature(brief, feature, told.said, told.off, '')
    }
    return onFeature(brief, feature, said, wantsOff(text), text)
  }

  /** Adds, changes or takes out a feature. `text`: the message the rules read `said` from; empty when the AI did, which says how things should be, not what to add. */
  function onFeature(brief: StoreBrief, feature: Feature, said: FeatureSaid, off: boolean, text: string): StoreBrief {
    const { booking, subscribe, trade } = brief.features
    if (!brief.features[feature]) return off ? answered(brief, notOn(feature)) : goOn(brief, { feature, said: together({}, said) }, true)
    const next = feature === 'booking' ? changeBooking(booking!, said, text) : feature === 'subscribe' ? changeSubscribe(subscribe!, said, text) : changeTrade(trade!, said)
    if (next === 'empty') return answered(brief, NO_TIMES_LEFT)
    if (next) {
      const features = { ...brief.features, [feature]: next }
      return withTurn({ ...brief, features, wordsFor: null, adding: null }, { by: 'davinci', at: `feature:${feature}`, text: featureChanged(feature, brief.features, features, brief.catalog, brief.currency) })
    }
    if (!off) return answered(brief, onAlready(feature, factsOf(brief, feature)))
    const { [feature]: _gone, ...features } = brief.features
    return withTurn({ ...brief, features, wordsFor: null, adding: null }, { by: 'davinci', at: 'top', text: FEATURE_OFF[feature] })
  }

  /** Asks the next thing about a feature, or adds it when nothing is missing. */
  function goOn(brief: StoreBrief, adding: Adding, first = false): StoreBrief {
    if (missing(adding)) return answered(brief, askFeature(adding, first), { adding })
    const feature = adding.feature!
    const features = { ...brief.features, ...featureFrom(adding) }
    const layout = { ...brief.layout, hidden: brief.layout.hidden.filter((key) => key !== feature) }
    return withTurn({ ...brief, features, layout, wordsFor: null, adding: null }, { by: 'davinci', at: `feature:${feature}`, text: featureAdded(feature, features, brief.catalog, brief.currency) })
  }

  /** Everything the merchant has written, for telling their claims from invented ones. */
  const ownWords = (brief: StoreBrief): string => [brief.idea, brief.wish, ...brief.turns.filter((turn) => turn.by === 'merchant').map((turn) => turn.text)].join(' ')

  /** A message about the products, answered as the catalog's talk is. */
  async function sold(brief: StoreBrief, turn: Turn): Promise<StoreBrief> {
    // To the catalog's talk a store that is open is one that is made: there is nothing left to ask.
    const resting = brief.asking === 'change' || brief.asking === 'launch'
    const answer = await answerCatalog({ ...brief, asking: resting ? 'launch' : brief.asking }, turn, helpFor(brief), false)
    if (!answer) return answered(brief, cannot(null))
    const last = answer.turns[answer.turns.length - 1]!
    if (last.text === CATALOG_NOT_FOLLOWED) return answered(brief, cannot(null))
    if (brief.live && answer.currency !== brief.currency) return withTurn({ ...answer, wordsFor: null, currency: brief.currency }, { by: 'davinci', text: SAME_CURRENCY })
    return { ...answer, wordsFor: null }
  }

  /** The page changed, one edit after another. What could not be done is said. */
  function edited(brief: StoreBrief, edits: readonly StoreEdit[]): StoreBrief {
    const changes = useStoreChangesStore()
    let next = brief
    const said: string[] = []
    let at: string | undefined
    for (const edit of edits) {
      const result: EditResult | string = applyEdit(coreOf(next), edit, changes.view(brief, coreOf(next)), changes.payments(brief))
      if (typeof result === 'string') {
        said.push(result)
        continue
      }
      next = { ...next, words: result.core.words, layout: result.core.layout, catalog: result.core.catalog }
      said.push(result.said)
      at = result.at
    }
    return withTurn({ ...next, wordsFor: null }, { by: 'davinci', text: said.join(' '), ...(at && { at }) })
  }

  /** The last `count` changes taken back. */
  function takenBack(brief: StoreBrief, count: number): StoreBrief {
    const back = brief.changes[brief.changes.length - count]!
    const text = count > 1 ? undoneAll(count) : undone(back.asked)
    return answered({ ...brief, ...back.before, name: back.before.brand.name, changes: brief.changes.slice(0, -count), asking: brief.live ? 'change' : 'launch', offer: null, done: [...new Set([...brief.done, 'catalog' as const])] }, text)
  }
  /** The draft, given to shoppers: they have what the store shows (saved in `settle`). */
  const putLive = (brief: StoreBrief): StoreBrief => answered({ ...brief, live: brief.shown, changes: [] }, published(brief.changes.length))

  /**
   * The answer, with the store it calls for: made when the catalog is done, changed when something
   * it is made from changed, and given to shoppers when that is what was asked.
   * `asked`: the change in the merchant's words, for "Undone: …".
   */
  function settle(before: StoreBrief, answer: StoreBrief, asked: string): StoreBrief {
    const changes = useStoreChangesStore()
    const after: StoreBrief = answer.live && answer.asking === 'launch' ? { ...answer, asking: 'change' } : answer
    if (before.live && after.live !== before.live && after.live === after.shown) {
      changes.publish(before)
      return after
    }
    // Between two answers about the products: the store waits until each has a price again.
    if (!after.done.includes('catalog') || !after.brand) return after
    const core = coreOf(after)
    if (after.store && after.shown && sameCore(core, after.shown)) return after
    const next = { ...after, numbers: numbered(after.catalog, after.numbers) }
    if (!after.store) {
      if (!canMake(after.accountId)) return full(before, after, NO_STORE_LEFT)
      const built = build(next)
      return built ? withTurn({ ...built, shown: core }, { by: 'davinci', text: storeReady(after) }) : full(before, after)
    }
    if (!after.catalog.some((item) => item.price !== null)) return withTurn({ ...before, turns: after.turns.slice(0, before.turns.length) }, { by: 'davinci', text: ONLY_PRODUCT })
    const undoing = after.changes.length < before.changes.length
    const drawn = redrawn(next, before.shown!, core)
    if (!drawn) return full(before, after)
    if (undoing) return drawn
    const first = !hasDraft(before)
    // Adding a feature takes a few answers: it is taken back as one thing, by its name.
    const [added, gone] = [FEATURES.find((each) => core.features[each] && !before.shown!.features[each]), FEATURES.find((each) => !core.features[each] && before.shown!.features[each])]
    const label = added ? `adding ${FEATURE_NAMES[added]}` : gone ? `taking out ${FEATURE_NAMES[gone]}` : asked
    const done = { ...drawn, changes: [...after.changes, { id: makeId('c'), asked: label, before: before.shown! }].slice(-MAX_CHANGES) }
    const turns = [...done.turns]
    const last = turns[turns.length - 1]!
    // Changed by hand, in the product's form: the store shows it, and nobody has to say so.
    if (last.by !== 'davinci' || turns.length === before.turns.length) return done
    const at = last.at ?? (JSON.stringify(before.shown!.catalog) !== JSON.stringify(core.catalog) ? 'products' : undefined)
    turns[turns.length - 1] = { ...last, ...(at && { at }), text: `${last.text} ${!done.live ? STORE_FOLLOWS : first ? DRAFT_FIRST : DRAFT_MORE}` }
    return { ...done, turns }
  }
  const full = (before: StoreBrief, after: StoreBrief, text = NO_ROOM): StoreBrief => withTurn({ ...after, ...(before.shown ? { ...before.shown, name: before.name, changes: before.changes } : { asking: 'catalog', done: after.done.filter((stage) => stage !== 'catalog') }) }, { by: 'davinci', text })

  /** The store beside the conversation, drawn from `to`. Null when the browser has no room for it. */
  function redrawn(brief: StoreBrief, from: StoreCore, to: StoreCore): StoreBrief | null {
    const changes = useStoreChangesStore()
    const next = { ...brief, shown: to }
    if (brief.live) changes.draw(next, from, to)
    // Not open yet: built anew, as a whole. Unless the merchant changed something by hand, which a new one would lose.
    else if (!changes.touched(brief.store!.channelId) || from.currency !== to.currency) return build(next)
    else {
      changes.draw(next, from, to)
      changes.apply(next, from, to)
      changes.publishTheme(brief.store!.channelId)
    }
    return next
  }

  /** Makes the store this brief describes, or makes it again. Null when the browser has no room to keep it. */
  function build(brief: StoreBrief): StoreBrief | null {
    const brand = brief.brand!
    const madeId = brief.store?.madeId ?? (`made-${makeId('s')}` as const)
    // What it is made from first: a store that names something unreadable would be dropped at the next start.
    const kept = saveMade({
      id: madeId, version: (madeStoreOf(madeId)?.version ?? 0) + 1, madeAt: new Date().toISOString(),
      brand, kind: brief.kind, product: brief.product ?? '', catalog: brief.catalog, currency: brief.currency, photos: brief.photos,
      words: brief.words, layout: brief.layout, features: brief.features, numbers: brief.numbers, ...(brief.hero && { hero: brief.hero }),
    })
    if (!kept) return null
    const channels = useSalesChannelsStore()
    if (brief.store) {
      const { channelId } = brief.store
      if (channels.channels.find((channel) => channel.id === channelId)?.name !== brand.name && !channels.nameTaken(brief.accountId, brand.name)) channels.renameCreated(channelId, brand.name)
      useDemoStores().restore(channelId)
      return brief
    }
    const own = useDemoStores().ownStoreOf(brief.accountId)
    const free = (each: string) => each.toLowerCase() === own?.name.trim().toLowerCase() || !channels.nameTaken(brief.accountId, each)
    let name = brand.name
    for (let n = 2; !free(name); n++) name = `${brand.name} ${n}`
    const channel = (own && useDemoStores().fill(own.id, name, madeId))
      ?? useDemoStores().create(brief.accountId, { name, type: 'web_store', storeBuilderEnabled: true, merchandiseConnected: false, theme: madeId, unopened: true })
    if (own) for (const task of FILLED_TASKS) useOnboardingStore().complete(task)
    return { ...brief, store: { channelId: channel.id, madeId, ...(own && { own: true as const }) } }
  }

  /** The sales channel of a brief's store; undefined before it is made, or once it was deleted. */
  const channelOf = (brief: StoreBrief) => (brief.store ? useSalesChannelsStore().channels.find((channel) => channel.id === brief.store!.channelId) : undefined)

  /** Opens the store to shoppers. */
  function launch(accountId: string, id: string): boolean {
    const brief = find(accountId, id)
    const channel = brief && channelOf(brief)
    if (!channel || working.value[id] || !useSalesChannelsStore().openStore(channel.id)) return false
    save(withTurn({ ...brief!, asking: 'change', live: brief!.shown, changes: [], done: [...new Set([...brief!.done, 'store' as const])] }, { by: 'davinci', opened: true, text: storeOpened(brief!.brand!.name, channel.webStore!.domain) }))
    return true
  }

  /** A brief whose store was deleted from Sales channels goes back to its catalog, and offers to make it again. */
  function checkStore(accountId: string, id: string): void {
    const brief = find(accountId, id)
    if (!brief?.store) return
    const channel = channelOf(brief)
    // Opened from its own page in Maropost: the conversation knows it now.
    if (channel && !channel.webStore?.unopened && !brief.done.includes('store')) save({ ...brief, asking: 'change', live: brief.shown, changes: [], done: [...brief.done, 'store'] })
    if (channel) return followStore(accountId, id)
    forgetMade(brief.store.madeId)
    save(withTurn({ ...brief, store: null, shown: null, live: null, changes: [], asking: 'catalog', done: ['brand'] }, { by: 'davinci', text: STORE_GONE }))
  }

  /** The brief as the store is now: what was changed in Products since, or put back as it started. */
  function followStore(accountId: string, id: string): void {
    const brief = find(accountId, id)!
    const changes = useStoreChangesStore()
    if (changes.wasRestored(brief)) {
      const first = changes.coreOfMade(madeStoreOf(brief.store!.madeId)!)
      save(withTurn({ ...brief, ...first, name: first.brand.name, shown: first, live: first, changes: [], asking: 'change' }, { by: 'davinci', text: RESTORED }))
      return
    }
    const now = changes.catchUp(brief)
    if (now !== brief) save(now)
  }

  /** The buttons above the store, and under the last answer: the same as saying it. */
  function undo(accountId: string, id: string): void {
    const brief = find(accountId, id)
    if (brief?.changes.length && !working.value[id]) save(settle(brief, takenBack(brief, 1), ''))
  }
  function publish(accountId: string, id: string): void {
    const brief = find(accountId, id)
    if (brief && hasDraft(brief) && !working.value[id]) save(settle(brief, putLive(brief), ''))
  }

  // ── The merchant's own hand on the catalog ──

  /** Saves a product changed in its form, with any photos added there. Not while Da Vinci is answering: its answer would not know of it. */
  function saveProduct(accountId: string, id: string, item: CatalogItem, photos: readonly BriefPhoto[] = []): boolean {
    const brief = find(accountId, id)
    if (!brief || working.value[id]) return false
    const known = brief.catalog.some((each) => each.id === item.id)
    const mine = { ...item, guess: false }
    const settled = [...new Set([...brief.settled, 'products' as const])]
    save(settle(brief, afterEdit({ ...brief, settled, photos: [...brief.photos, ...photos].slice(0, MAX_BRIEF_PHOTOS), catalog: known ? brief.catalog.map((each) => (each.id === item.id ? mine : each)) : [...brief.catalog, mine] }, helpFor(brief)), known ? `your change to the ${item.name.toLowerCase()}` : `the ${item.name.toLowerCase()} you added`))
    return true
  }

  /** Takes a product out, and any set it was in. Returns the way back; null while Da Vinci is answering. */
  function removeProduct(accountId: string, id: string, itemId: string): (() => void) | null {
    const brief = find(accountId, id)
    if (!brief || working.value[id]) return null
    const catalog = brief.catalog.filter((item) => item.id !== itemId && !item.parts?.includes(itemId))
    const name = brief.catalog.find((item) => item.id === itemId)?.name.toLowerCase() ?? 'product'
    // Nothing left to sell: the catalog is open again, and the store stays as it was until there is something.
    save(catalog.length ? settle(brief, { ...brief, catalog }, `taking out the ${name}`) : { ...brief, catalog, asking: 'products', settled: brief.settled.filter((question) => question !== 'products'), done: brief.done.filter((stage) => stage !== 'catalog') })
    return () => {
      const now = find(accountId, id)
      if (now) save(settle(now, { ...now, catalog: brief.catalog, asking: brief.asking, settled: brief.settled, done: brief.done }, `bringing back the ${name}`))
    }
  }

  const suggest = (idea: string) => { suggested = idea.trim() }
  /** The idea asked for elsewhere, once, when it says what is sold: the merchant need not say it again. */
  function takeSuggestion(): string {
    const idea = suggested
    suggested = ''
    return idea && readIdea(idea).product ? idea : ''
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
    briefs, find, canMake, start, say, catchUp, remove, saveProduct, removeProduct, channelOf, launch, undo, publish, suggest, takeSuggestion, working, kept,
    /** Tests only: replies without the wait. */
    setPace: (ms: number) => { pace = ms },
  }
})
