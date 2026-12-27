import type { DvIntentResult } from '@/composables/useDaVinciIntents'
import type { DaVinciToastInput } from '@/composables/useDaVinciToasts'
import { listed, money, type JobTools, type Thing, type useDaVinciGoods } from '@/composables/useDaVinciGoods'
import type { JobAct, JobCardProps } from '@/davinci/jobs/card'
import type { DraftAsk, DraftLine } from '@/davinci/jobs/draftOrder'
import { draftSaid } from '@/davinci/jobs/goods'
import { closest, isMisread, pickedFrom } from '@/davinci/jobs/products'
import { localMinuteKey, tradeDiscountFor, withTradePrices } from '@/b2b/pricing'
import type { TradeBuyer } from '@/b2b/accounts'
import type { Company } from '@/b2b/companies'
import { isoDate } from '@/segments/describedDates'
import { shortDate } from '@/stores/dashboards/period'
import { SHIPPING_RATES, draftOrderTotal, useCommerceStore, type DraftOrderInput, type Order, type OrderAddress, type Product } from '@/stores/useCommerce'
import { useProductExtrasStore } from '@/stores/useProductExtras'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import { parseLocalDateKey } from '@/utils/localDate'

// "Make a draft order for Northside Tire with 4 cabin air filters", prepared: who it is for, what is in it at the
// price they pay, how it ships. It is saved as a draft when the button is pressed, and reaches nobody: the invoice is
// sent, or the order is made, on its own page.

/** Who a draft is for. */
interface Buyer {
  name: string
  email: string
  phone: string
  address: OrderAddress | null
  company?: Company
  /** Named themselves, not their business: the draft stays theirs. */
  isPerson?: true
  /** Their newest order. */
  last?: Order
}

const SHOWN = 4
const words = (text: string): string[] => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/'s\b/g, '').split(/[^\p{L}\p{N}]+/u).filter((word) => word && word !== 'and')
const chip = (label: string, value: string, icon: string) => ({ label, value, icon })
const kindOf = (buyers: Buyer[]) => (buyers.every(({ company }) => company) ? 'businesses' : 'customers')
const day = (iso: string) => shortDate(parseLocalDateKey(iso.slice(0, 10)))

export function useDaVinciDrafts({ accountId, records, may, say, show, waitFor, closeOlder }: JobTools, goods: ReturnType<typeof useDaVinciGoods>) {
  const commerce = useCommerceStore()
  const channels = useSalesChannelsStore()

  // ── Who ────────────────────────────────────────────────────────────────────

  const newest = (is: (order: Order) => boolean): Order | undefined =>
    records.orders.value.reduce<Order | undefined>((last, order) => (is(order) && (!last || order.date > last.date) ? order : last), undefined)

  function buyerOf(company: Company, named?: TradeBuyer): Buyer {
    const trade = useTradeAccountsStore()
    const parent = company.parentId ? trade.companyById(company.parentId) : undefined
    // A shop of a bigger business has a buyer of its own.
    const [own] = trade.members(company)
    const person = named ?? (parent ? own ?? trade.adminFor(company) ?? trade.adminFor(parent) : trade.adminFor(company) ?? own)
    const { line1, city, region, postalCode, country } = company.address
    return {
      name: person?.name ?? company.name, email: person?.email ?? '', company,
      // The number on an application is that of whoever sent it.
      phone: person && person.applicant.email.toLowerCase() === person.email.toLowerCase() ? person.applicant.phone : '',
      ...(named ? { isPerson: true as const } : {}),
      address: line1 ? { name: company.name, line1, city, region, postalCode, country } : null,
      last: newest((order) => (named ? order.customer.email.toLowerCase() === named.email.toLowerCase() : order.companyId === company.id || (!!person?.email && order.customer.email.toLowerCase() === person.email.toLowerCase()))),
    }
  }

  /** Everyone the name fits, word for word: a business first, then a customer, then a contact who has not ordered yet. */
  function buyersCalled(said: string): Buyer[] {
    const wanted = words(said)
    if (!wanted.length) return []
    const fits = (name: string) => { const own = words(name); return wanted.every((word) => own.includes(word)) }
    const address = said.includes('@') ? said.toLowerCase() : null
    if (!address) {
      const companies = records.tradeCompanies.value
      const exact = companies.filter(({ name }) => words(name).join(' ') === wanted.join(' '))
      const some = exact.length ? exact : companies.filter(({ name }) => fits(name))
      if (some.length) return some.map((company) => buyerOf(company))
    }
    // A person who buys for a business, by their own name.
    const member = useTradeAccountsStore().buyers.find(({ name, email, companyId }) => (address ? email.toLowerCase() === address : fits(name)) && records.tradeCompanies.value.some(({ id }) => id === companyId))
    if (member) return [buyerOf(member.company, member)]
    const last = new Map<string, Order>()
    for (const order of records.orders.value) {
      if (!(address ? order.customer.email.toLowerCase() === address : fits(order.customer.name))) continue
      const before = last.get(order.customer.email)
      if (!before || order.date > before.date) last.set(order.customer.email, order)
    }
    if (last.size) return [...last.values()].sort((a, b) => b.date.localeCompare(a.date)).map((order) => ({ name: order.customer.name, email: order.customer.email, phone: order.phone, address: order.shippingAddress ?? null, last: order }))
    const people = records.contacts.value.filter(({ firstName, lastName, email }) => (address ? email.toLowerCase() === address : fits(`${firstName} ${lastName}`)))
    return people.map(({ firstName, lastName, email, phone }) => ({ name: `${firstName} ${lastName}`.trim() || email, email, phone, address: null }))
  }

  // ── What is in it ──────────────────────────────────────────────────────────

  interface Line { thing: Thing; qty: number; price: number; one?: true }
  /** What the buyer's business pays less on its store's prices, in percent. Nothing once nobody there has access any more. */
  function tradePercent(buyer: Buyer): number {
    const channel = buyer.company && buyer.email && channels.channels.find(({ id }) => id === buyer.company!.channelId)
    return channel ? tradeDiscountFor(useProductExtrasStore().pricingConfigurations, { id: channel.id, name: channel.name }, buyer.company!.customerGroup, localMinuteKey(Date.now())) : 0
  }
  const catalogOf = (buyer: Buyer): Product[] => (buyer.company ? records.products.value.filter(({ channelIds }) => channelIds?.includes(buyer.company!.channelId)) : records.products.value).filter(({ purchaseOption }) => purchaseOption !== 'subscription')

  function priceOf({ product, variants }: Thing, percent: number): number {
    const priced = withTradePrices(product, percent, goods.currencyOf(product))
    const variant = priced.detail?.variantsList.find(({ id }) => (variants ? variants[0] === id : true))
    return Number(variant?.price ?? priced.price)
  }

  /** One line's product, or the question which one it is. */
  function lineOf(line: DraftLine, products: Product[], percent: number, ask: (name: string) => string, slot: string, store: string): Line | { answer: DvIntentResult } {
    const among = (line.among ?? []).flatMap((key) => goods.fromKey(key) ?? [])
    const listedAs = among.length ? pickedFrom(line.name, among) : []
    const picked = listedAs.length ? listedAs : among.length ? goods.called(line.name, products).filter(({ key }) => among.some((entry) => entry.key === key)) : []
    // A size or a color is a line of its own: one that comes in several has to be named.
    const each = (picked.length ? picked : goods.called(line.name, products)).flatMap((found) => {
      const own = goods.variantsOf(found.product).filter(({ id }) => !found.variants || found.variants.includes(id))
      return own.length > 1 ? own.map(({ id }) => goods.thing(found.product, [id])) : [own.length && goods.variantsOf(found.product).length > 1 ? goods.thing(found.product, [own[0]!.id]) : goods.thing(found.product)]
    })
    if (each.length === 1) return { thing: each[0]!, qty: line.qty, price: priceOf(each[0]!, percent), ...(line.one ? { one: true as const } : {}) }
    if (each.length) {
      const some = each.slice(0, SHOWN)
      const reply = `${each.length} items match “${line.name}”.${each.length > SHOWN ? ` Here are the first ${SHOWN}.` : ''} Which one is it?`
      return { answer: waitFor(slot, ask(line.name), say(reply, { speech: `${reply} ${listed(some.map(({ name }) => name), 'or')}.`, quickReplies: some.map((entry) => chip(entry.name, ask(goods.saidAs(entry)), 'package')) }), each.map(({ key }) => key)) }
    }
    if (!line.name) return { answer: waitFor(slot, ask(line.name), say('What is it called, then? Give me its name or its SKU.')) }
    const list = products.map((product) => ({ id: product.id, name: product.name, sku: product.sku, stores: [], variants: goods.variantsOf(product) }))
    const near = closest(line.name, list).map((id) => list.find((entry) => entry.id === id)!)
    // "1.5 brass bells": a number or a price is in the name. A name offered here would lose it.
    if (near[0] && isMisread(line.name, near[0])) return { answer: waitFor(slot, ask(line.name), say(`I can’t work out “${line.name}”. Give me the number and the product, such as “2 × ${near[0].name}”.`)) }
    const nearest = near.map(({ id }) => goods.thing(products.find((entry) => entry.id === id)!))
    return { answer: waitFor(slot, ask(line.name), say(`I can’t find “${line.name}” ${store ? `at ${store}` : 'in this account’s products'}. ${nearest.length ? `Did you mean ${listed(nearest.map(({ name }) => name), 'or')}?` : 'What is it called? Give me its name or its SKU.'}`, { quickReplies: nearest.map((entry) => chip(entry.name, ask(goods.saidAs(entry)), 'package')) }), nearest.map(({ key }) => key)) }
  }

  /** What they bought last time, and what of it is not sold any more. */
  function sameAsLast(buyer: Buyer, products: Product[]): { lines: DraftLine[]; left: string[] } {
    const left: string[] = []
    const lines = (buyer.last?.lineItems ?? []).flatMap((item): DraftLine[] => {
      const isIt = ({ sku }: { sku: string }) => !!sku && sku === item.sku
      const product = item.productId === undefined ? products.find((entry) => entry.name === item.product || isIt(entry) || goods.variantsOf(entry).some(isIt)) : products.find(({ id }) => id === item.productId)
      const variants = product ? goods.variantsOf(product) : []
      const variant = variants.find((entry) => entry.id === item.variantId || isIt(entry) || entry.title === item.variantTitle)
      if (!product || (variants.length > 1 && !variant)) { left.push(item.product); return [] }
      return [{ qty: item.qty, name: goods.saidAs(goods.thing(product, variant && variants.length > 1 ? [variant.id] : undefined)) }]
    })
    return { lines, left }
  }

  // ── The card ───────────────────────────────────────────────────────────────

  /** What a request calls them, so that it finds the same one again. */
  const callOf = (buyer: Buyer): string => (buyer.company && !buyer.isPerson && buyersCalled(buyer.company.name).length === 1 ? buyer.company.name : buyer.email || buyer.name)

  /** "$15 each", "10% off the oil filters": said with the first answer, a question or the card, and not again. */
  const notInIt = (ask: DraftAsk): string[] => (ask.unclear?.length ? [`Not in it: ${listed(ask.unclear.map((said) => `“${said}”`))}. A draft has the usual prices, and one discount for all of it.`] : [])
  function prepare(ask: DraftAsk): DvIntentResult {
    const answer = draft(ask)
    const [note] = notInIt(ask)
    return note && answer.pending ? { ...answer, reply: `${note} ${answer.reply}`, speech: `${note} ${answer.speech ?? answer.reply}` } : answer
  }

  function draft(ask: DraftAsk): DvIntentResult {
    if (!may('commerce.orders.edit') && !may('commerce.orders.create')) return say('Your role can’t make orders. Someone who edits orders can do it in Draft Orders.')
    const again = (change: Partial<DraftAsk>) => draftSaid({ ...ask, ...change })
    if (!ask.customer) return waitFor('customer', again({}), say('Who is it for? Give me the name of a business or a customer.'))
    const buyers = buyersCalled(ask.customer)
    if (!buyers.length) {
      return show(`I can’t find a business or a customer called ${ask.customer}. Check the spelling, or add them on the draft’s own page.`, {
        title: 'New draft order', subtitle: 'Opens empty, with room for a new customer', button: { label: 'Open a new draft', does: 'open', act: { kind: 'open-page', routeName: 'CreateDraftOrder' } }, state: 'open',
      })
    }
    if (buyers.length > 1) {
      const some = buyers.slice(0, SHOWN)
      // People of one name are told apart by their address, businesses by their name.
      const label = (buyer: Buyer) => buyer.company?.name ?? (new Set(buyers.map(({ name }) => name)).size === buyers.length ? buyer.name : buyer.email)
      const names = [...new Set(buyers.map((buyer) => buyer.company?.name ?? buyer.name))]
      const reply = `${names.length === 1 ? `${buyers.length} customers are called ${names[0]}` : `${buyers.length} ${kindOf(buyers)} match “${ask.customer}”`}.${buyers.length > SHOWN ? ` Here are the ${SHOWN} who ordered last.` : ''} Which one is it?`
      return waitFor('customer', again({ customer: null }), say(reply, {
        speech: `${reply} ${listed(some.map(label), 'or')}.`,
        quickReplies: some.map((buyer) => chip(`${label(buyer)}${buyer.last && !buyer.company ? ` · ${day(buyer.last.date)}` : ''}`, again({ customer: callOf(buyer) }), 'user')),
      }))
    }
    const buyer = buyers[0]!
    const who = buyer.company?.name ?? buyer.name
    const sure = callOf(buyer)
    const products = catalogOf(buyer)
    const store = buyer.company ? channels.channels.find(({ id }) => id === buyer.company!.channelId)?.name ?? '' : ''
    const percent = tradePercent(buyer)
    const before = sameAsLast(buyer, products)
    if (ask.again && !before.lines.length) return waitFor('lines', again({ customer: sure, again: undefined }), say(`${buyer.last ? `What ${who} ordered last is not sold any more.` : `${who} has no earlier order I can repeat.`} What should be in it?`))
    const lines = ask.again ? [...before.lines, ...ask.lines] : ask.lines
    if (!lines.length) {
      const example = products.find((product) => product.publishStatus === 'Published' && product.inventory > 0 && !product.name.includes(',') && goods.variantsOf(product).length < 2)
      return waitFor('lines', again({ customer: sure }), say(`What should be in it? Name the products for ${who} and how many${example ? `, such as “2 × ${example.name}”` : ''}.`, {
        ...(before.lines.length ? { quickReplies: [chip('Same as their last order', again({ customer: sure, again: true }), 'repeat')] } : {}),
      }))
    }
    const found: Line[] = []
    /** What each line turned out to be: kept when a later one has to be asked about. */
    const named = lines.map(({ name }) => name)
    for (const [i, line] of lines.entries()) {
      const at = lineOf(line, products, percent, (name) => again({ customer: sure, again: undefined, lines: lines.map(({ name: _said, among: _listed, ...other }, j) => ({ ...other, name: j === i ? name : named[j]! })) }), `line:${i}`, store.replace(/ ?\(demo\)/i, ''))
      if ('answer' in at) return at.answer
      named[i] = goods.saidAs(at.thing)
      const same = found.find(({ thing }) => thing.key === at.thing.key)
      if (same) same.qty += at.qty
      else found.push(at)
    }
    const big = found.find(({ qty }) => qty < 1 || qty > 9999)
    if (big) return waitFor('lines', again({ customer: sure, lines: [], again: undefined }), say(`${big.qty.toLocaleString('en-US')} of ${big.thing.name} is more than one draft holds. What should be in it?`))
    // One draft is one store's: its order goes to that store, in its currency.
    const from = new Set(found.map(({ thing }) => thing.product.channelIds?.[0] ?? ''))
    if (from.size > 1) return say(`These are sold by different stores: ${listed(found.map(({ thing }) => `${thing.name} by ${goods.storeNames(thing.product)[0] ?? 'the shop’s own catalogue'}`))}. A draft order is for one store, so tell me the products of one of them first.`)
    const [channelId] = [...from]
    const channel = channelId ? channels.channels.find(({ id }) => id === channelId)?.name : undefined
    const salesChannel = channel ?? (records.own.value ? channels.webStoreChannels(accountId())[0]?.name ?? '' : 'Online Store')
    const currency = goods.currencyOf(found[0]!.thing.product)

    const input: DraftOrderInput = {
      customer: buyer.name, email: buyer.email, phone: buyer.phone, salesChannel,
      lineItems: found.map(({ thing, qty, price }, i) => {
        const variant = thing.variants && goods.variantsOf(thing.product).find(({ id }) => id === thing.variants![0])
        return { id: i + 1, name: variant ? `${thing.product.name} - ${variant.title}` : thing.product.name, sku: variant?.sku || thing.product.sku, price, qty, custom: false }
      }),
      shippingAddress: buyer.address ? { ...buyer.address } : null, billingAddress: null,
      shippingMethod: ask.shipping ?? 'Standard', discount: ask.discount ?? { type: 'None', value: 0 }, notes: '',
      ...(buyer.company ? { companyId: buyer.company.id } : {}),
    }
    if (ask.discount && ask.discount.type === 'Fixed' && ask.discount.value > input.lineItems.reduce((sum, line) => sum + line.price * line.qty, 0)) return say(`${money(ask.discount.value, currency)} off is more than the products cost. Give me a smaller discount.`)
    const rate = SHIPPING_RATES[input.shippingMethod] ?? 0
    // As the draft keeps it.
    const total = Number(draftOrderTotal(input).toFixed(2))
    const count = found.reduce((sum, { qty }) => sum + qty, 0)
    const inStock = ({ product, variants }: Thing): number => { const own = goods.variantsOf(product).filter(({ id }) => !variants || variants.includes(id)); return own.length ? own.reduce((sum, { stock }) => sum + Object.values(stock).reduce((all, n) => all + n, 0), 0) : product.inventory }
    const short = found.filter(({ thing, qty }) => inStock(thing) < qty)
    const ones = found.filter(({ one }) => one)
    const notes = [
      ...(percent ? [`They pay the ${buyer.company!.customerGroup} price, ${percent}% less.`] : []),
      ...(ones.length ? [`You gave no number for ${listed(ones.map(({ thing }) => thing.name))}, so it is 1.`] : []),
      ...(ask.again && buyer.last ? [`It is the same as their order of ${day(buyer.last.date)}${ask.lines.length ? ', with more' : ''}.`] : []),
      ...(ask.again && before.left.length ? [`${listed(before.left)} ${before.left.length === 1 ? 'is not sold any more, so it is' : 'are not sold any more, so they are'} left out.`] : []),
      ...notInIt(ask),
      ...(short.length ? [`There is not enough in stock: ${listed(short.map(({ thing }) => `${inStock(thing).toLocaleString('en-US')} of ${thing.name}`))}.`] : []),
      ...(buyer.company && !buyer.email ? ['Nobody there has a business account any more, so it has the usual prices and no buyer.'] : []),
      ...(buyer.address ? [] : ['There is no address yet: add it on the draft.']),
    ]
    closeOlder((act) => act.kind === 'new-draft' && act.input.email === buyer.email && act.input.customer === buyer.name)
    const person = buyer.company ? [buyer.name === who ? '' : buyer.name, buyer.email].filter(Boolean).join(' · ') : buyer.email
    return show(`Here is the draft order for ${who}: ${count} ${count === 1 ? 'item' : 'items'}, ${money(total, currency)} with ${rate ? '' : 'free '}shipping. ${[...notes, 'Check it, then press Save as draft. Nothing is sent to them.'].join(' ')}`, {
      title: `Draft order for ${who}`,
      subtitle: person,
      total: money(total, currency),
      products: found.map(({ thing, qty, price }) => {
        const variant = thing.variants && goods.variantsOf(thing.product).find(({ id }) => id === thing.variants![0])
        return { name: thing.product.name, qty, productId: thing.product.id, variant: [variant?.title, `${money(price, currency)} each`].filter(Boolean).join(' · '), ...(variant ? { sku: variant.sku, variantTitle: variant.title } : {}) }
      }),
      rows: [
        ...(percent ? [{ label: 'Prices', value: `${buyer.company!.customerGroup}, ${percent}% less` }] : []),
        ...(ask.discount ? [{ label: 'Discount', value: ask.discount.type === 'Percentage' ? `${ask.discount.value}%` : money(ask.discount.value, currency) }] : []),
        { label: 'Shipping', value: rate ? `${input.shippingMethod}, ${money(rate, currency)}` : 'Free' },
        { label: 'Sold by', value: salesChannel },
      ],
      button: { label: 'Save as draft', does: 'confirm', act: { kind: 'new-draft', input } },
      state: 'open',
    }, { about: draftSaid({ customer: sure, lines: found.map(({ thing, qty, one }) => ({ name: goods.saidAs(thing), qty, ...(one ? { one } : {}) })), shipping: ask.shipping, discount: ask.discount }) })
  }

  // ── Saving it, and taking it back ──────────────────────────────────────────

  function confirm(card: JobCardProps, { input }: Extract<JobAct, { kind: 'new-draft' }>): DaVinciToastInput | null {
    if (!may('commerce.orders.edit') && !may('commerce.orders.create')) return { tone: 'warning', title: 'Your role can’t make orders', sub: 'Nothing was saved.' }
    const draft = commerce.createDraftOrder(input)
    card.state = 'done'
    card.result = `Saved as draft ${draft.draftNumber}. Nothing was sent.`
    card.link = { label: 'Open draft', act: { kind: 'open-page', routeName: 'EditDraftOrder', params: { draftId: String(draft.id) } } }
    card.undo = { kind: 'new-draft', day: isoDate(new Date()), draftId: draft.id, madeAt: draft.madeAt! }
    return null
  }

  function undo(card: JobCardProps, { input }: Extract<JobAct, { kind: 'new-draft' }>): DaVinciToastInput | null {
    const made = card.undo?.kind === 'new-draft' ? card.undo : undefined
    if (!may('commerce.orders.edit') && !may('commerce.orders.create')) return { tone: 'warning', title: 'Your role can’t remove draft orders', sub: 'It stays as it is.' }
    delete card.undo
    const draft = records.drafts.value.find(({ id, madeAt }) => id === made?.draftId && madeAt === made?.madeAt)
    if (!draft) {
      delete card.link
      card.state = 'undone'
      card.result = 'The draft is gone already.'
      return null
    }
    // A note, an address or anything else that somebody put in it since is not thrown away.
    const own = draft.status === 'Open' && (Object.keys(input) as (keyof DraftOrderInput)[]).every((key) => JSON.stringify(draft[key]) === JSON.stringify(input[key]))
    if (!own) return { tone: 'warning', title: `Draft ${draft.draftNumber} has changed since`, sub: 'It stays. You can delete it in Draft Orders.' }
    commerce.deleteDraftOrders([draft.id])
    delete card.link
    card.state = 'undone'
    card.result = 'The draft was removed.'
    return null
  }

  return { prepare, confirm, undo }
}
