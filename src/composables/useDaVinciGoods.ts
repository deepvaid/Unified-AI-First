import router from '@/router'
import type { useAccountRecords } from '@/composables/useAccountRecords'
import type { DvIntentResult } from '@/composables/useDaVinciIntents'
import type { DaVinciToastInput } from '@/composables/useDaVinciToasts'
import { useStockApproval } from '@/composables/useStockApproval'
import type { JobAct, JobCardProps, JobItem, JobRow } from '@/davinci/jobs/card'
import type { DraftAsk } from '@/davinci/jobs/draftOrder'
import { draftSaid, goodsAsked, goodsSaid, type GoodsAsk } from '@/davinci/jobs/goods'
import type { LookAsk, StoreAsk } from '@/davinci/jobs/inStore'
import type { PriceAsk } from '@/davinci/jobs/price'
import { closest, isMisread, notInName, pickedFrom, productSaid, productsCalled, sharedWords, variantsCalled, type ProductNamed, type Sellable } from '@/davinci/jobs/products'
import { placesCalled, type StockAsk, type StockPlace } from '@/davinci/jobs/stock'
import { LOW_STOCK_THRESHOLD } from '@/davinci/today'
import { ADD_REASONS, heldBy, isAdjustment, reasonsFor, unitsOff } from '@/commerce/stockAdjustment'
import { standsAs, type ProductChange } from '@/commerce/productChange'
import { totalUnits, UNDONE, type InventoryItem } from '@/commerce/stocktake'
import { CATALOGUE } from '@/business/catalogue'
import { useCommerceStore, type Product } from '@/stores/useCommerce'
import { useMarketplacesStore } from '@/stores/useMarketplaces'
import { useRbacStore } from '@/stores/useRbac'
import { useRetailStore } from '@/stores/useRetail'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { useSubscriptionsStore } from '@/stores/useSubscriptions'
import { useCopilotStore, type IntentCardsProps } from '@/stores/useCopilot'
import { isoDate } from '@/segments/describedDates'

// Prices, a product's place in the store and stock, as Da Vinci prepares them (the words are read in
// src/davinci/jobs/). Which product, which size and which location is looked up here, in the account's own lists,
// and only what fits word for word is used; else the merchant is asked. The card holds how things stand and how they
// will: what has changed since is never changed over, and Undo takes back only what still stands.

/** What useDaVinciJobs lends to the jobs of one kind. */
export interface JobTools {
  accountId: () => string
  records: ReturnType<typeof useAccountRecords>
  may: (permission: string) => boolean
  say: (reply: string, rest?: Partial<DvIntentResult>) => DvIntentResult
  show: (reply: string, card: JobCardProps, rest?: Partial<DvIntentResult>) => DvIntentResult
  /** Asks, and waits for the answer. `of`: what was listed with the question. */
  waitFor: (slot: string, said: string, asked: DvIntentResult, of?: string[]) => DvIntentResult
  /** A newer card counts: older ones that wait to do the same can't be pressed any more. */
  closeOlder: (is: (act: JobAct) => boolean) => void
}

/** One product, or the sizes and colors of it that were named. */
export interface Thing {
  product: Product
  variants?: number[]
  /** "1003", or "4001:400101,400102": what a list is keyed by. */
  key: string
  /** What it is called, in words that name this and nothing else. */
  name: string
}

/** Most products listed at once: more is a page. */
const SHOWN = 4
export const money = (value: number, currency = 'USD') =>
  value.toLocaleString('en-US', { style: 'currency', currency, minimumFractionDigits: value % 1 ? 2 : 0, maximumFractionDigits: 2 })
export const listed = (names: string[], last = 'and'): string => (names.length > 1 ? `${names.slice(0, -1).join(', ')} ${last} ${names[names.length - 1]}` : names[0] ?? '')
const chip = (label: string, value: string, icon: string) => ({ label, value, icon })
const units = (count: number): string => `${count.toLocaleString('en-US')} ${count === 1 ? 'unit' : 'units'}`

export function useDaVinciGoods({ accountId, records, may, say, show, waitFor, closeOlder }: JobTools) {
  const commerce = useCommerceStore()
  const channels = useSalesChannelsStore()
  const approval = useStockApproval()

  // ── Which product ──────────────────────────────────────────────────────────

  const storeNames = (product: Product): string[] => (product.channelIds ?? []).flatMap((id) => channels.getChannel(accountId(), id)?.name ?? [])
  const isTwin = (product: Product) => records.products.value.some((other) => other.name === product.name && other.id !== product.id)
  const variantsOf = (product: Product) => product.detail?.variantsList ?? []

  /** The words that name exactly these sizes and colors, and the store where two sell a product of one name. */
  function thing(product: Product, variants?: number[]): Thing {
    const chosen = variantsOf(product).filter(({ id }) => variants?.includes(id))
    const values = chosen.map(({ title }) => title.split(' / '))
    const shared = values[0]?.filter((value) => values.every((own) => own.includes(value))) ?? []
    return {
      product,
      ...(chosen.length ? { variants } : {}),
      key: `${product.id}${chosen.length ? `:${chosen.map(({ id }) => id).join(',')}` : ''}`,
      name: [product.name, ...shared, isTwin(product) ? storeNames(product)[0]?.replace(/ ?\(demo\)/i, '') : ''].filter(Boolean).join(' '),
    }
  }
  /**
   * What a request calls it, so that it finds this one again: its name, or its SKU where another product has that
   * name ("Clear Focus" in Refill, and the product Clear Focus Refill).
   */
  function saidAs({ product, variants, name, key }: Thing): string {
    const isIt = (said: string) => { const found = called(said); return found.length === 1 && found[0]!.key === key }
    const only = variants?.length === 1 ? variantsOf(product).find(({ id }) => id === variants[0]) : undefined
    return isIt(name) ? name : [only ? only.sku : product.sku].find((sku) => sku && isIt(sku)) ?? name
  }
  function fromKey(key: string): Thing | undefined {
    const [id, variants] = key.split(':')
    const product = records.products.value.find((entry) => entry.id === Number(id))
    return product && thing(product, variants?.split(',').map(Number))
  }
  /**
   * A name the shop has, said in full, stands in quotes before anything is read: it can have a comma, a dash, a number or
   * "all" in it ("Ceramic Brake Pads, Truck & SUV", "All-Weather Floor Mats"), as one copied from the Products list has.
   */
  function withNames(text: string): string {
    if (/["“”]/.test(text)) return text
    const names = [...new Set(records.products.value.map(({ name }) => name))].filter((name) => /[^\p{L}\p{N}]/u.test(name)).sort((a, b) => b.length - a.length)
    if (!names.length) return text
    const pattern = names.map((name) => `(${name.split(/\s+/).map((word) => word.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&').replace(/['’]/g, '[\'’]').replace(/×/g, '[×x]')).join('\\s+')})(?:e?s)?`).join('|')
    return text.replace(new RegExp(`(?<![\\p{L}\\p{N}])(?:${pattern})(?![\\p{L}\\p{N}])`, 'giu'), (_, ...found) => `“${names[found.findIndex((group) => group !== undefined)]}”`)
  }
  const sellables = (products: Product[]): Sellable[] => products.map((product) => ({ id: product.id, name: product.name, sku: product.sku, stores: storeNames(product), variants: variantsOf(product).map(({ id, title, sku }) => ({ id, title, sku })) }))
  function called(name: string, products: Product[] = records.products.value): Thing[] {
    return productsCalled(name, sellables(products)).flatMap(({ id, variants }) => {
      const product = products.find((entry) => entry.id === id)
      return product ? [thing(product, variants)] : []
    })
  }

  /** The products of the answer before, in the order it listed them; else the one whose page is open. */
  function shownThings(): Thing[] {
    const last = [...useCopilotStore().messages].reverse().find((message) => message.role === 'assistant')
    const cards = (last?.componentData ?? []).flatMap((part) => (part.type === 'intentCards' ? (part.props as IntentCardsProps).cards ?? [] : []))
    const ids = cards.flatMap((card): string[] => (card.type !== 'job' ? [] : card.props.items?.length
      ? card.props.items.flatMap(({ id, act }) => (act.kind === 'answer' ? [id] : act.kind === 'open-page' && act.params?.productId ? [act.params.productId] : []))
      : (card.props.products ?? []).flatMap(({ productId }) => (productId === undefined ? [] : [String(productId)]))))
    const route = router.currentRoute.value
    const open = /^ProductEdit/.test(String(route.name)) ? [String(route.params.productId)] : []
    return [...new Set(ids.length ? ids : open)].flatMap((key) => fromKey(key) ?? [])
  }

  /** A row under "Which one is it?": pressed, it is the answer. */
  const row = (entry: Thing, figure: string, request: string): JobItem => ({
    id: entry.key,
    title: entry.name,
    subtitle: entry.variants || variantsOf(entry.product).length < 2 ? '' : `${variantsOf(entry.product).length} versions`,
    statuses: [],
    figure,
    picture: { productId: entry.product.id },
    act: { kind: 'answer', request, productId: entry.product.id },
  })
  const PRODUCTS_PAGE: JobCardProps = { title: 'Products', subtitle: 'Every product, with its price and its stores', button: { label: 'Open Products', does: 'open', act: { kind: 'open-page', routeName: 'Products' } }, state: 'open' }

  /** What a request can be written out with before the product is known: the name that was said, or the one just shown. */
  const nameSaid = (named: ProductNamed | null): string | null => {
    const shown = named?.by === 'name' ? [] : shownThings()
    return named?.by === 'name' ? named.name : shown.length === 1 ? saidAs(shown[0]!) : null
  }
  /** Nothing to change yet: the first product comes first. */
  const noProducts = (): DvIntentResult => (may('commerce.products.edit')
    ? show('There are no products in this account yet.', { title: 'Products', subtitle: 'Add your first one', button: { label: 'Add a product', does: 'open', act: { kind: 'open-page', routeName: 'ProductNew' } }, state: 'open' })
    : say('There are no products in this account yet.'))

  type Found = { thing: Thing; also?: string[] } | { answer: DvIntentResult }
  /**
   * The one product that was named, or the question which one it is. `again` writes the request out for a product;
   * `lists` is what stands beside each of several. `tickable`: the Products page does the same for many at once.
   */
  function find(named: ProductNamed | null, ask: string, again: (name: string | null) => string, lists: (product: Product) => string, tickable = false): Found {
    if (!records.products.value.length) return { answer: noProducts() }
    const which = (things: Thing[], reply: string): Found => {
      const some = things.slice(0, SHOWN)
      return { answer: waitFor('product', again(null), {
        ...show(reply, { title: 'Products', items: some.map((entry) => row(entry, lists(entry.product), again(saidAs(entry)))), state: 'open' }),
        speech: `${reply}${things.length <= SHOWN ? ` ${listed(some.map(({ name }) => name), 'or')}.` : ''}`,
      }, things.map(({ key }) => key)) }
    }
    const theseAre = (things: Thing[], said: string) => `${things.length} products match “${said}”.${things.length > SHOWN ? ` Here are the first ${SHOWN}: pick one, or tell me more of its name.` : ' Which one is it?'}`
    if (named?.by === 'many') {
      // Products can publish and unpublish the ones that are ticked. Nothing changes many prices, or the stock of many, at once.
      if (tickable) return { answer: show('I do this for one product at a time, so that you can check it. For many at once, tick them in Products and choose Set as draft or Publish.', PRODUCTS_PAGE) }
      const one = 'I change one product at a time, so that you can check it. Which one first?'
      const among = (named.among ?? []).flatMap((key) => fromKey(key) ?? [])
      const those = among.length ? among : called(named.said.replace(/^(?:all|every|each|both|any)(?: of)?(?: (?:the|my|our))? /i, ''))
      return those.length ? which(those, one) : { answer: waitFor('product', again(null), say(one)) }
    }
    if (named?.by === 'other') return { answer: waitFor('product', again(null), say('What is it called, then? Give me its name or its SKU.')) }
    if (!named || named.by === 'shown') {
      const among = (named?.among ?? []).flatMap((key) => fromKey(key) ?? [])
      const shown = among.length ? among : shownThings()
      if (named?.nth) {
        // "The last one" of the ones on screen.
        const seen = shown.slice(0, SHOWN)
        const one = named.nth < 0 ? seen[seen.length - 1] : seen[named.nth - 1]
        if (one) return { thing: one }
      } else if (shown.length === 1) return { thing: shown[0]! }
      if (shown.length > 1) return which(shown, `Which of them do you mean?`)
      return { answer: waitFor('product', again(null), say(`${ask} Give me its name or its SKU.`)) }
    }
    // The answer to "Which one is it?" is one of those, before it is anything else.
    const among = (named.among ?? []).flatMap((key) => fromKey(key) ?? [])
    const listedAs = among.length ? pickedFrom(named.name, among) : []
    // By its SKU, or by a name that says more than the list did.
    const picked = listedAs.length ? listedAs : among.length ? called(named.name).filter(({ key }) => among.some((entry) => entry.key === key)) : []
    // "8 by 12", asked which size of the rug: not one of its sizes, and no other product either.
    if (!picked.length && among.length && !named.own && among.every(({ product, variants }) => variants && product.id === among[0]!.product.id)) {
      return { answer: waitFor('product', again(among[0]!.product.name), sizesOf(among[0]!.product, named.name, again), among.map(({ key }) => key)) }
    }
    const isNumber = /^\W*\d+\W*$/.test(named.name)
    const things = picked.length ? picked : among.length && isNumber && !named.own ? [] : called(named.name)
    if (things.length === 1) return { thing: things[0]! }
    if (things.length > 1) return which(things, theseAre(things, named.name))
    if (among.length && isNumber && !named.own) return which(among, 'Which of them do you mean?')
    // "The helmet and the bell": one at a time, the others next.
    const parts = named.name.split(/,? and |, | & /i).map((part) => called(part.replace(/^(?:the|my|our) /i, '')))
    if (parts.length > 1 && parts.every((part) => part.length === 1)) {
      return { thing: parts[0]![0]!, also: parts.slice(1).map(([part]) => again(saidAs(part!))) }
    }
    const list = sellables(records.products.value)
    const near = closest(named.name, list).map((id) => list.find((entry) => entry.id === id)!)
    const [first] = near
    // "Five brass bells", "the bell from Bondi": something of the change is in the name. A name offered here would lose it.
    if (first && isMisread(named.name, first)) return { answer: say(`I can’t work out “${named.name}”. Say it once more with the product’s name by itself, such as “${example(again, first.name)}”.`) }
    const nearest = near.map(({ id }) => thing(records.products.value.find((product) => product.id === id)!))
    // "The boot in size 12": it is that boot, and it has no such size.
    if (nearest.length === 1 && first!.variants.length > 1 && !tickable) {
      const missing = notInName(named.name, first!)
      if (missing.length && called(named.name.split(/\s+/).filter((word) => !missing.includes(word.toLowerCase())).join(' ')).some(({ product }) => product.id === first!.id)) {
        const { product } = nearest[0]!
        return { answer: waitFor('product', again(product.name), sizesOf(product, missing.join(' '), again), variantsOf(product).map(({ id }) => thing(product, [id]).key)) }
      }
    }
    return { answer: near.length
      ? waitFor('product', again(null), say(`I can’t find a product called “${named.name}”. Did you mean ${listed(nearest.map(({ name }) => name), 'or')}?`, { quickReplies: nearest.map((entry) => chip(entry.name, again(saidAs(entry)), 'package')) }), nearest.map(({ key }) => key))
      : show(`I can’t find a product called “${named.name}”. Check the name, or give me its SKU.`, PRODUCTS_PAGE) }
  }
  /** What was asked for is no size or color of the product: these are. */
  function sizesOf(product: Product, said: string, again: (name: string | null) => string): DvIntentResult {
    const own = variantsOf(product)
    return say(`${product.name} doesn’t come in “${said}”. Which one is it?${own.length > SHOWN ? ` It comes in ${own.length} versions, such as ${own[0]!.title}.` : ''}`, { quickReplies: own.slice(0, SHOWN).map(({ id, title }) => chip(title, again(saidAs(thing(product, [id]))), 'package')) })
  }
  const example = (again: (name: string | null) => string, name: string) => again(name).replace(/[“”]/g, '')

  /** A request that can only be this, with something else caught in the product's name: the advisor may put it in better words. */
  function isMisreadAsk(ask: GoodsAsk): boolean {
    if (ask.job === 'new-draft' || ask.product?.by !== 'name' || ask.product.among || called(ask.product.name).length || stockRows(ask.product.name).length) return false
    const list = sellables(records.products.value)
    const [near] = closest(ask.product.name, list)
    const first = list.find(({ id }) => id === near)
    return !!first && isMisread(ask.product.name, first) && (ask.job === 'find-product' || !('units' in ask) || settled(ask) === ask)
  }

  /**
   * A request the advisor wrote out, about what the merchant named. The advisor knows some of the shop's products, and puts
   * one of those where it does not know "brass bells": then the merchant's own words are looked up, and else it is asked.
   * `talk`: the conversation it stands in, with the message itself (`said`).
   */
  function inOwnWords(text: string, said: string, talk: string): string | DvIntentResult {
    const ask = goodsAsked(text)?.ask
    if (!ask) return text
    // Two to four words in a row, or one that is long enough to name something.
    const words = said.split(/[^\p{L}\p{N}'’-]+/u).filter(Boolean)
    const runs = [4, 3, 2, 1].flatMap((size) => words.slice(0, words.length - size + 1).map((_, i) => words.slice(i, i + size).join(' ')).filter((run) => size > 1 || run.length > 4))
    const isPlaceSaid = (place: string) => { const [one] = placesCalled(place, allPlaces()); return !one || sharedWords(place, talk).length > 0 || runs.some((run) => placesCalled(run, allPlaces()).some(({ id }) => id === one.id)) }
    const theirs = (written: string): string | undefined => {
      const shared = sharedWords(written, talk).join(' ')
      const [is, ...others] = called(written)
      // Not in the shop, or named by words that are of that one and no other: "glide", and not "Village", which half the shop is called.
      if (shared && (!is || others.length || called(shared).length === 1)) return written
      const some = shared ? called(shared).length : 0
      return some && some <= SHOWN ? shared : runs.find((run) => !placesCalled(run, allPlaces()).length && called(run).length > 0)
    }
    if (ask.job === 'new-draft') {
      const lines = ask.lines.flatMap((line) => { const name = theirs(line.name); return name ? [{ ...line, name }] : [] })
      const customer = ask.customer && sharedWords(ask.customer, talk).length ? ask.customer : null
      return customer === ask.customer && lines.every(({ name }, i) => name === ask.lines[i]!.name) && lines.length === ask.lines.length ? text : draftSaid({ ...ask, customer, lines })
    }
    const known = ask.job === 'move-stock' || ask.job === 'change-stock'
      ? { ...ask, ...(ask.from && !isPlaceSaid(ask.from) ? { from: undefined } : {}), ...(ask.to && !isPlaceSaid(ask.to) ? { to: undefined } : {}), ...(ask.at && !isPlaceSaid(ask.at) ? { at: undefined } : {}) } : ask
    if (ask.product?.by !== 'name') return text
    const name = theirs(ask.product.name)
    if (name) return name === ask.product.name && JSON.stringify(known) === JSON.stringify(ask) ? text : goodsSaid(known, name)
    const [meant] = called(ask.product.name)
    return meant ? waitFor('product', goodsSaid(known, null), say(`Do you mean ${meant.name}?`, { quickReplies: [chip(meant.name, goodsSaid(known, saidAs(meant)), 'package')] }), [meant.key]) : text
  }

  /** Whether a request that was not sure to be about a product names one, or is about the one just shown. */
  function fits(asked: GoodsAsk): boolean {
    if (asked.job === 'new-draft') return true
    const ask = 'units' in asked ? settled(asked) : asked
    const { product } = ask
    if (!product || product.by === 'shown') return shownThings().length > 0
    if (product.by === 'many' || product.by === 'other') return false
    if (called(product.name).length) return true
    const parts = product.name.split(/,? and |, | & /i)
    if (parts.length > 1 && parts.every((part) => called(part.replace(/^(?:the|my|our) /i, '')).length)) return true
    // "Send 10 emails to Bondi": what only the register sells is stock too, and has no product.
    return (ask.job === 'move-stock' || ask.job === 'change-stock') && stockRows(product.name).length > 0
  }

  // ── Where it is sold ───────────────────────────────────────────────────────

  const marketplaces = (product: Product) => useMarketplacesStore().channelsListing(accountId(), product.id)
  function soldOn(product: Product): string[] {
    // Without a store of its own, a product is in the shop's own web store, as its form says.
    const stores = [...product.salesChannelNames, ...storeNames(product)]
    const home = stores.length ? [] : [(records.own.value && channels.webStoreChannels(accountId())[0]?.name) || 'Online Store']
    return [...new Set([...home, ...stores, ...marketplaces(product).map(({ name }) => name)])]
  }
  /** Subscriptions that send it, or renew as it: a starter kit renews as its refill. */
  const subscribers = (product: Product): number => useSubscriptionsStore().contracts
    .filter((contract) => contract.status !== 'Cancelled' && (contract.productId === product.id || contract.plan.renewsAs?.productId === product.id)).length
  const currencyOf = (product: Product): string => channels.getChannel(accountId(), product.channelIds?.[0])?.webStore?.currency ?? 'USD'
  const picture = ({ product, variants, name }: Thing) => {
    const only = variants?.length === 1 ? variantsOf(product).find(({ id }) => id === variants[0]) : undefined
    const all = variantsOf(product).length
    return { name: product.name, productId: product.id, ...(only ? { variant: only.title, sku: only.sku, variantTitle: only.title } : { sku: product.sku, variant: variants ? `${name.slice(product.name.length + 1)} · ${variants.length} of ${all} versions` : all > 1 ? `${all} versions` : product.sku }) }
  }
  const openProduct = (product: Product): JobCardProps['link'] => ({ label: 'Open product', act: { kind: 'open-page', routeName: 'ProductEdit', params: { productId: String(product.id) } } })

  // ── A price ────────────────────────────────────────────────────────────────

  /** What is sold at a price of its own: each size and color, or the product itself. 0 while it has none. */
  function priced({ product, variants }: Thing): Array<{ id: number | null; title: string; price: number }> {
    const own = variantsOf(product)
    if (!own.length) return [{ id: null, title: '', price: Number(product.price) || 0 }]
    return own.filter(({ id }) => !variants || variants.includes(id)).map(({ id, title, price }) => ({ id, title, price: Number(price) || 0 }))
  }
  /** "Costs $349 for 5 × 8 ft and $549 for 8 × 10 ft", "has no price yet". */
  function costs(parts: ReturnType<typeof priced>, currency: string): string {
    const by = new Map<number, string[]>()
    for (const { price, title } of parts) by.set(price, [...(by.get(price) ?? []), title])
    const named = (titles: string[]) => (titles.length > 3 ? `${titles.length} of them` : listed(titles))
    const none = by.get(0)
    if (none?.length === parts.length) return 'has no price yet'
    by.delete(0)
    if (by.size === 1 && !none) return `costs ${money(parts[0]!.price, currency)}`
    return `costs ${listed([...by].map(([price, titles]) => `${money(price, currency)} for ${named(titles)}`))}${none ? `, and has no price yet for ${named(none)}` : ''}`
  }

  function setPrice(ask: PriceAsk): DvIntentResult {
    if (!may('commerce.products.edit')) return say('Your role can’t change prices. Someone who manages the catalog can do it in Products.')
    const again = (name: string | null) => goodsSaid(ask, name)
    // What is not understood is said before anything is asked: the answer to "Which one is it?" would leave it behind.
    if (ask.unclear && !(/\d/.test(ask.unclear) && /^[$€£\d]/.test(ask.unclear))) {
      // A price is the same for everybody. A coupon need not be.
      const some = /^(?:only |just )?(?:for|to|with)\b.*\b(?:customers?|clients?|members?|vips?|subscribers?|shoppers?|buyers?|people|friends|family|staff|employees|students|code|coupon|voucher)\b/i.test(ask.unclear)
      const off = ask.by && ask.by.value < 0 && ask.by.unit ? (ask.by.unit === 'percent' ? `${-ask.by.value}%` : money(-ask.by.value)) : null
      const without = again(nameSaid(ask.product))
      return say(`${some ? `A price is the same for everybody, so “${ask.unclear}” is no part of it. You could give just them a coupon code instead.` : `I can’t work out “${ask.unclear}”.`} I set one price, from now on and on every channel.`, {
        quickReplies: [chip(without.replace(/ “[^”]+”/, ' it'), without, 'tag'), ...(some && off ? [chip(`Create a coupon for ${off} off`, `Create a coupon for ${off} off`, 'ticket-percent')] : [])],
      })
    }
    const found = find(ask.product, 'Which product’s price should I change?', again, (product) => (Number(product.price) ? money(Number(product.price), currencyOf(product)) : 'No price yet'))
    if ('answer' in found) return found.answer
    const { thing: it, also } = found
    const { product, name } = it
    /** What the next request calls it. */
    const call = saidAs(it)
    const currency = currencyOf(product)
    const parts = priced(it)
    const now = costs(parts, currency)
    const said = goodsSaid({ job: 'set-price', product: null, to: null }, call)
    const askPrice = (reply: string) => waitFor('price', said, say(reply))
    if (ask.unclear) return askPrice(`“${ask.unclear}” is not a price I can set: it has more than two decimals. What should ${name} cost?`)
    const sign = { $: 'USD', '€': 'EUR', '£': 'GBP', kr: 'SEK' }[ask.currency ?? '']
    if (sign && sign !== currency && !(sign === 'USD' && !['EUR', 'GBP', 'SEK'].includes(currency))) return askPrice(`${name} is priced in ${currency}. What should it cost in ${currency}?`)
    if (ask.to === null && !ask.by) return askPrice(`${name} ${now}. What should it cost?`)
    // Half of nothing is nothing: what has no price yet has to be given one.
    if (ask.by && parts.every(({ price }) => !price)) return askPrice(`${name} has no price yet. What should it cost?`)
    if (ask.by && ask.by.unit === null) {
      const { value } = ask.by
      const as = (unit: 'money' | 'percent') => goodsSaid({ ...ask, by: { value, unit } }, call)
      return waitFor('unit', again(call), say(`${name} ${now}. By ${money(Math.abs(value), currency)}, or by ${Math.abs(value)}%?`, { quickReplies: [chip(money(Math.abs(value), currency), as('money'), 'tag'), chip(`${Math.abs(value)}%`, as('percent'), 'percent')] }))
    }
    // One price for what costs different amounts: which size is it, or all of them?
    const several = new Set(parts.map(({ price }) => price)).size > 1
    const every = ask.product?.by === 'name' && ask.product.every
    if (ask.to !== null && several && !every) {
      const option = product.detail?.options.length === 1 ? product.detail.options[0]!.name.toLowerCase() : 'one'
      const things = parts.map(({ id }) => thing(product, [id!]))
      return waitFor('product', again(call), say(`${name} ${now}. Which ${option} should be ${money(ask.to, currency)}, or all of them?`, {
        quickReplies: [...things.slice(0, SHOWN - 1).map((one, i) => chip(parts[i]!.title, again(saidAs(one)), 'package')), chip('All of them', goodsSaid({ ...ask, product: { by: 'name', name: call, every: true } }, call), 'layers')],
      }), things.map(({ key }) => key))
    }
    const next = (price: number): number => Math.round((ask.to ?? (ask.by!.unit === 'percent' ? price * (1 + ask.by!.value / 100) : price + ask.by!.value)) * 100) / 100
    // "Raise them all by 10%" leaves a size without a price as it is.
    const changed = parts.filter(({ price }) => price || ask.to !== null).map((part) => ({ ...part, next: next(part.price) }))
    const low = changed.find((part) => part.next <= 0)
    if (low) return askPrice(`That would make it ${money(low.next, currency)}. Give me a price above ${money(0, currency)}.`)
    if (changed.some((part) => part.next >= 1_000_000)) return askPrice(`${money(changed[0]!.next, currency)} is more than I can set. What should ${name} cost?`)
    if (changed.every((part) => part.next === part.price)) return say(`${name} already ${now}.`)
    const wrongWay = ask.to !== null && ask.way && changed.every((part) => (ask.way === 'down' ? part.next > part.price : part.next < part.price))
    if (wrongWay) {
      const to = goodsSaid({ job: 'set-price', product: null, to: ask.to }, call)
      return waitFor('price', said, say(`${name} ${now}, so ${money(ask.to!, currency)} is ${ask.way === 'down' ? 'more, not less' : 'less, not more'}. What should it cost?`, { quickReplies: [chip(money(ask.to!, currency), to, 'tag')] }))
    }

    // ── The card ──
    const { from, to } = priceChange(product, changed)
    const alike = !several && new Set(changed.map((part) => part.next)).size === 1
    const [one] = changed
    const share = (part: { price: number; next: number }) => Math.round(Math.abs(part.next / part.price - 1) * 100)
    const isFirst = alike && !one!.price
    const goes = isFirst ? `gets its first price, ${money(one!.next, currency)}` : alike ? `goes from ${money(one!.price, currency)} to ${money(one!.next, currency)}` : `goes ${one!.next < one!.price ? 'down' : 'up'}: ${listed([...changed.slice(0, SHOWN).map((part) => `${part.title} ${part.price ? `from ${money(part.price, currency)} ` : ''}to ${money(part.next, currency)}`), ...(changed.length > SHOWN ? [`${changed.length - SHOWN} more`] : [])])}`
    const cost = Math.max(0, ...changed.map(({ id }) => Number(variantsOf(product).find((variant) => variant.id === id)?.costPrice) || (product.channelIds?.length ? 0 : CATALOGUE[product.id - 1000]?.cost ?? 0)))
    const lowest = Math.min(...changed.map((part) => part.next))
    const stay = subscribers(product)
    const listing = marketplaces(product).map(({ name: channel }) => channel)
    const notes = [
      ...(alike && !isFirst && share(one!) >= 50 ? [`That is ${share(one!)}% ${one!.next < one!.price ? 'less' : 'more'} than now.`] : []),
      ...(cost && lowest < cost ? [`It costs you ${money(cost, currency)}, so you would sell it at a loss.`] : []),
      ...(listing.length ? [`${listed(listing)} ${listing.length === 1 ? 'follows' : 'follow'} at the next sync.`] : []),
      ...(stay ? [`${stay === 1 ? 'Its one subscriber keeps' : `Its ${stay} subscribers keep`} the price they have.`] : []),
    ]
    const button: JobCardProps['button'] = { label: changed.length > 1 && !alike ? 'Change prices' : 'Change price', does: 'confirm', act: { kind: 'edit-product', what: 'price', productId: product.id, name, from, to } }
    const reply = `${name} ${goes}. ${[...notes, `Check it, then press ${button.label}.`].join(' ')}`
    closeOlder((act) => act.kind === 'edit-product' && act.productId === product.id && act.what === 'price')
    const where = soldOn(product)
    return withNext(show(reply, {
      title: changed.length > 1 && !alike ? 'New prices' : 'New price',
      products: [picture(it)],
      ...(alike ? { figure: { value: money(one!.next, currency), was: isFirst ? 'No price' : money(one!.price, currency), note: isFirst ? '' : `${share(one!) || 'under 1'}% ${one!.next < one!.price ? 'less' : 'more'}` } } : {}),
      rows: [
        ...(alike ? [] : changed.slice(0, 6).map((part): JobRow => ({ label: part.title, value: money(part.next, currency), was: part.price ? money(part.price, currency) : 'No price' }))),
        ...(!alike && changed.length > 6 ? [{ label: 'And', value: `${changed.length - 6} more versions` }] : []),
        ...(where.length ? [{ label: 'Sold on', value: where.join(', ') }] : []),
      ],
      button, state: 'open',
    }, { about: again(call) }), also)
  }

  /**
   * How the product stands, and how it will: every size's price, the product's own beside them, which is the lowest of
   * them, and its crossed-out one. A size that got another price since is a product that has changed since.
   */
  function priceChange(product: Product, changed: Array<{ id: number | null; price: number; next: number }>): { from: ProductChange; to: ProductChange } {
    const own = variantsOf(product)
    const to = new Map(changed.map(({ id, next }) => [id, next.toFixed(2)]))
    const after = own.map((variant) => ({ ...variant, price: to.get(variant.id) ?? variant.price }))
    const lowest = after.reduce<(typeof after)[number] | null>((low, variant) => (Number(variant.price) && (!low || Number(variant.price) < Number(low.price)) ? variant : low), null)
    const price = lowest ? Number(lowest.price).toFixed(2) : to.get(null)!
    // As the product's form saves it: the shared catalogue is always on offer, a store keeps the price it crosses out.
    const compareAtPrice = !product.channelIds?.length ? (Number(price) * 1.2).toFixed(2) : after.some((variant) => variant.compareAtPrice) ? lowest?.compareAtPrice ?? '' : product.compareAtPrice
    // The one version of a product that has no others is the product, and costs what it does.
    const variantPrices = (of: typeof own) => (own.length > 1 ? { variantPrices: Object.fromEntries(of.map((variant) => [String(variant.id), variant.price])) } : {})
    return {
      from: { price: product.price, compareAtPrice: product.compareAtPrice, ...variantPrices(own) },
      to: { price, compareAtPrice, ...variantPrices(after) },
    }
  }

  function withNext(answer: DvIntentResult, also: string[] | undefined): DvIntentResult {
    if (!also?.length) return answer
    const line = `I take these one at a time. Next: “${also[0]!.replace(/[“”]/g, '')}”.`
    return { ...answer, reply: `${answer.reply} ${line}`, speech: `${answer.speech ?? answer.reply} ${line}`, quickReplies: also.map((request) => chip(request.replace(/[“”]/g, ''), request, 'corner-down-right')) }
  }

  // ── In the store or not ────────────────────────────────────────────────────

  function setShown(ask: StoreAsk): DvIntentResult {
    if (!may('commerce.products.edit')) return say(`Your role can’t ${ask.shown ? 'show' : 'hide'} products. Someone who manages the catalog can do it in Products.`)
    const again = (name: string | null) => goodsSaid({ ...ask, where: undefined }, name)
    // "Remove the brass bells from Bondi": a place of the shop, so it is stock that goes.
    if (!ask.shown && ask.where && placesCalled(ask.where, allPlaces()).length && !channels.channelsForAccount(accountId()).some(({ name }) => name.toLowerCase().includes(ask.where!.toLowerCase()))) {
      const { product } = ask
      const all = product?.by === 'many' ? productSaid(product.said.replace(/^(?:all|every|each)(?: of)?(?: (?:the|my|our))? /i, '')) : null
      return changeStock({ job: 'change-stock', product: all ?? product, units: all ? 'all' : null, way: 'off', at: ask.where })
    }
    // Where, and until when, before "Which one is it?": the answer to that would leave them behind.
    const words = (text: string) => text.toLowerCase().replace(/\(demo\)/, '').trim()
    const channel = ask.where ? channels.channelsForAccount(accountId()).find((one) => words(one.name).includes(words(ask.where!))) : undefined
    if (channel?.type === 'marketplace') {
      return show(`I can only ${ask.shown ? 'show it in' : 'hide it from'} your web store. What ${channel.name} lists is managed on its own page.`, {
        title: channel.name, subtitle: 'Listings, orders and sync', button: { label: `Open ${channel.name}`, does: 'open', act: { kind: 'open-page', routeName: 'SalesChannelDetail', params: { channelId: channel.id } } }, state: 'open',
      })
    }
    const isColor = !!ask.where && !channel && ask.product?.by === 'name' && called(`${ask.product.name} ${ask.where}`).length > 0
    if (ask.where && !channel && !isColor) return say(`I can’t work out “${ask.where}”. I can ${ask.shown ? 'show it in' : 'hide it from'} the store it is in.`, { quickReplies: [chip(ask.shown ? 'Show it in the store' : 'Hide it from the store', again(nameSaid(ask.product)), ask.shown ? 'eye' : 'eye-off')] })
    if (ask.unclear) return say(`I can’t set an end or a start: it stays ${ask.shown ? 'in the store until you hide it' : 'out of the store until you show it'} again.`, { quickReplies: [chip(ask.shown ? 'Show it now' : 'Hide it now', again(nameSaid(ask.product)), ask.shown ? 'eye' : 'eye-off')] })
    // "Hide the Daily Greens from Daybloom": that store's, of two of one name.
    const theirs = ask.where && ask.product?.by === 'name' && called(`${ask.product.name} ${ask.where}`).length ? { ...ask.product, name: `${ask.product.name} ${ask.where}` } : ask.product
    const found = find(theirs, `Which product should I ${ask.shown ? 'show' : ask.draft ? 'unpublish' : 'hide'}?`, again, (product) => (product.publishStatus === 'Draft' ? 'Draft' : product.hiddenFromStorefront ? 'Hidden' : 'In the store'), true)
    if ('answer' in found) return found.answer
    const { thing: { product, variants }, also } = found
    const it = thing(product)
    const { name } = it
    const call = saidAs(it)
    // "Hide the boot in size 8".
    if (variants && variants.length < variantsOf(product).length) return say(`I can only ${ask.shown ? 'show' : ask.draft ? 'unpublish' : 'hide'} ${name} as a whole, with all its ${variantsOf(product).length} versions.`, { quickReplies: [chip(`${ask.shown ? 'Show' : ask.draft ? 'Unpublish' : 'Hide'} all of it`, again(call), ask.shown ? 'eye' : 'eye-off')] })
    if (channel && !soldOn(product).includes(channel.name)) return say(`${channel.name} doesn’t sell ${name}. I can ${ask.shown ? 'show it in' : 'hide it from'} the store it is in.`, { quickReplies: [chip(ask.shown ? 'Show it in the store' : 'Hide it from the store', again(call), ask.shown ? 'eye' : 'eye-off')] })
    const isDraft = product.publishStatus === 'Draft'
    const hidden = !!product.hiddenFromStorefront
    if (ask.shown && !isDraft && !hidden) return say(`${name} is in the store already.`)
    if (!ask.shown && isDraft) return say(`${name} is a draft, so shoppers don’t see it.`)
    if (!ask.shown && hidden && !ask.draft) return say(`${name} is hidden from the store already.`)

    const to: ProductChange = ask.shown ? { ...(isDraft ? { publishStatus: 'Published' } : {}), ...(hidden ? { hidden: false } : {}) } : ask.draft ? { publishStatus: 'Draft' } : { hidden: true }
    const from: ProductChange = { ...(to.publishStatus ? { publishStatus: product.publishStatus } : {}), ...(to.hidden === undefined ? {} : { hidden }) }
    const listing = marketplaces(product).map(({ name: channel }) => channel)
    const stay = subscribers(product)
    const many = stay === 1 ? 'Its one subscription' : `Its ${stay} subscriptions`
    const notes = ask.shown
      ? [...(product.inventory ? [] : ['It is out of stock, so shoppers can’t buy it yet.']), ...(Number(product.price) ? [] : ['It has no price yet.'])]
      : [
          ...(ask.removes ? ['Nothing is deleted.'] : []),
          ...(listing.length ? [`${listed(listing)} ${listing.length === 1 ? 'keeps' : 'keep'} listing it.`] : []),
          ...(stay ? [ask.draft ? `${many} can’t renew while it is a draft. If you hide it instead, ${stay === 1 ? 'that goes' : 'they go'} on.` : `${many} ${stay === 1 ? 'goes' : 'go'} on.`] : []),
        ]
    const label = ask.shown ? (isDraft ? 'Publish product' : 'Show product') : ask.draft ? 'Unpublish product' : 'Hide product'
    const button: JobCardProps['button'] = { label, does: 'confirm', act: { kind: 'edit-product', what: 'store', productId: product.id, name, from, to } }
    const does = ask.shown ? (isDraft ? 'will be published: shoppers can find it' : 'will be in the store again') : ask.draft ? 'goes back to a draft: shoppers can’t find or open it' : 'will be hidden: shoppers can’t find or open it'
    closeOlder((act) => act.kind === 'edit-product' && act.productId === product.id && act.what === 'store')
    const where = soldOn(product)
    return withNext(show(`${name} ${does}. ${[...notes, `Check it, then press ${label}.`].join(' ')}`, {
      title: ask.shown ? 'Show in the store' : ask.draft ? 'Back to a draft' : 'Hide from the store',
      products: [picture(it)],
      rows: [
        ...(to.publishStatus ? [{ label: 'Status', value: to.publishStatus, was: product.publishStatus }] : []),
        ...(to.hidden === undefined ? [] : [{ label: 'In the store', value: to.hidden ? 'Hidden' : 'Shown', was: hidden ? 'Hidden' : 'Shown' }]),
        ...(where.length ? [{ label: 'Sold on', value: where.join(', ') }] : []),
      ],
      button, state: 'open',
    }, { about: again(call), ...(ask.draft && stay ? { quickReplies: [chip('Hide it instead', goodsSaid({ job: 'set-shown', product: null, shown: false }, call), 'eye-off')] } : {}) }), also)
  }

  // ── One product, looked at ─────────────────────────────────────────────────

  function look(ask: LookAsk): DvIntentResult {
    const found = find(ask.product, 'Which product do you mean?', (name) => (name === null ? 'Show me a product' : goodsSaid(ask, name)), (product) => (ask.about === 'price' && Number(product.price) ? money(Number(product.price), currencyOf(product)) : `${product.inventory.toLocaleString('en-US')} in stock`))
    if ('answer' in found) return found.answer
    // "In medium": a size of it, where no place is called that.
    const sizes = ask.at && !placesCalled(ask.at, allPlaces()).length ? variantsCalled([ask.at], variantsOf(found.thing.product)) : []
    const it = sizes.length ? thing(found.thing.product, sizes) : found.thing
    const { product, name, variants } = it
    const call = saidAs(it)
    const currency = currencyOf(product)
    const price = costs(priced(it), currency)
    const at = new Map<string, number>()
    for (const { stockByLocation } of rowsOf(it)) for (const [place, count] of Object.entries(stockByLocation)) at.set(place, (at.get(place) ?? 0) + count)
    const total = [...at.values()].reduce((sum, count) => sum + count, 0)
    const places = [...at].filter(([, count]) => count > 0).sort((a, b) => b[1] - a[1])
    const [most] = places
    const there = (count: number, what = name) => `There ${count === 1 ? 'is' : 'are'} ${units(count)} of ${what} in stock`
    // "In Bondi and SoHo", "in the warehouse": each place that is meant. One that nobody has is said to be so.
    const asked = !ask.at || sizes.length ? [] : ask.at.split(/,? and |, | & /i).map((said) => ({ said, places: placesCalled(said, allPlaces()) }))
    const unknown = asked.filter((entry) => !entry.places.length).map(({ said }) => `“${said}”`)
    const meant = [...new Set(asked.flatMap((entry) => entry.places))]
    const all = !total ? 'is out of stock.'
      : places.length === 1 ? `${there(total)}, all at ${placeName(most![0])}.`
        : `${there(total)}, most of them (${most![1].toLocaleString('en-US')}) at ${placeName(most![0])}.`
    const inStock = [
      ...(unknown.length ? [`I don’t know a place called ${listed(unknown, 'or')}.`] : []),
      meant.length === 1 && total ? `${there(at.get(meant[0]!.id) ?? 0)} at ${meant[0]!.name}, and ${units(total)} in all.`
        : meant.length && total ? `${name} is at ${listed(meant.slice(0, 6).map(({ id }) => `${placeName(id)} (${(at.get(id) ?? 0).toLocaleString('en-US')})`))}. There ${total === 1 ? 'is' : 'are'} ${units(total)} in all.`
          : total ? all : `${name} ${all}`,
    ].join(' ')
    const state = product.publishStatus === 'Draft' ? 'Draft' : product.hiddenFromStorefront ? 'Hidden from the store' : ''
    const versions = variantsOf(product).length
    const together = versions > 1 && !variants ? ` That is all its ${versions} versions together.` : ''
    const where = total || unknown.length ? inStock : 'It is out of stock.'
    const reply = ask.about === 'price' ? `${name} ${price}.${total ? ` ${units(total)} ${total === 1 ? 'is' : 'are'} in stock.` : ' It is out of stock.'}` : ask.about === 'stock' ? `${inStock}${together}` : `${name} ${price}. ${where}${total ? together : ''}`
    return show(reply, {
      title: name,
      subtitle: versions > 1 ? (variants?.length === 1 ? variantsOf(product).find(({ id }) => id === variants[0])!.sku : `${variants ? `${variants.length} of ` : ''}${versions} versions`) : product.sku,
      statuses: [{ status: total ? (total < LOW_STOCK_THRESHOLD ? 'Low Stock' : 'In Stock') : 'Out of Stock', type: 'stock' }, ...(state ? [{ status: state === 'Draft' ? 'Draft' : 'Hidden', type: 'general' as const }] : [])],
      rows: [
        { label: 'Price', value: price.startsWith('costs ') ? price.slice(6) : 'None yet' },
        { label: 'In stock', value: total.toLocaleString('en-US') },
        ...(places.length > 1 ? places.slice(0, 6).map(([id, count]): JobRow => ({ label: placeName(id), value: count.toLocaleString('en-US') })) : []),
        ...(places.length > 6 ? [{ label: 'Elsewhere', value: places.slice(6).reduce((sum, [, count]) => sum + count, 0).toLocaleString('en-US') }] : []),
      ],
      button: { label: 'Open product', does: 'open', act: { kind: 'open-page', routeName: 'ProductEdit', params: { productId: String(product.id) } } },
      state: 'open',
    }, {
      about: `Stock of “${call}”`,
      quickReplies: [
        ...(may('commerce.products.edit') ? [chip('Change the price', `Change the price of “${call}”`, 'tag')] : []),
        ...(may('commerce.inventory.manage') && total && allPlaces().length > 1 ? [chip('Move stock', `Move some units of “${call}”`, 'arrow-left-right')] : []),
        ...(may('commerce.products.edit') && !state ? [chip('Hide it from the store', `Hide “${call}” from the store`, 'eye-off')] : []),
      ],
    })
  }

  // ── Stock ──────────────────────────────────────────────────────────────────

  /** The shop's stores and warehouses, and whatever else holds stock: what the Inventory page offers. */
  function allPlaces(): StockPlace[] {
    const known: StockPlace[] = records.own.value ? [] : useRetailStore().locationList.map(({ id, name, address, kind }) => ({ id, name, address, kind }))
    const ids = new Set(known.map(({ id }) => id))
    for (const { locationId, stockByLocation } of records.inventory.value) {
      for (const id of [locationId, ...Object.keys(stockByLocation)]) if (!ids.has(id)) { ids.add(id); known.push({ id, name: id }) }
    }
    return known
  }
  const placeName = (id: string): string => (records.own.value ? id : useRetailStore().locationName(id))
  const rowsOf = ({ product, variants }: Thing): InventoryItem[] => records.inventory.value.filter((entry) => entry.productId === product.id && (!variants || variants.some((id) => entry.id.endsWith(`:${id}`))))
  /** Rows by their own name: the items only the register sells are no products. */
  function stockRows(name: string): InventoryItem[] {
    const loose = records.inventory.value.filter((entry) => entry.productId === undefined)
    return productsCalled(name, loose.map((entry, id) => ({ id, name: entry.name, sku: entry.sku, stores: [], variants: [] }))).map(({ id }) => loose[id]!)
  }

  /**
   * What only the shop's own names tell: "add 20 to the brass bell" has a product where a place stands, "10 brass
   * bells Bondi to SoHo" a place behind the product.
   */
  function settled(ask: StockAsk): StockAsk {
    const isNamed = (name: string) => called(name).length > 0 || stockRows(name).length > 0
    const isPlace = (name: string) => placesCalled(name, allPlaces()).length > 0
    if (!ask.product && ask.job === 'change-stock' && ask.at && !isPlace(ask.at) && isNamed(ask.at)) return { ...ask, product: productSaid(ask.at), at: undefined }
    const spot = ask.job === 'change-stock' ? 'at' : 'from'
    if (ask.product?.by !== 'name' || ask.product.among || ask[spot] || isNamed(ask.product.name)) return ask
    const words = ask.product.name.split(' ')
    for (let cut = words.length - 1; cut > 0; cut--) {
      const name = words.slice(0, cut).join(' ')
      if (isNamed(name) && isPlace(words.slice(cut).join(' '))) return { ...ask, product: { by: 'name', name }, [spot]: words.slice(cut).join(' ') }
    }
    return ask
  }

  /** The one item stock is kept of, or the question which one. `call`: what a request calls it. */
  function findRow(ask: StockAsk, question: string): { row: InventoryItem; name: string; call: string; product?: Product; also?: string[] } | { answer: DvIntentResult } {
    const again = (name: string | null) => goodsSaid(ask, name)
    if (ask.product?.by === 'name' && !ask.product.among && !called(ask.product.name).length) {
      const [only, ...more] = stockRows(ask.product.name)
      if (only && !more.length) return { row: only, name: only.name, call: only.name, also: ask.also }
    }
    const found = find(ask.product, question, again, (product) => `${product.inventory.toLocaleString('en-US')} in stock`)
    if ('answer' in found) return found
    const { thing: it } = found
    const also = [...(found.also ?? []), ...(ask.also ?? [])]
    const rows = rowsOf(it)
    const [only] = rows
    if (!only) return { answer: say(`The stock of ${it.name} isn’t tracked, so there is nothing to change.`) }
    if (rows.length === 1) return { row: only, name: it.variants || variantsOf(it.product).length < 2 ? it.name : it.product.name, call: saidAs(it), product: it.product, ...(also.length ? { also } : {}) }
    const things = rows.map((entry) => thing(it.product, [Number(/:(\d+)$/.exec(entry.id)?.[1])]))
    const some = rows.slice(0, SHOWN)
    return { answer: waitFor('product', again(null), say(`${it.name} comes in ${rows.length} versions, each counted on its own. Which one is it?${rows.length > SHOWN ? ` For example “${variantTitle(rows[0]!)}”.` : ''}`, {
      quickReplies: some.map((entry, i) => chip(variantTitle(entry), again(saidAs(things[i]!)), 'package')),
    }), things.map(({ key }) => key)) }
  }
  const variantTitle = (entry: InventoryItem): string => entry.name.split(' · ').slice(1).join(' · ') || entry.name

  /** The one place a phrase means, or the question which one. */
  function findPlace(said: string, slot: 'from' | 'to' | 'at', again: (place: string) => string, among: StockPlace[] = allPlaces()): { place: StockPlace } | { answer: DvIntentResult } {
    const places = placesCalled(said, among)
    if (places.length === 1) return { place: places[0]! }
    const offer = (places.length ? places : among).slice(0, SHOWN)
    const reply = places.length ? `${places.length} places match “${said}”. Which one is it?` : `I don’t know a place called “${said}”. Which one is it?`
    return { answer: waitFor(slot, again(''), say(reply, { quickReplies: offer.map(({ name }) => chip(name, again(name), 'map-pin')) })) }
  }
  /** "…, 5 later", "…, but only if Florida has 50": nothing here waits for a time or a condition. */
  function unread(ask: StockAsk): DvIntentResult | null {
    if (!ask.unclear || (ask.job === 'change-stock' && !ask.later)) return null
    const now = goodsSaid({ ...ask, unclear: undefined, later: undefined }, nameSaid(ask.product))
    return say(ask.later ? `Stock changes the moment you press the button, so I can’t wait for “${ask.unclear}”. Shall I prepare it for now?` : `I can’t work out “${ask.unclear}”. Shall I go on without it?`, { quickReplies: [chip(ask.later ? 'Prepare it for now' : 'Go on without it', now, 'arrow-left-right')] })
  }

  /** What the item is in the middle of there: whoever may change it anyway hears of it first, as on the Inventory page. */
  const heldNote = (entry: InventoryItem, at: string): string | null => {
    const take = heldBy(commerce.stocktakes, entry.id, at)
    if (!take) return null
    return isAdjustment(take) ? `${take.submitted?.by ?? 'Somebody'} asked to take ${unitsOff(take).toLocaleString('en-US')} off at ${placeName(at)}, and that still waits for approval.` : `It is being counted at ${placeName(at)} right now.`
  }
  const stockPicture = (entry: InventoryItem, product?: Product) => ({ name: product?.name ?? entry.name, sku: entry.sku, ...(product ? { productId: product.id } : {}), variant: product && variantsOf(product).length > 1 ? variantTitle(entry) : entry.sku, ...(product && variantsOf(product).length > 1 ? { variantTitle: variantTitle(entry) } : {}) })

  function moveStock(asked: StockAsk): DvIntentResult {
    if (!may('commerce.inventory.manage')) return say(`Your role can’t move stock between locations. ${approval.whoApproves.value.replace(/^./, (c) => c.toUpperCase())} can do it in Inventory.`)
    const ask = settled(asked)
    const doubt = unread(ask)
    if (doubt) return doubt
    const found = findRow(ask, 'Which product should I move?')
    if ('answer' in found) return found.answer
    const places = allPlaces()
    if (records.own.value && places.length < 2) return say('This account keeps its stock in one place, so there is nowhere to move it to.')
    const { row: item, name, call, product, also } = found
    if (item.fromParts) return say(`${name} is made from its parts, so it has no stock of its own. Move the parts instead.`)
    const full = (change: Partial<StockAsk>) => goodsSaid({ ...ask, ...change }, call)
    const have = (at: string) => item.stockByLocation[at] ?? 0
    const total = totalUnits(item.stockByLocation)
    if (!total) return say(`${name} is out of stock, so there is nothing to move.`)
    let to: StockPlace | undefined
    if (ask.to) {
      const place = findPlace(ask.to, 'to', (called) => full({ to: called || undefined }), places)
      if ('answer' in place) return place.answer
      to = place.place
    }
    let from: StockPlace | undefined
    if (ask.from) {
      const place = findPlace(ask.from, 'from', (called) => full({ from: called || undefined }), places)
      if ('answer' in place) return place.answer
      from = place.place
    }
    const known = { ...(to ? { to: to.name } : {}), ...(from ? { from: from.name } : {}) }
    // Where it is kept already comes first, the place with the fewest before the others.
    const kept = (id: string) => (id in item.stockByLocation ? have(id) : Infinity)
    const others = places.filter(({ id }) => id !== from?.id && (from || id !== item.locationId)).sort((a, b) => kept(a.id) - kept(b.id) || 0)
    const these = ask.units === null ? name : `${ask.units === 'all' ? 'all' : units(ask.units)} of ${name}`
    if (!to) return waitFor('to', full({ ...known, to: undefined }), say(`Where should ${these} go?${others.length > SHOWN ? ' Pick a place, or name another one.' : ''}`, { quickReplies: others.slice(0, SHOWN).map((place) => chip(place.name, full({ ...known, to: place.name }), 'map-pin')) }))
    // Where the page's own form starts from: its usual place, while there is enough; else where most of it is.
    const wanted = typeof ask.units === 'number' ? ask.units : 1
    const holders = Object.keys(item.stockByLocation).filter((id) => id !== to!.id).sort((a, b) => have(b) - have(a))
    const usual = item.locationId !== to.id && have(item.locationId) >= wanted ? item.locationId : holders[0]
    const start = from?.id ?? usual
    if (!start || (from && from.id === to.id)) return waitFor('from', full({ ...known, from: undefined }), say(`${name} is at ${to.name} already. Where should it come from?`))
    const left = have(start)
    if (!left) {
      const there = holders.filter((id) => have(id) > 0)
      return waitFor('from', full({ ...known, from: undefined }), say(`${placeName(start)} has none of ${name}. ${there.length ? 'Which place should they come from?' : ''}`.trim(), { quickReplies: there.slice(0, SHOWN).map((id) => chip(`${placeName(id)} (${have(id)})`, full({ ...known, from: placeName(id) }), 'map-pin')) }))
    }
    if (ask.units === null) return waitFor('units', full({ ...known, from: placeName(start) }), say(`How many should I move? ${placeName(start)} has ${left.toLocaleString('en-US')} of ${name}.`))
    const count = ask.units === 'all' ? left : ask.units
    if (!count) return waitFor('units', full({ ...known, units: null }), say('How many units should I move? Give me a number from 1.'))
    if (count > left) return waitFor('units', full({ ...known, from: placeName(start), units: null }), say(`${placeName(start)} has ${left.toLocaleString('en-US')} of ${name}, so I can’t move ${count.toLocaleString('en-US')}. How many should it be?`, { quickReplies: [chip(`All ${left.toLocaleString('en-US')}`, full({ ...known, from: placeName(start), units: left }), 'arrow-left-right')] }))

    const button: JobCardProps['button'] = { label: `Move ${units(count)}`, does: 'confirm', act: { kind: 'move-stock', item: item.id, name, units: count, from: start, to: to.id, was: { from: left, to: have(to.id) }, ...(to.id in item.stockByLocation ? {} : { isNew: true as const }) } }
    const notes = [
      ...(from ? [] : ['You didn’t say from where: tell me if it is another place.']),
      ...(left === count ? [`That leaves none at ${placeName(start)}.`] : []),
      ...[heldNote(item, start), heldNote(item, to.id)].filter((note): note is string => !!note),
    ]
    closeOlder((act) => act.kind === 'move-stock' && act.item === item.id)
    return withNext(show(`${units(count)} of ${name} ${count === 1 ? 'goes' : 'go'} from ${placeName(start)} to ${to.name}. ${[...notes, `Check it, then press ${button.label}.`].join(' ')}`, {
      title: 'Move stock',
      products: [{ ...stockPicture(item, product), qty: count }],
      rows: [
        { label: placeName(start), was: left.toLocaleString('en-US'), value: (left - count).toLocaleString('en-US') },
        { label: to.name, was: have(to.id).toLocaleString('en-US'), value: (have(to.id) + count).toLocaleString('en-US') },
      ],
      button, state: 'open',
    }, { about: goodsSaid({ ...ask, units: count, from: placeName(start), to: to.name }, call) }), also)
  }

  function changeStock(asked: StockAsk): DvIntentResult {
    if (!may('commerce.inventory.edit')) return say('Your role can’t change stock. Someone who manages inventory can do it in Inventory.')
    const ask = settled(asked)
    const doubt = unread(ask)
    if (doubt) return doubt
    const way = ask.way!
    // "Because of a party": before "Which one is it?" and "Where?", which would leave it behind.
    if (ask.unclear) {
      const as = (reason?: string) => goodsSaid({ ...ask, unclear: undefined, reason }, nameSaid(ask.product))
      return waitFor('reason', as(), say(`“${ask.unclear}” isn’t one of the reasons I can write down. Which fits best?`, { quickReplies: reasonsFor(way === 'off' ? -1 : way === 'add' ? 1 : 0).map((reason) => chip(reason, as(reason), 'clipboard-list')) }))
    }
    const found = findRow(ask, way === 'off' ? 'What should I take off?' : way === 'add' ? 'What should I add?' : 'Which product’s stock should I change?')
    if ('answer' in found) return found.answer
    const { row: item, name, call, product, also } = found
    if (item.fromParts) return say(`${name} is made from its parts, so it has no stock of its own. Change the parts instead.`)
    const have = (at: string) => item.stockByLocation[at] ?? 0
    const full = (change: Partial<StockAsk>) => goodsSaid({ ...ask, ...change }, call)
    // "Take 20 off the Glide 350".
    if (ask.either && typeof ask.units === 'number') {
      const less = money(ask.units, product ? currencyOf(product) : 'USD')
      return waitFor('kind', full({}), say(`Do you mean ${less} off the price of ${name}, or ${units(ask.units)} off its stock?`, {
        quickReplies: [
          ...(product ? [chip(`${less} off the price`, goodsSaid({ job: 'set-price', product: null, to: null, by: { value: -ask.units, unit: 'money' }, way: 'down' }, call), 'tag')] : []),
          chip(`${units(ask.units)} off the stock`, full({ either: undefined }), 'package-minus'),
        ],
      }))
    }
    const places = allPlaces()
    const held = Object.keys(item.stockByLocation).filter((id) => have(id) > 0).sort((a, b) => have(b) - have(a))
    let at: string | undefined
    if (ask.at) {
      const place = findPlace(ask.at, 'at', (called) => full({ at: called || undefined }), places)
      if ('answer' in place) return place.answer
      at = place.place.id
    } else if (places.length === 1) at = places[0]!.id
    else if (way === 'off' && held.length === 1) at = held[0]
    else if (Object.keys(item.stockByLocation).length === 1) at = Object.keys(item.stockByLocation)[0]
    if (!at) {
      const spots = way === 'off' ? held : [...new Set([item.locationId, ...held])]
      const offer = spots.slice(0, SHOWN)
      if (!offer.length) return say(`${name} is out of stock, so there is nothing to take off.`)
      const more = spots.length - offer.length
      return waitFor('at', full({ at: undefined }), say(`${way === 'off' ? 'Where do they come off?' : way === 'add' ? 'Where do they go?' : 'At which location?'} ${name} is at ${listed([...offer.map((id) => `${placeName(id)} (${have(id)})`), ...(more ? [`${more} more ${more === 1 ? 'place' : 'places'}`] : [])])}.`, { quickReplies: offer.map((id) => chip(placeName(id), full({ at: placeName(id) }), 'map-pin')) }))
    }
    const place = placeName(at)
    const was = have(at)
    if (ask.units === null) return waitFor('units', full({ at: place }), say(`${place} has ${was.toLocaleString('en-US')} of ${name}. ${way === 'set' ? 'How many are there?' : `How many should I ${way === 'off' ? 'take off' : 'add'}?`}`))
    if (ask.units === 'all' && way !== 'off') return waitFor('units', full({ at: place, units: null }), say('How many units is that? Give me a number.'))
    const count = ask.units === 'all' ? was : ask.units
    const next = way === 'off' ? was - count : way === 'add' ? was + count : count
    if (way === 'off' && count > was) return waitFor('units', full({ at: place, units: null }), say(`${place} has ${was ? `only ${was.toLocaleString('en-US')}` : 'none'} of ${name}, so I can’t take ${count.toLocaleString('en-US')} off. How many should it be?`))
    if (next === was) return way === 'set' ? say(`${place} has ${was.toLocaleString('en-US')} of ${name} already.`) : waitFor('units', full({ at: place, units: null }), say('How many units is that? Give me a number from 1.'))
    if (next > 999_999) return waitFor('units', full({ at: place, units: null }), say('That is more than I can set. How many should it be?'))
    const change = next - was

    // ── Who may, and why ──
    const allowed = approval.mayApprove.value
    const asks = change < 0 && !allowed
    const waiting = heldBy(commerce.stocktakes, item.id, at)
    if (asks && waiting) return say(`${name} is already ${waiting.kind === 'adjustment' ? 'waiting for approval' : 'being counted'} at ${place}, so nothing more can come off there until that is closed.`)
    // While its figures have to stand, whoever cannot approve only books in what arrives.
    const reasons = waiting && !allowed ? [...ADD_REASONS] : reasonsFor(change)
    const reasonFits = ask.reason && reasons.includes(ask.reason)
    if ((ask.reason && !reasonFits) || (!ask.reason && !allowed)) {
      const why = ask.reason ? `“${ask.reason}” doesn’t fit ${change < 0 ? 'taking stock off' : waiting ? `here while ${waiting.kind === 'adjustment' ? 'a request for it waits' : 'it is being counted'}` : 'adding stock'}. What is the reason?` : `Why ${change < 0 ? 'do they come off' : 'are they added'}?`
      return waitFor('reason', full({ at: place, reason: undefined }), say(why, { quickReplies: reasons.map((reason) => chip(reason, full({ at: place, reason }), 'clipboard-list')) }))
    }
    const reason = ask.reason ?? (way === 'set' ? 'Recount' : 'Correction')
    const changes = Math.abs(change).toLocaleString('en-US')
    const label = asks ? 'Send for approval' : way === 'set' ? `Set to ${next.toLocaleString('en-US')}` : change < 0 ? `Take ${changes} off` : `Add ${changes}`
    const button: JobCardProps['button'] = { label, does: 'confirm', act: { kind: 'change-stock', item: item.id, name, at, was, units: next, reason, ...(way === 'set' ? { counted: true as const } : {}), ...(asks ? { asks: true as const } : {}) } }
    const notes = [
      ...(asks ? [`Taking stock off needs approval from ${approval.whoApproves.value}, and stock stays at ${was.toLocaleString('en-US')} until then.`] : []),
      ...(next === 0 ? [`That leaves none at ${place}.`] : []),
      ...(ask.reason ? [] : [`The reason will be “${reason}”. Tell me if it is another one.`]),
      ...[asks ? null : heldNote(item, at)].filter((note): note is string => !!note),
    ]
    const does = way === 'set' ? `${place} will have ${units(next)} of ${name}` : `${units(Math.abs(change))} of ${name} ${change < 0 ? (Math.abs(change) === 1 ? 'comes off' : 'come off') : Math.abs(change) === 1 ? 'is added' : 'are added'} at ${place}`
    closeOlder((act) => act.kind === 'change-stock' && act.item === item.id)
    return withNext(show(`${does}. ${[...notes, `Check it, then press ${label}.`].join(' ')}`, {
      title: asks ? 'Take stock off, after approval' : way === 'set' ? 'New stock count' : change < 0 ? 'Take stock off' : 'Add stock',
      products: [stockPicture(item, product)],
      rows: [{ label: place, was: was.toLocaleString('en-US'), value: next.toLocaleString('en-US') }, { label: 'Reason', value: reason }],
      button, state: 'open',
    }, { about: goodsSaid({ ...ask, units: way === 'set' ? next : Math.abs(change), at: place, reason }, call) }), also)
  }

  // ── Doing it, and taking it back ───────────────────────────────────────────

  const NOTHING = 'Nothing was changed.'
  const today = () => isoDate(new Date())
  const by = () => ['Da Vinci', useRbacStore().currentUser?.name].filter(Boolean).join(' for ')
  const refused = (card: JobCardProps, title: string, sub: string): DaVinciToastInput => {
    card.state = 'closed'
    return { tone: 'warning', title, sub }
  }

  /** What was changed of it, as it costs now: "$149", of the one size that has a new price. */
  function costsNow(product: Product, { from, to }: Extract<JobAct, { kind: 'edit-product' }>): string {
    const sizes = Object.keys(to.variantPrices ?? {}).filter((id) => to.variantPrices![id] !== from.variantPrices?.[id]).map(Number)
    return costs(priced(thing(product, sizes.length ? sizes : undefined)), currencyOf(product))
  }

  function confirm(card: JobCardProps, act: JobAct): DaVinciToastInput | null {
    if (act.kind === 'edit-product') {
      if (!may('commerce.products.edit')) return { tone: 'warning', title: 'Your role can’t change products', sub: NOTHING }
      const product = records.products.value.find(({ id }) => id === act.productId)
      if (!product) return refused(card, `${act.name} is not there any more`, NOTHING)
      if (!standsAs(product, act.from)) return refused(card, `${act.name} has changed since`, `${NOTHING} Ask again to see how it stands now.`)
      commerce.changeProduct(product.id, act.to)
      card.state = 'done'
      card.result = act.what === 'price' ? `${act.name} ${costsNow(product, act).replace(/^costs/, 'now costs')}.`
        : act.to.publishStatus === 'Draft' ? `${act.name} is a draft again.` : act.to.hidden ? `${act.name} is hidden from the store.` : `${act.name} is in the store.`
      // Its page is open beside the card, and shows it.
      const route = router.currentRoute.value
      if (!/^ProductEdit/.test(String(route.name)) || String(route.params.productId) !== String(product.id)) card.link = openProduct(product)
      card.undo = { kind: act.kind, day: today() }
      return null
    }
    if (act.kind === 'move-stock') {
      if (!may('commerce.inventory.manage')) return { tone: 'warning', title: 'Your role can’t move stock', sub: NOTHING }
      if (!movesFrom(act, act.was)) return refused(card, `The stock of ${act.name} has changed since`, `${NOTHING} Ask again to see how it stands now.`)
      if (!commerce.transferStock(act.item, act.to, act.units, act.from, by())) return refused(card, `${placeName(act.from)} has too few of ${act.name} by now`, NOTHING)
      card.state = 'done'
      card.result = `${units(act.units)} moved to ${placeName(act.to)}.`
      card.link = { label: 'Open Inventory', act: { kind: 'open-page', routeName: 'Inventory', query: { view: 'movements' } } }
      card.undo = { kind: act.kind, day: today() }
      return null
    }
    if (act.kind !== 'change-stock') return null
    if (!may('commerce.inventory.edit') || (act.units < act.was && !act.asks && !approval.mayApprove.value)) return { tone: 'warning', title: 'Your role can’t change this stock', sub: NOTHING }
    const item = commerce.inventoryById.get(act.item)
    if (!item || (item.stockByLocation[act.at] ?? 0) !== act.was) return refused(card, `The stock of ${act.name} has changed since`, `${NOTHING} Ask again to see how it stands now.`)
    // A count or a request that came in between: its figures have to stand.
    if (!act.asks && !approval.mayApprove.value && heldBy(commerce.stocktakes, act.item, act.at) && !ADD_REASONS.includes(act.reason)) return refused(card, `${act.name} is being counted, or waits for approval`, NOTHING)
    if (act.asks) {
      // Kept under the person's own name: they can withdraw it, and somebody else approves it.
      const request = commerce.requestAdjustment(act.item, act.units, act.at, approval.actor.value, act.reason, 'Sent with Da Vinci')
      if (!request) return refused(card, 'The request could not be sent', NOTHING)
      card.result = `Sent for approval. Stock stays at ${act.was.toLocaleString('en-US')} until then.`
      card.link = { label: 'Open request', act: { kind: 'open-page', routeName: 'Inventory', query: { view: 'stocktakes', count: request } } }
      card.undo = { kind: act.kind, day: today(), request }
    } else {
      if (!commerce.adjustStock(act.item, act.units, act.at, by(), act.reason, undefined, !!act.counted)) return refused(card, 'The stock could not be changed', NOTHING)
      card.result = `${placeName(act.at)} has ${units(act.units)} now.`
      card.link = { label: 'Open Inventory', act: { kind: 'open-page', routeName: 'Inventory', query: { view: 'movements' } } }
      card.undo = { kind: act.kind, day: today() }
    }
    card.state = 'done'
    return null
  }

  /** Whether both places of a move have these many of it now. */
  const movesFrom = (act: Extract<JobAct, { kind: 'move-stock' }>, has: { from: number; to: number }): boolean => {
    const now = commerce.inventoryById.get(act.item)?.stockByLocation
    return !!now && (now[act.from] ?? 0) === has.from && (now[act.to] ?? 0) === has.to
  }

  function undo(card: JobCardProps, act: JobAct): DaVinciToastInput | null {
    const request = card.undo && 'request' in card.undo ? card.undo.request : undefined
    // Somebody else's, or not theirs to change: it stays for whoever may take it back.
    const take = request ? commerce.stocktakes.find(({ id }) => id === request) : undefined
    if (take?.status === 'Awaiting approval' && take.submitted?.by !== approval.actor.value) return { tone: 'warning', title: `${take.submitted?.by ?? 'Whoever sent it'} sent this request`, sub: 'Only they can withdraw it. Whoever approves it can decline it in Inventory.' }
    delete card.undo
    const stays = (title: string, sub = 'It has changed since, so it stays as it is.'): DaVinciToastInput => ({ tone: 'warning', title, sub })
    if (act.kind === 'edit-product') {
      if (!may('commerce.products.edit')) return stays('Your role can’t change products', NOTHING)
      const product = records.products.value.find(({ id }) => id === act.productId)
      if (!product || !standsAs(product, act.to)) return stays(`${act.name} was not changed back`)
      commerce.changeProduct(product.id, act.from)
      card.result = act.what === 'price' ? `Taken back: ${act.name} ${costsNow(product, act)}.` : `Taken back: ${act.name} is as it was.`
    } else if (act.kind === 'move-stock') {
      if (!may('commerce.inventory.manage')) return stays('Your role can’t move stock', NOTHING)
      // Moved back already, by hand or in another window, or sold since: it is not moved a second time.
      if (!movesFrom(act, { from: act.was.from - act.units, to: act.was.to + act.units })) return stays('The units were not moved back')
      if (!commerce.transferStock(act.item, act.from, act.units, act.to, by(), act.isNew)) return stays('The units were not moved back')
      card.result = `Taken back: ${units(act.units)} moved back to ${placeName(act.from)}.`
    } else if (act.kind === 'change-stock' && request) {
      if (take?.status !== 'Awaiting approval' || !commerce.cancelStocktake(request, approval.actor.value)) return stays('The request was answered already', 'Open it in Inventory to see how.')
      card.result = 'Withdrawn. Stock was not changed.'
    } else if (act.kind === 'change-stock') {
      if (!may('commerce.inventory.edit') || (act.units > act.was && !approval.mayApprove.value)) return stays('Your role can’t take stock off', NOTHING)
      if ((commerce.inventoryById.get(act.item)?.stockByLocation[act.at] ?? 0) !== act.units) return stays('The stock was not changed back')
      commerce.adjustStock(act.item, act.was, act.at, by(), 'Correction', UNDONE)
      card.result = `Taken back: ${placeName(act.at)} has ${units(act.was)} again.`
    } else return null
    card.state = 'undone'
    return null
  }

  function prepare(ask: Exclude<GoodsAsk, DraftAsk>): DvIntentResult {
    if (!records.products.value.length) return noProducts()
    switch (ask.job) {
      case 'set-price': return setPrice(ask)
      case 'set-shown': return setShown(ask)
      case 'find-product': return look(ask)
      case 'move-stock': return moveStock(ask)
      default: return changeStock(ask)
    }
  }

  return { prepare, fits, isMisreadAsk, isProduct: (name: string) => called(name).length > 0, withNames, inOwnWords, saidAs, confirm, undo, called, thing, fromKey, storeNames, variantsOf, currencyOf }
}
