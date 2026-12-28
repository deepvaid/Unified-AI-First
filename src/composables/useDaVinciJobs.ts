import router from '@/router'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { useDaVinciCampaigns } from '@/composables/useDaVinciCampaigns'
import { useDaVinciContacts } from '@/composables/useDaVinciContacts'
import { useDaVinciDrafts } from '@/composables/useDaVinciDrafts'
import { useDaVinciGoods, type JobTools } from '@/composables/useDaVinciGoods'
import { useDaVinciBusiness } from '@/composables/useDaVinciBusiness'
import { useDaVinciTickets } from '@/composables/useDaVinciTickets'
import type { DvIntentResult } from '@/composables/useDaVinciIntents'
import type { DaVinciToastInput } from '@/composables/useDaVinciToasts'
import type { JobAsk, OrderNamed } from '@/davinci/jobs/ask'
import { isGoods, type GoodsAsk } from '@/davinci/jobs/goods'
import { isMarketing, type MarketingAsk } from '@/davinci/jobs/marketing'
import { UNCLEAR } from '@/davinci/jobs/ship'
import { isBusinessAsk, type BusinessAsk } from '@/davinci/jobs/business'
import { isTicketAsk, type TicketAsk } from '@/davinci/jobs/tickets'
import { isOfKind, kindNamed, saidToCard } from '@/davinci/jobs/card'
import type { JobAct, JobCardProps, JobItem, JobPicture } from '@/davinci/jobs/card'
import { carriersFor, fulfillmentNumber, suggestedTracking, type Parcel } from '@/commerce/fulfillment'
import { leftToRefund, orderStatusOf, refundState, skippedText, splitByState, type SkippedOrder } from '@/commerce/orderRules'
import { LOW_STOCK_THRESHOLD, lowOnStock } from '@/davinci/today'
import { useAccountsStore } from '@/stores/useAccounts'
import { useCommerceStore, type Order, type Product, type PromotionInput } from '@/stores/useCommerce'
import { useCopilotStore, type ChatComponent, type IntentCardsProps } from '@/stores/useCopilot'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { useRbacStore } from '@/stores/useRbac'
import { variantLine } from '@/views/Commerce/orderLines'
import { addDays, shortDate, startOfDay } from '@/stores/dashboards/period'
import { OTHER_PRODUCTS, productSales } from '@/stores/dashboards/productMix'
import { parseLocalDateKey } from '@/utils/localDate'
import { isoDate } from '@/segments/describedDates'

// The jobs Da Vinci does in the account (src/davinci/jobs/ask.ts reads them from the merchant's words). Each
// is prepared here: the app looks up what was named, never the advisor, and a card shows exactly what will
// change. Nothing changes until its button is pressed. A refund, a cancellation, anything that reaches a
// customer or can't be taken back is finished on its own page, with the form filled in.

const money = (value: number, currency = 'USD') =>
  value.toLocaleString('en-US', { style: 'currency', currency, minimumFractionDigits: value % 1 ? 2 : 0, maximumFractionDigits: 2 })
const day = (iso: string) => {
  const date = parseLocalDateKey(iso)
  return `${shortDate(date)}, ${date.getFullYear()}`
}
/** Most orders shown at once: more is a list, and the list is a page. */
const SHOWN = 4
/** Most products of one order. */
const PRODUCTS = 3
/** Most orders marked shipped from one card, which shows every one of them. */
const SHIPPED_AT_ONCE = 10

export function useDaVinciJobs() {
  const accounts = useAccountsStore()
  const commerce = useCommerceStore()
  const copilot = useCopilotStore()
  const rbac = useRbacStore()
  const accountId = () => String(router.currentRoute.value.params.accountId ?? '')
  /** The account's own: a new trial has none of the demo company's. */
  const records = useAccountRecords(accountId)
  const may = (permission: string) => rbac.effectivePermissions(rbac.currentUserId).has(permission)

  const say = (reply: string, rest: Partial<DvIntentResult> = {}): DvIntentResult => ({ intent: 'job', reply, speech: reply, cards: [], pending: null, ...rest })
  const show = (reply: string, card: JobCardProps, rest: Partial<DvIntentResult> = {}): DvIntentResult => say(reply, { cards: [{ type: 'job', props: card }], ...rest })

  /** Asks for the one thing that is missing, and waits for it. */
  function askFor(slot: 'order' | 'off' | 'amount' | 'dates' | 'code' | 'carrier', said: string, reply: string, quickReplies?: DvIntentResult['quickReplies']): DvIntentResult {
    return waitFor(slot, said, say(reply, { quickReplies }))
  }
  /** The same, asked with a list to choose from. */
  function waitFor(slot: string, said: string, asked: DvIntentResult, of: Order[] = []): DvIntentResult {
    // "All of them" is all that were listed.
    return holdFor(slot, said, asked, of.map(({ orderNumber }) => orderNumber.replace('#', '')).join('|'))
  }
  function holdFor(slot: string, said: string, asked: DvIntentResult, of: string): DvIntentResult {
    const pending = { intent: 'job' as const, slot, context: { said, ...(of ? { of } : {}) } }
    copilot.pendingSlot = pending
    return { ...asked, pending }
  }

  // ── Orders ─────────────────────────────────────────────────────────────────

  /** The newest day first and, within a day, as Sales Orders lists them: "the last order" is the one on top there. */
  const newestFirst = (orders: Order[]) => [...orders].sort((a, b) => b.date.localeCompare(a.date))
  const bare = (number: string) => number.toUpperCase().replace(/[^A-Z0-9]/g, '')

  function ordersNamed(named: OrderNamed): Order[] {
    if (named.by === 'latest') {
      const day = latestDay()
      return newestFirst(records.orders.value.filter((order) => order.date === day)).slice(0, 1)
    }
    if (named.by === 'number') {
      const wanted = bare(named.number)
      const exact = records.orders.value.filter((order) => bare(order.orderNumber) === wanted)
      // "1042" for POS-1042, but not for #31042: the digits must be the whole number.
      return exact.length || !/^\d+$/.test(wanted) ? exact : records.orders.value.filter((order) => bare(order.orderNumber).replace(/^[A-Z]+/, '') === wanted)
    }
    const words = named.name.toLowerCase().split(' ')
    const isThem = (order: Order) => {
      if (named.name.includes('@')) return order.customer.email.toLowerCase() === named.name.toLowerCase()
      const name = order.customer.name.toLowerCase().split(' ')
      return words.every((word) => name.includes(word))
    }
    let theirs = newestFirst(records.orders.value.filter(isThem))
    // "Olivia Murphys last order": the apostrophe is left out as often as not.
    if (!theirs.length && /s$/.test(words[words.length - 1]!)) {
      words[words.length - 1] = words[words.length - 1]!.slice(0, -1)
      theirs = newestFirst(records.orders.value.filter(isThem))
    }
    // "Emma's last order", and there are 165 Emmas: the last one of each.
    if (!named.latest) return theirs
    const seen = new Set<string>()
    return theirs.filter(({ customer }) => !seen.has(customer.email) && seen.add(customer.email))
  }
  const latestDay = () => records.orders.value.reduce((latest, order) => (order.date > latest ? order.date : latest), '')

  /** What the line's picture is looked up by when the card is drawn. */
  const pictureOf = (line: Order['lineItems'][number]): JobPicture => ({
    sku: line.sku,
    ...(line.productId === undefined ? {} : { productId: line.productId }),
    ...(line.variantTitle ? { variantTitle: line.variantTitle } : {}),
  })
  const itemsIn = (order: Order) => {
    const units = order.lineItems.reduce((sum, line) => sum + line.qty, 0)
    return `${units}\u00a0${units === 1 ? 'item' : 'items'}`
  }

  function orderCard(order: Order, button: JobCardProps['button']): JobCardProps {
    const shown = commerce.shownFulfillmentOf(order)
    return {
      title: `Order ${order.orderNumber}`,
      subtitle: `${order.customer.name} · ${day(order.date)}`,
      total: money(parseFloat(order.total), order.currency),
      statuses: [
        { status: order.paymentStatus, type: 'payment', label: 'Payment' },
        { status: shown.status, type: 'fulfillment', label: 'Fulfillment' },
      ],
      products: order.lineItems.slice(0, PRODUCTS).map((line) => ({ name: line.product, qty: line.qty, ...(line.variantTitle ? { variant: variantLine(commerce.products, line) } : {}), ...pictureOf(line) })),
      ...(order.lineItems.length > PRODUCTS ? { more: order.lineItems.length - PRODUCTS } : {}),
      rows: [
        { label: 'Sold on', value: order.salesChannel },
        ...(shown.tracking ? [{ label: 'Tracking', value: [shown.tracking.courier, shown.tracking.number].filter(Boolean).join(' · ') }] : []),
      ],
      button,
      state: 'open',
    }
  }

  const about = (order: Order) => `Order ${order.orderNumber}`
  const NO_ORDERS = 'There are no orders in this account yet.'
  const notFound = (named: OrderNamed): string =>
    !records.orders.value.length ? NO_ORDERS
    : named.by === 'number' ? `I can’t find an order ${named.number} in this account. Check the number, or give me the customer’s name.`
      : named.by === 'customer' ? `I can’t find an order from a customer called ${named.name}. Check the spelling, or give me the order number.`
        : NO_ORDERS

  /** What the customers of these orders go by: the full name when they all have it, else the name that was said. */
  function calledAs(orders: Order[], said: string): string {
    const names = new Set(orders.map(({ customer }) => customer.name))
    return names.size === 1 ? orders[0]!.customer.name : said.replace(/(^|[ -])\p{Ll}/gu, (letter) => letter.toUpperCase())
  }

  /** "3 customers called Willa have an order that can still be cancelled", when the orders are not all one person's. */
  function whichOf(orders: Order[], named: OrderNamed, verb: 'refund' | 'cancel'): string {
    const people = new Set(orders.map(({ customer }) => customer.email)).size
    const done = verb === 'refund' ? 'refunded' : 'cancelled'
    if (named.by !== 'customer' || people < 2) return `Which one should I ${verb}? These can still be ${done}.`
    return `${people} customers called ${calledAs(orders, named.name)} have an order that can still be ${done}${named.latest ? ', and this is the last one of each' : ''}. Which one should I ${verb}?`
  }

  function severalOrders(orders: Order[], reply: string, act: (order: Order) => JobAct, named?: string): DvIntentResult {
    const shown = orders.slice(0, SHOWN)
    // Two customers of one name are told apart by their address: on each row, or once above rows that are all one person's.
    const { name, email } = shown[0]!.customer
    const one = shown.every(({ customer }) => customer.email === email)
    const names = new Set(shown.map(({ customer }) => customer.name))
    const emails = new Set(shown.map(({ customer }) => customer.email))
    const items: JobItem[] = shown.map((order) => ({
      id: String(order.id),
      title: names.size > 1 ? `${order.orderNumber} · ${order.customer.name}` : order.orderNumber,
      subtitle: [one || names.size === emails.size ? null : order.customer.email, order.date.startsWith(`${new Date().getFullYear()}`) ? shortDate(parseLocalDateKey(order.date)) : day(order.date), itemsIn(order)].filter(Boolean).join(' · '),
      statuses: [{ status: orderStatusOf(order), type: 'order' }],
      figure: money(parseFloat(order.total), order.currency),
      // The address that tells people of one name apart needs the room.
      ...(one && order.lineItems[0] ? { picture: pictureOf(order.lineItems[0]) } : {}),
      act: act(order),
    }))
    // "Refund the last one" is then this customer's.
    const people = new Set(orders.map(({ customer }) => customer.email)).size
    return show(reply, { title: one ? name : 'Orders', ...(one ? { subtitle: email } : {}), items, state: 'open' }, named ? { about: `Orders from ${people > 1 ? named : name}` } : {})
  }

  function findOrder(named: OrderNamed): DvIntentResult {
    if (!records.orders.value.length) return say(NO_ORDERS)
    const orders = ordersNamed(named)
    const [order] = orders
    // "Orders from Texas", "from our Berlin store": no customer. The page has filters, but none for a place or a date.
    if (!order && named.by === 'customer') {
      return show(`I find orders by their number or their customer, and no customer is called ${named.name}. In Sales Orders you can filter them by status, payment and sales channel.`, {
        icon: 'package-search', title: 'Sales Orders', subtitle: 'Filter by status, payment or sales channel',
        button: { label: 'Open Sales Orders', does: 'open', act: { kind: 'open-page', routeName: 'SalesOrders' } }, state: 'open',
      })
    }
    // "Show #1523": the cards write tickets so.
    if (!order && named.by === 'number' && tickets.fits({ job: 'sum-up-ticket', which: { by: 'numbers', numbers: [named.number.replace(/\D/g, '')] } })) return tickets.prepare({ job: 'sum-up-ticket', which: { by: 'numbers', numbers: [named.number.replace(/\D/g, '')] } })
    if (!order) return say(notFound(named))
    if (orders.length > 1) {
      const people = new Set(orders.map(({ customer }) => customer.email))
      const whose = named.by === 'customer' ? (people.size > 1 ? `${people.size} customers called ${named.name}` : order.customer.name) : ''
      const shown = orders.length > SHOWN ? ` Here are the latest ${SHOWN}.` : ''
      return severalOrders(orders, named.by === 'customer' ? `I found ${orders.length.toLocaleString('en-US')} orders from ${whose}.${shown}` : `${orders.length} orders have that number.`, ({ id }) => ({ kind: 'open-order', orderId: id }), named.by === 'customer' ? named.name : undefined)
    }
    const shown = commerce.shownFulfillmentOf(order)
    const tracking = shown.tracking ? ` Tracking number ${shown.tracking.number}.` : ''
    const status = orderStatusOf(order).toLowerCase()
    const speech = `Order ${order.orderNumber} from ${order.customer.name} is ${status}: payment ${order.paymentStatus.toLowerCase()}, fulfillment ${shown.status.toLowerCase().replace(/ for fulfillment$/, '')}.${tracking}`
    return show(`Order ${order.orderNumber} is ${status}${commerce.isToSend(order) ? ' and has not shipped yet' : ''}.`, orderCard(order, { label: 'Open order', does: 'open', act: { kind: 'open-order', orderId: order.id } }), {
      speech, about: about(order),
      ...(commerce.isToSend(order) && may('commerce.fulfillment.manage') ? { quickReplies: [{ label: 'Mark as shipped', value: `Mark order ${order.orderNumber} as shipped`, icon: 'truck' }] } : {}),
    })
  }

  function undoOrder(ask: Extract<JobAsk, { job: 'refund-order' | 'cancel-order' }>, said: string): DvIntentResult {
    const refund = ask.job === 'refund-order'
    const verb = refund ? 'refund' : 'cancel'
    if (!may('commerce.orders.manage')) return say(`Your role can’t ${verb} orders. Someone who manages orders can do it on the order’s page.`)
    if (!records.orders.value.length) return say(NO_ORDERS)
    if (!ask.order) return askFor('order', said, `Which order should I ${verb}? Give me its number, or the customer’s name.`)
    const start = refund ? ('refund' as const) : ('cancel' as const)
    /** What was asked for of this order: an amount, a share of what is left, its shipping. Null is all of it. */
    const amountOf = (order: Order): number | null => {
      if (ask.amount || !ask.part) return ask.amount
      const shipping = parseFloat(order.shipping) || 0
      if (ask.part === 'shipping') return shipping
      const part = ask.part === 'not-shipping' ? leftToRefund(order) - shipping : leftToRefund(order) * ask.part
      return Math.round(Math.max(0, part) * 100) / 100
    }
    const act = (order: Order): JobAct => ({ kind: 'open-order', orderId: order.id, start, ...(amountOf(order) ? { amount: amountOf(order)! } : {}) })
    const orders = ordersNamed(ask.order)
    if (!orders.length) return say(notFound(ask.order))
    // "Refund $20 to Olivia Murphy", said with Henry's order on screen: another customer is named, and theirs is meant.
    const beside = (ask.beside ?? ask.unclear ?? '').replace(/^(?:to|for|from) |'s$/gi, '')
    // "Order 128872 for Bianca", "Amazon order 128866": the customer, or the channel, it has. Nothing is unclear.
    const known = orders[0]!
    const itsOwn = `${known.customer.name} ${known.salesChannel}`.toLowerCase().split(/\s+/)
    if (orders.length === 1 && beside && beside.toLowerCase().split(/\s+/).every((word) => itsOwn.includes(word.replace(/'s$/, '')))) return undoOrder({ ...ask, unclear: undefined, beside: undefined }, said)
    if (ask.order.by === 'number' && /^[\p{L}'.-]+ [\p{L}'.-]+$/u.test(beside)) {
      const other: OrderNamed = { by: 'customer', name: beside }
      const theirs = ordersNamed(other)
      if (theirs.length) return undoOrder({ ...ask, order: other, unclear: undefined, beside: undefined }, `${verb} ${ask.amount ? `$${ask.amount} on ` : ''}an order from ${beside}`)
    }
    if (!refund && ask.unclear && orders.length === 1) {
      const all = { label: `Cancel order ${orders[0]!.orderNumber}`, value: `Cancel order ${orders[0]!.orderNumber}`, icon: 'x' }
      return say(`I can only cancel a whole order, not ${ask.unclear === 'part of it' ? 'part of it' : `“${ask.unclear}”`}. For part of order ${orders[0]!.orderNumber}, refund an amount instead.`, { quickReplies: [all, { label: 'Refund an amount', value: `Refund part of order ${orders[0]!.orderNumber}`, icon: 'undo-2' }] })
    }
    // Orders that were sent free have no shipping to give back.
    const paidShipping = (order: Order) => !refund || ask.part !== 'shipping' || parseFloat(order.shipping) > 0
    const possible = orders.filter((order) => (refund ? refundState(order) : commerce.cancelStateOf(order)).allowed && (orders.length === 1 || paidShipping(order)))
    if (orders.length > 1 && possible.length > 1) return severalOrders(possible, `${whichOf(possible, ask.order, verb)}${ask.unclear ? ` I refund an amount, not single items: you set it on the order’s page.` : ''}`, act, ask.order.by === 'customer' ? ask.order.name : undefined)
    const order = possible[0] ?? orders[0]!
    const state = refund ? refundState(order) : commerce.cancelStateOf(order)
    if (!state.allowed) {
      const why = state.reason.replace(/^./, (c) => c.toLowerCase())
      return show(`Order ${order.orderNumber} can’t be ${refund ? 'refunded' : 'cancelled'}: ${why}.`, orderCard(order, { label: 'Open order', does: 'open', act: { kind: 'open-order', orderId: order.id } }), { about: about(order) })
    }
    const left = leftToRefund(order)
    const amount = amountOf(order)
    // Something of the request is not understood: how much is asked, and never taken to be the whole order.
    if (refund && ask.unclear) return askFor('amount', `refund order ${order.orderNumber}`, `${ask.unclear === 'partial' ? '' : `I can’t work out “${ask.unclear}” for order ${order.orderNumber}: I refund an amount, not single items. `}${ask.unclear === 'partial' ? `Of order ${order.orderNumber}, ` : ''}${money(left, order.currency)} can go back. How much should I refund?`, [{ label: 'All of it', value: 'All of it', icon: 'undo-2' }, { label: 'Half of it', value: 'Half of it', icon: 'undo-2' }])
    if (refund && ask.part === 'shipping' && !amount) return askFor('amount', `refund order ${order.orderNumber}`, `Order ${order.orderNumber} was sent free of charge, so there is no shipping to give back. How much should I refund instead?`)
    if (refund && amount && amount > left) return askFor('amount', `refund order ${order.orderNumber}`, `Order ${order.orderNumber} has ${money(left, order.currency)} left to refund, so ${money(amount, order.currency)} is too much. How much should it be?`)
    const card = orderCard(order, { label: refund ? 'Review the refund' : 'Review the cancellation', does: 'open', act: act(order) })
    const subject = `${about(order)} (${refund ? 'refund' : 'cancellation'})`
    if (!refund) return show(`I’ll open order ${order.orderNumber} from ${order.customer.name} at the cancellation. You check what it does and confirm it there.`, card, { about: subject })
    const back = money(amount ?? left, order.currency)
    card.figure = { value: back, note: back === card.total ? 'to give back' : `to give back of ${card.total}` }
    delete card.total
    delete card.rows
    return show(`I’ll open order ${order.orderNumber} from ${order.customer.name} with this refund filled in. You choose the reason and confirm it there.`, card, {
      speech: `I’ll open order ${order.orderNumber} from ${order.customer.name} with a refund of ${back} filled in. You choose the reason and confirm it there.`,
      about: subject,
    })
  }

  // ── Products ───────────────────────────────────────────────────────────────

  const productRow = (product: Product): JobItem => ({
    id: String(product.id),
    title: product.name,
    subtitle: '',
    statuses: [],
    picture: { productId: product.id },
    act: { kind: 'open-page', routeName: 'ProductEdit', params: { productId: String(product.id) } },
  })

  /**
   * What sold best in the last 30 days, counted as the workspace facts count it (src/composables/useDaVinciContext.ts):
   * the card under the advisor's answer. Null for an account or a person that has no orders or products to see.
   */
  function topSellers(): JobCardProps | null {
    if (!accounts.hasAnySubscription(['commerce', 'retail']) || !may('commerce.orders.view') || !may('commerce.products.view')) return null
    const today = startOfDay(new Date())
    const [from, to] = [isoDate(addDays(today, -29)), isoDate(today)]
    const items = productSales(records.orders.value.filter((order) => order.date.slice(0, 10) >= from && order.date.slice(0, 10) <= to)).flatMap(({ name, value }) => {
      const product = name === OTHER_PRODUCTS ? undefined : records.products.value.find((entry) => entry.name === name)
      return product ? [{ ...productRow(product), figure: money(value) }] : []
    })
    return items.length ? { title: 'Best sellers', subtitle: 'What they brought in, last 30 days', items, state: 'open' } : null
  }


  /** What is running low, the lowest first: the products the workspace facts count (src/composables/useDaVinciContext.ts). */
  function lowStock(): DvIntentResult {
    const low = lowOnStock(records.products.value).sort((a, b) => a.inventory - b.inventory)
    const button: JobCardProps['button'] = { label: 'Open Inventory', does: 'open', act: { kind: 'open-page', routeName: 'Inventory' } }
    if (!records.products.value.length) return say('There are no products in this account yet.')
    if (!low.length) return say('No product is running low right now.')
    const named = low.slice(0, SHOWN)
    const units = (count: number) => `${count} left`
    const list = named.map((product) => `${product.name} (${units(product.inventory)})`)
    const more = low.length > named.length ? ` and ${low.length - named.length} more` : ''
    const found = `${low.length} ${low.length === 1 ? 'product is' : 'products are'} running low.`
    const skus = 'Inventory counts every size and color on its own.'
    const out = records.products.value.filter((product) => product.status !== 'Archived' && product.inventory === 0).length
    const gone = out ? ` ${out} more ${out === 1 ? 'is' : 'are'} out of stock.` : ''
    return show(
      `${found}${gone} ${skus}`,
      {
        title: low.length > named.length ? `The lowest ${named.length}` : 'Lowest first',
        subtitle: `Low means under ${LOW_STOCK_THRESHOLD} units`,
        items: named.map((product) => ({ ...productRow(product), figure: units(product.inventory) })),
        button,
        state: 'open',
      },
      { speech: `${found} The lowest: ${list.join(', ')}${more}.${gone} ${skus}` },
    )
  }

  // ── Marking as shipped ─────────────────────────────────────────────────────

  const jobCardsOf = (message: { componentData?: ChatComponent[] }): JobCardProps[] =>
    (message.componentData ?? []).flatMap((part) => (part.type === 'intentCards' ? (part.props as IntentCardsProps).cards ?? [] : [])).flatMap((card) => (card.type === 'job' ? [card.props] : []))
  /** The card a short message can be about: the last one with a button to confirm or to undo, while nothing else was talked about since. */
  function cardAbove(): { card: JobCardProps; about?: string } | null {
    const answers = [...copilot.messages].reverse().filter((message) => message.role === 'assistant')
    // One answer in plain words in between ("I can't see the weather") leaves the card where it is, unless it asks something.
    const from = answers[0] && !answers[0].about && !answers[0].componentData?.length && !/\?\s*$/.test(answers[0].text) ? 1 : 0
    const about = answers[from]?.about
    if (!about) return null
    for (const message of answers.slice(from)) {
      if (message.about !== about) return null
      const [card] = jobCardsOf(message)
      if (card) return card.button?.does === 'confirm' ? { card, about } : null
    }
    return null
  }
  /** A newer card for the same orders is the one that counts: the older ones can't be pressed any more. */
  function closeOlder(is: (act: JobAct) => boolean): void {
    for (const card of copilot.messages.flatMap(jobCardsOf)) if (card.state === 'open' && card.button?.does === 'confirm' && is(card.button.act)) card.state = 'closed'
  }
  function replaceOlder(orders: Order[]): void {
    const ids = new Set(orders.map(({ id }) => id))
    closeOlder((act) => act.kind === 'ship-orders' && act.orders.some(({ orderId }) => ids.has(orderId)))
  }

  // ── Products, stock and draft orders ───────────────────────────────────────

  const tools: JobTools = { accountId, records, may, say, show, waitFor: (slot, said, asked, of = []) => holdFor(slot, said, asked, of.join('|')), closeOlder }
  const goods = useDaVinciGoods(tools)
  const drafts = useDaVinciDrafts(tools, goods)
  const people = useDaVinciContacts(tools)
  const campaigns = useDaVinciCampaigns(tools, people.lookUp)
  const tickets = useDaVinciTickets(tools)
  const business = useDaVinciBusiness(tools)

  /** "Yes", "cancel that", "undo it", said under a card: what to press, or that it is dropped. Null when it is about something else. */
  function answerAtCard(text: string): (() => DvIntentResult) | null {
    const kind = kindNamed(text)
    const named = kind ? copilot.messages.flatMap(jobCardsOf).reverse().find((card) => isOfKind(card, kind) && (card.state === 'open' || !!card.undo)) : undefined
    const above = named ? { card: named, about: cardAbove()?.about } : cardAbove()
    const said = above && saidToCard(text, above.card)
    if (!above || !said) return null
    const { card, about } = above
    return () => {
      if (said === 'undo') return say('Press Undo on the card to take it back.', { about })
      if (said === 'press') return say(`Press ${card.button!.label} on the card. Nothing changes until you do.`, { about })
      card.state = 'closed'
      return say('OK. Nothing was changed.')
    }
  }

  /** The orders of the answer before, in the order it listed them; else, for "it", the one whose page is open. */
  function shownOrders(one: boolean): Order[] {
    const last = [...copilot.messages].reverse().find((message) => message.role === 'assistant')
    const cards = (last?.componentData ?? []).flatMap((part) => (part.type === 'intentCards' ? (part.props as IntentCardsProps).cards ?? [] : []))
    const acts = cards.flatMap((card) => (card.type === 'job' ? [...(card.props.items ?? []).map(({ act }) => act), ...(card.props.items?.length ? [] : [card.props.button?.act])] : []))
    const ids = acts.flatMap((act) => (act?.kind === 'open-order' ? [act.orderId] : act?.kind === 'ship-orders' ? act.orders.map(({ orderId }) => orderId) : []))
    const route = router.currentRoute.value
    const wanted = ids.length ? ids : one && route.name === 'OrderDetail' ? [Number(route.params.orderId)] : []
    return wanted.flatMap((id) => records.orders.value.find((order) => order.id === id) ?? [])
  }

  const ALL_TO_SHIP: JobCardProps['button'] = { label: 'Open orders to ship', does: 'open', act: { kind: 'open-page', routeName: 'SalesOrders', query: { show: 'to-ship' } } }

  /** Whether each word of a name is one of this customer's, or it is their address. */
  const isCalled = ({ customer }: Order, said: string): boolean => {
    const words = (text: string) => text.toLowerCase().split(/[^\p{L}\p{N}'-]+/u).filter(Boolean)
    return customer.email.toLowerCase() === said.toLowerCase() || words(said).every((word) => words(customer.name).includes(word))
  }

  const isOnHold = (order: Order) => orderStatusOf(order) === 'On Hold'
  const isUnpaid = (order: Order) => ['Pending', 'Requires Action', 'Not Paid', 'Authorized'].includes(order.paymentStatus)
  const isDisputed = (order: Order) => order.paymentStatus === 'Disputed'
  const isUnapproved = (order: Order) => order.fulfillmentStatus === 'Unapproved'
  /** Beside an order that is still to ship: only what is a reason to look again. */
  const worthALook = (order: Order): JobItem['statuses'] => (isOnHold(order) ? [{ status: 'On Hold', type: 'order' }] : isUnapproved(order) ? [{ status: 'Unapproved', type: 'fulfillment' }] : isUnpaid(order) || isDisputed(order) ? [{ status: order.paymentStatus, type: 'payment' }] : [])

  /** A reason as a sentence of its own: "it is cancelled", "it has already shipped". */
  const whyNot = (reason: string): string => ({ cancelled: 'it is cancelled', refunded: 'it is refunded', 'already shipped': 'it has already shipped', 'return requested': 'a return was requested', 'sold in store': 'it was sold in store' })[reason.toLowerCase()] ?? reason.toLowerCase()

  const tooMany = (howMany: string) => show(
    `${howMany}. I mark up to ${SHIPPED_AT_ONCE} at a time, so that you can check each one. For more, tick them in Sales Orders.`,
    { title: 'Sales Orders', subtitle: 'Opens on the orders to ship', button: ALL_TO_SHIP, state: 'open' },
  )

  function shipOrders(ask: Extract<JobAsk, { job: 'ship-orders' }>, said: string): DvIntentResult {
    if (!may('commerce.fulfillment.manage')) return say('Your role can’t mark orders as shipped. Someone who manages fulfillment can do it in Sales Orders.')
    const which = (reply: string) => askFor('order', said, reply)
    /** The same request for these orders: nothing that was said about the parcel is lost on the way. */
    const again = (numbers: string[], { carrier = ask.carrier ?? ask.noCarrier, tracking = ask.tracking }: { carrier?: string | null; tracking?: string | null } = {}) =>
      `Mark ${numbers.length ? `order${numbers.length > 1 ? 's' : ''} ${numbers.join(', ')}` : 'an order'} as shipped${carrier ? ` with ${carrier}` : ''}${tracking ? `, tracking ${tracking}` : ''}`
    /** The same for a question: a second request waits until it is answered. */
    const later = (request: string) => [request, ...(ask.also ?? [])].join(' and ')
    const chip = (number: string) => ({ label: `Mark ${number} as shipped`, value: again([number]), icon: 'truck' })
    const named = ask.orders
    const isLeftOut = (order: Order) => !!ask.except?.includes(order.orderNumber.replace('#', ''))
    const toShip = () => records.orders.value.filter((order) => commerce.isToSend(order) && !isLeftOut(order))
    if (ask.unclear) {
      const whole = ask.whole ? [chip(ask.whole)] : undefined
      if (ask.unclear === UNCLEAR.part) return say('I only mark a whole order as shipped, not part of it.', { quickReplies: whole })
      if (ask.unclear === UNCLEAR.carriers) return say('I use one carrier at a time. Tell me the orders of one carrier first, and then the others.')
      if (ask.unclear === UNCLEAR.trackings) return say('I heard two tracking numbers. Tell me one order and its tracking number at a time.')
      if (ask.unclear === UNCLEAR.span) return say(`Give me the first number of the span and then the last, for up to ${SHIPPED_AT_ONCE} orders at a time.`)
      const reply = `I can’t work out “${ask.unclear}”.`
      // "All eBay orders", "every paid order": the page has filters for these.
      if (named?.by === 'all') return show(`${reply} In Sales Orders you can filter the orders and tick the ones to mark.`, { title: 'Sales Orders', subtitle: 'Opens on the orders to ship', button: ALL_TO_SHIP, state: 'open' })
      return say(`${reply} I only mark whole orders as shipped, with a carrier and a tracking number.${named?.by === 'numbers' ? '' : ' Which orders do you mean? Give me their numbers.'}`, { quickReplies: whole })
    }
    if (named?.by === 'all' || (named?.by === 'numbers' && named.numbers.length > SHIPPED_AT_ONCE)) {
      const count = named.by === 'all' ? toShip().length : named.numbers.length
      if (!count) return say('No order is waiting to ship.')
      if (count > SHIPPED_AT_ONCE) return tooMany(named.by === 'all' ? `${count.toLocaleString('en-US')} orders are waiting to ship` : `That is ${count} orders`)
    }

    // ── Which orders ──
    let orders: Order[] = []
    let missing: string[] = []
    if (!named) return which('Which orders should I mark as shipped? Give me their numbers, or the customer’s name.')
    if (named.by === 'all') orders = toShip()
    if (named.by === 'latest') {
      // "The last one" of a list is the one at its foot, or the newest: asked about. "The newest one" is of the list too.
      const shown = named.one ? shownOrders(false) : []
      if (named.one === 'last' && shown.length > 1) return which(`The newest of them, or the one at the end of the list? Give me its number.`)
      orders = shown.length ? newestFirst(shown).slice(0, 1) : ordersNamed({ by: 'latest' })
    }
    if (named.by === 'numbers') {
      // "FF-0001" is what the Fulfillment page calls it.
      const ofQueue = (number: string) => records.orders.value.find(({ id }) => id === commerce.fulfillments.find((item) => fulfillmentNumber(item.id) === number)?.orderId)
      const found = named.numbers.map((number) => ({ number, order: /^FF-/.test(number) ? ofQueue(number) : ordersNamed({ by: 'number', number })[0] }))
      orders = found.flatMap(({ order }) => order ?? [])
      missing = found.filter(({ order }) => !order).map(({ number }) => number)
      if (!orders.length) return say(missing.length === 1 ? notFound({ by: 'number', number: missing[0]! }) : `I can’t find any of these orders: ${missing.join(', ')}.`)
    }
    if (named.by === 'shown') {
      const shown = shownOrders(!!named.one)
      if (!shown.length) return which('Which orders should I mark as shipped? Give me their numbers. I can’t see which rows are ticked on a page.')
      if (named.count && named.count !== shown.length) return which(`I showed ${shown.length} ${shown.length === 1 ? 'order' : 'orders'}. Which ${named.count} do you mean? Give me their numbers.`)
      if (named.one && shown.length > 1) return which(`I showed ${shown.length} orders. Which one do you mean? Give me its number.`)
      if (named.nth && !shown[named.nth - 1]) return which(`I showed ${shown.length} ${shown.length === 1 ? 'order' : 'orders'}. Which one do you mean? Give me its number.`)
      orders = named.nth ? [shown[named.nth - 1]!] : named.first ? shown.slice(0, named.first) : shown
    }
    if (named.by === 'customer') {
      const theirs = ordersNamed({ by: 'customer', name: named.name, ...(named.latest ? { latest: true } : {}) })
      if (!theirs.length) return findOrder({ by: 'customer', name: named.name })
      const waiting = theirs.filter((order) => commerce.isToSend(order) && !isLeftOut(order))
      const peopleIn = (list: Order[]) => new Set(list.map(({ customer }) => customer.email)).size
      if (!waiting.length) {
        const [only, ...rest] = theirs
        if (!rest.length) return say(`Order ${only!.orderNumber} from ${only!.customer.name} can’t be marked as shipped: ${only!.pos ? whyNot('Sold in store') : whyNot(commerce.fulfillStateOf(only!).reason)}.`)
        return say(peopleIn(theirs) > 1 ? `No customer called ${calledAs(theirs, named.name)} has an order waiting to ship.` : `${only!.customer.name} has no order waiting to ship.`)
      }
      const people = peopleIn(waiting)
      if (waiting.length > 1 && (people > 1 || !named.all)) {
        const lead = `${people > 1 ? `${people} customers called ${calledAs(waiting, named.name)} have` : `${waiting[0]!.customer.name} has`} ${waiting.length} orders waiting to ship.${waiting.length > SHOWN ? ` Here are the latest ${SHOWN}.` : ''}`
        const list = severalOrders(waiting, `${lead} Which one is it?`, ({ id }) => ({ kind: 'open-order', orderId: id }), named.name)
        const each = waiting.slice(0, SHOWN).map(({ orderNumber, customer, date }) => `${orderNumber} ${people > 1 ? `for ${customer.name}` : `from ${shortDate(parseLocalDateKey(date))}`}`)
        return waitFor('order', later(again([])), { ...list, speech: `${lead} They are ${each.slice(0, -1).join(', ')} and ${each[each.length - 1]}. Which one is it?`, quickReplies: waiting.slice(0, SHOWN).map(({ orderNumber }) => chip(orderNumber)) }, waiting)
      }
      if (waiting.length > SHIPPED_AT_ONCE) return tooMany(`${waiting[0]!.customer.name} has ${waiting.length} orders waiting to ship`)
      orders = waiting
    }
    // "Olivia Murphy's order 128874", when it is Henry's: one of the two is a slip.
    const one = ask.whose ? orders.find((order) => !isCalled(order, ask.whose!)) : undefined
    if (one) {
      return say(`Order ${one.orderNumber} is from ${one.customer.name}, and you said “${ask.whose}”. Which order do you mean?`, {
        quickReplies: [chip(one.orderNumber)],
      })
    }
    orders = [...new Set(orders)].filter((order) => !isLeftOut(order))
    if (!orders.length) return which('That leaves no order to mark as shipped. Which ones do you mean? Give me their numbers.')

    // ── What can go, and how ──
    const stateOf = (order: Order) => (order.pos ? { allowed: false, reason: 'Sold in store' } : commerce.fulfillStateOf(order))
    const { allowed, skipped } = splitByState(orders, stateOf, ({ orderNumber }) => orderNumber)
    const notThere = missing.length ? ` I can’t find ${missing.length === 1 ? 'an order' : 'orders'} ${missing.join(', ')}.` : ''
    const [first] = allowed
    if (!first) {
      return orders.length === 1
        ? show(`Order ${orders[0]!.orderNumber} can’t be marked as shipped: ${whyNot(skipped[0]!.reason)}.${notThere}`, orderCard(orders[0]!, { label: 'Open order', does: 'open', act: { kind: 'open-order', orderId: orders[0]!.id } }), { about: about(orders[0]!) })
        : say(`None of these orders can be marked as shipped. ${skippedText(skipped)}${notThere}`)
    }
    // Asked for again, or with one thing more ("tracking 1Z999AA1"): what the waiting card already holds stays.
    const above = cardAbove()
    const act = above?.card.state === 'open' ? above.card.button?.act : undefined
    const held = new Map(act?.kind === 'ship-orders' ? act.orders.map(({ orderId, parcel }) => [orderId, parcel]) : [])
    const goesTo = (order: Order) => order.shippingAddress?.country ?? order.country
    const elsewhere = ask.carrier && !allowed.every((order) => carriersFor(goesTo(order)).includes(ask.carrier!)) ? ask.carrier : undefined
    const unknown = ask.noCarrier ?? elsewhere
    const numbers = allowed.map(({ orderNumber }) => orderNumber)
    if (unknown) {
      const offered = carriersFor(goesTo((elsewhere && allowed.find((order) => !carriersFor(goesTo(order)).includes(elsewhere))) || first)).slice(0, SHOWN)
      return askFor('carrier', later(again(numbers, { carrier: null })), `${elsewhere ? `${elsewhere} doesn’t deliver there` : `I don’t have ${unknown} as a carrier`}. For ${allowed.length > 1 ? 'these orders' : `order ${first.orderNumber}`} I can use ${offered.slice(0, -1).join(', ')} or ${offered[offered.length - 1]}.`,
        offered.map((carrier) => ({ label: carrier, value: again(numbers, { carrier }), icon: 'truck' })))
    }
    if (ask.tracking && allowed.length > 1) {
      const list = severalOrders(allowed, `A tracking number belongs to one parcel. Which order is ${ask.tracking} for?`, ({ id }) => ({ kind: 'open-order', orderId: id }))
      const before = new Set(allowed.map(({ id }) => held.get(id)?.carrier))
      const carrier = ask.carrier ?? (before.size === 1 ? [...before][0] : undefined)
      return waitFor('tracking', later(again([], { carrier })), { ...list, about: `Orders ${numbers.join(', ')} (shipping)`, speech: `A tracking number belongs to one parcel. Which order is the one ending in ${ask.tracking.slice(-4)} for?`, quickReplies: allowed.slice(0, SHOWN).map(({ orderNumber }) => ({ label: orderNumber, value: again([orderNumber], { carrier }), icon: 'truck' })) }, allowed)
    }
    const parcels = allowed.map((order) => {
      const label = commerce.shownFulfillmentOf(order).tracking
      // A parcel that has its label leaves with it, whatever is said now.
      const before = held.get(order.id)
      const carrier = label?.courier ?? ask.carrier ?? before?.carrier ?? carriersFor(goesTo(order))[0]!
      const kept = before && before.trackingNumber !== suggestedTracking(before.carrier, order.id) ? before.trackingNumber : undefined
      const given = label?.number ?? ask.tracking ?? kept
      const parcel: Parcel = { carrier, service: 'Standard', trackingNumber: given ?? suggestedTracking(carrier, order.id) }
      return { order, parcel, sample: !given, kept: !!label && !!((ask.carrier && ask.carrier !== label.courier) || (ask.tracking && ask.tracking !== label.number)) }
    })
    const samples = parcels.filter(({ sample }) => sample).length
    const several = allowed.length > 1
    const names = (list: Order[]) => list.map(({ orderNumber }) => orderNumber).join(', ')
    /** "#128872 is on hold.", or of the one order "It is on hold." */
    const those = (is: (order: Order) => boolean, one: string, more: string): string[] => {
      const list = allowed.filter(is)
      return list.length ? [several ? `${names(list)} ${list.length === 1 ? one : more}.` : `It ${one}.`] : []
    }
    const notes = [
      ...(parcels[0]!.kept ? [several ? 'An order that has its label goes with that one.' : 'It already has that label.'] : []),
      ...those(isOnHold, 'is on hold', 'are on hold'),
      ...those(isUnapproved, 'waits for approval', 'wait for approval'),
      ...those(isUnpaid, 'is not paid yet', 'are not paid yet'),
      ...those(isDisputed, 'has a disputed payment', 'have a disputed payment'),
      ...(skipped.length ? [skippedText(skipped)] : []),
      ...(notThere ? [notThere.trim()] : []),
      ...(ask.except?.length ? [`Not marked: ${ask.except.map((number) => `#${number}`).join(', ')}.`] : []),
    ].join(' ')
    replaceOlder(allowed)
    const button: JobCardProps['button'] = {
      label: several ? `Mark ${allowed.length} as shipped` : 'Mark as shipped',
      does: 'confirm',
      act: { kind: 'ship-orders', orders: parcels.map(({ order, parcel }) => ({ orderId: order.id, number: order.orderNumber, parcel })) },
    }
    const check = `${notes ? `${notes} ` : ''}Check ${several ? 'them' : 'it'}, then press ${button.label}.`
    if (!several) {
      const { parcel, sample } = parcels[0]!
      const card = orderCard(first, button)
      card.rows = [{ label: 'Carrier', value: parcel.carrier }, { label: 'Tracking', value: `${parcel.trackingNumber}${sample ? ' (sample)' : ''}` }]
      const goes = `Order ${first.orderNumber} from ${first.customer.name} goes with ${parcel.carrier}`
      const real = sample ? ` For a real tracking number, say “with ${parcel.carrier}, tracking” and the number.` : ''
      return show(`${goes}${sample ? ' and a sample tracking number' : `, tracking ${parcel.trackingNumber}`}. ${check}${real}`, card, {
        speech: `${goes} and ${sample ? 'a sample tracking number' : `a tracking number ending in ${parcel.trackingNumber.slice(-4)}`}. ${check}`,
        about: `${about(first)} (shipping)`,
      })
    }
    const how = samples === allowed.length ? `, each with ${new Set(parcels.map(({ parcel }) => parcel.carrier)).size === 1 && ask.carrier ? ask.carrier : 'its country’s usual carrier'} and a sample tracking number` : ''
    const some = samples && !how ? ` ${samples} of them ${samples === 1 ? 'has' : 'have'} no label yet and ${samples === 1 ? 'gets' : 'get'} a sample tracking number.` : ''
    const ready = `I can mark ${allowed.length} orders as shipped${how}.${some}`
    const items: JobItem[] = parcels.map(({ order, parcel }) => ({
      id: String(order.id),
      title: `${order.orderNumber} · ${order.customer.name}`,
      subtitle: `${parcel.carrier} · ${parcel.trackingNumber}`,
      statuses: worthALook(order),
      ...(order.lineItems[0] ? { picture: pictureOf(order.lineItems[0]) } : {}),
      act: { kind: 'open-order', orderId: order.id },
    }))
    // Read back up to four; past that it is a minute of numbers, and the card has them.
    const who = allowed.length <= SHOWN ? allowed.map(({ orderNumber, customer }) => `${orderNumber} for ${customer.name}`) : []
    return show(`${ready} ${check}`, { title: `${allowed.length} orders to mark as shipped`, items, button, state: 'open' }, {
      speech: `${ready}${who.length ? ` They are ${who.slice(0, -1).join(', ')} and ${who[who.length - 1]}.` : ''} ${check}`,
      about: `Orders ${numbers.join(', ')} (shipping)`,
    })
  }

  // ── Coupons ────────────────────────────────────────────────────────────────

  const taken = (code: string) => commerce.promotions.some((promotion) => promotion.code?.toUpperCase() === code)
  /** "SAVE20", and "SAVE20B" when that one is in use. */
  function freeCode(base: string): string {
    if (!taken(base)) return base
    for (const letter of 'BCDEFGHJKLMNPQRSTUVWXYZ') if (!taken(base + letter)) return base + letter
    return `${base}${Date.now().toString(36).slice(-4).toUpperCase()}`
  }

  function newCoupon(ask: Extract<JobAsk, { job: 'new-coupon' }>, said: string): DvIntentResult {
    if (!may('commerce.products.edit')) return say('Your role can’t create coupons. Someone who manages the catalog can do it in Promotions.')
    const noShipping = ask.freeShipping && !ask.off ? 'A coupon here can’t give free shipping. It takes a percentage or an amount off the order. ' : ''
    if (!ask.off) return askFor('off', said, `${noShipping}How much should it take off? For example 20%, or $10.`, ['10%', '20%', '$10'].map((off) => ({ label: `${off} off`, value: `${off} off`, icon: 'badge-percent' })))
    const { type, value } = ask.off
    if (type === 'Percentage' ? value < 1 || value > 100 : value <= 0) return askFor('off', said, type === 'Percentage' ? `${value}% is not a discount I can set. Give me a number from 1 to 100.` : '$0 is not a discount I can set. Give me an amount above $0.')
    if (ask.unread) return askFor('dates', said, `I can’t tell which day “${ask.unread}” is. Give me a date, such as “until December 31”.`)
    if (ask.ends && ask.ends < ask.starts) return askFor('dates', said, `It would end on ${day(ask.ends)}, before it starts on ${day(ask.starts)}. Which dates do you want?`)
    const off = type === 'Percentage' ? `${value}% off` : `${money(value)} off`
    const code = ask.code ?? freeCode(`SAVE${String(value).replace('.', '')}`)
    // What was asked for that a coupon here has no place for: said, or it would look as if it were set.
    const unused = [...ask.unused, ...(ask.freeShipping ? ['free shipping'] : [])]
    const leftOut = unused.length ? ` I left out ${unused.map((words) => `“${words}”`).join(' and ')}: a coupon made here works on every order.` : ''
    if (ask.code && taken(ask.code)) return askFor('code', said, `The code ${ask.code} is already in use. Which code should it be instead?`)
    // "Until December 20", said on the 24th: a day that has passed is next year's, and that is said.
    const passed = ask.ends && !/\b(?:20\d\d|years?)\b/i.test(said) && (parseLocalDateKey(ask.ends).getTime() - Date.now()) / 86_400_000 > 300
    const nextYears = passed ? ` That day has passed this year, so it ends on ${day(ask.ends!)}.` : ''
    // Offered where coupons are used at a checkout of the shop's own.
    const channels = records.own.value ? useSalesChannelsStore().webStoreChannels(accountId()).map((channel) => channel.name) : ['Online Store']
    const input: PromotionInput = {
      title: `${off}${ask.ends ? ` until ${ask.ends.slice(0, 4) === isoDate(new Date()).slice(0, 4) ? shortDate(parseLocalDateKey(ask.ends)) : day(ask.ends)}` : ''}`,
      method: 'Order', mechanism: 'Code', code, discountType: type, value,
      salesChannels: channels, startDate: ask.starts, endDate: ask.ends ?? undefined, status: 'Active', limit: ask.limit,
    }
    const check = `Check it, then press Create coupon. It is active ${ask.starts > isoDate(new Date()) ? `from ${day(ask.starts)}` : 'as soon as you do'}.`
    return show(
      `Here is the coupon.${leftOut}${nextYears} ${check}`,
      {
        title: input.title,
        coupon: {
          off,
          of: 'the whole order',
          code,
          runs: ask.ends ? `${day(ask.starts)} to ${day(ask.ends)}` : `From ${day(ask.starts)}, no end date`,
          where: channels.join(', '),
          uses: ask.limit ? `${ask.limit.toLocaleString('en-US')} ${ask.limit === 1 ? 'use' : 'uses'} in all` : 'No limit on uses',
        },
        button: { label: 'Create coupon', does: 'confirm', act: { kind: 'new-coupon', input } },
        state: 'open',
      },
      { speech: `Here is the coupon: ${off} the whole order with the code ${code}.${leftOut} ${check}`, about: `Coupon ${code}` },
    )
  }

  // ── Preparing and doing ────────────────────────────────────────────────────

  /** The answer to a request for a job: its card, the question it still needs answered, or why it can't be done. */
  function prepare(ask: Exclude<JobAsk, { job: 'today' }>, said: string): DvIntentResult {
    const answer = prepareOne(ask, said)
    if (!('also' in ask) || !ask.also?.length) return answer
    const line = `I take these one at a time. Next: “${ask.also[0]}”.`
    return {
      ...answer,
      reply: `${answer.reply} ${line}`,
      speech: `${answer.speech ?? answer.reply} ${line}`,
      quickReplies: answer.pending ? answer.quickReplies : ask.also.map((request) => ({ label: request.replace(/^./, (c) => c.toUpperCase()), value: request, icon: 'corner-down-right' })),
    }
  }

  function prepareOne(ask: Exclude<JobAsk, { job: 'today' }>, said: string): DvIntentResult {
    if (isGoods(ask)) return prepareGoods(ask)
    if (isMarketing(ask)) return prepareMarketing(ask)
    if (isTicketAsk(ask)) return tickets.prepare(ask)
    if (isBusinessAsk(ask)) return business.prepare(ask)
    switch (ask.job) {
      case 'ship-orders': return may('commerce.orders.view') ? shipOrders(ask, said) : say('Your role can’t see orders.')
      case 'find-order': return may('commerce.orders.view') ? findOrder(ask.order) : say('Your role can’t see orders.')
      case 'refund-order':
      case 'cancel-order': return undoOrder(ask, said)
      case 'new-coupon': return newCoupon(ask, said)
      case 'low-stock': return may('commerce.products.view') ? lowStock() : say('Your role can’t see products.')
    }
  }

  function prepareGoods(ask: GoodsAsk): DvIntentResult {
    if (ask.job === 'new-draft') return may('commerce.orders.view') ? drafts.prepare(ask) : say('Your role can’t see orders.')
    return may('commerce.products.view') ? goods.prepare(ask) : say('Your role can’t see products.')
  }

  function prepareMarketing(ask: MarketingAsk): DvIntentResult {
    if (ask.job === 'new-text') return campaigns.draftText(ask, people.shownBefore())
    if (ask.job === 'tag-contacts' || ask.job === 'export-contacts') return may('marketing.audience.view') ? people.prepare(ask) : say('Your role can’t see contacts.')
    return campaigns.prepare(ask)
  }
  /** Whether a request read as "maybe" is about something here: a product, a journey, a campaign or a segment called that. */
  function fits(ask: GoodsAsk | MarketingAsk | TicketAsk | BusinessAsk): boolean {
    if (isBusinessAsk(ask)) return business.fits(ask)
    if (isTicketAsk(ask)) return tickets.fits(ask)
    if (!isMarketing(ask)) return goods.fits(ask)
    if (ask.job === 'new-text') return !!ask.audience && campaigns.isAudience(ask.audience)
    return ask.job === 'tag-contacts' || ask.job === 'export-contacts' ? people.fits(ask) : campaigns.fits(ask)
  }

  function open(act: Extract<JobAct, { kind: 'open-order' | 'open-page' | 'open-invite' }>) {
    if (act.kind === 'open-invite') {
      rbac.inviteDraft = { emails: [...act.emails], roleIds: [...act.roleIds] }
      return { name: 'SettingsUsersPermissions', params: { accountId: accountId() } }
    }
    if (act.kind === 'open-page') return { name: act.routeName, params: { accountId: accountId(), ...act.params }, query: act.query ?? {} }
    const query = act.start ? { start: act.start, ...(act.amount ? { amount: String(act.amount) } : {}) } : {}
    return { name: 'OrderDetail', params: { accountId: accountId(), orderId: String(act.orderId) }, query }
  }

  /** Marks each order of the card shipped, with the parcel it shows. One that has changed since is left alone and named. */
  function ship(card: JobCardProps, orders: Extract<JobAct, { kind: 'ship-orders' }>['orders']): DaVinciToastInput | null {
    if (!may('commerce.fulfillment.manage')) return { tone: 'warning', title: 'Your role can’t mark orders as shipped', sub: 'Nothing was changed.' }
    const by = ['Da Vinci', rbac.currentUser?.name].filter(Boolean).join(' for ')
    const left: SkippedOrder[] = []
    const done = orders.filter(({ orderId, number, parcel }) => {
      const order = commerce.getOrderById(orderId)
      const label = order && commerce.shownFulfillmentOf(order).tracking
      const state = !order ? { allowed: false, reason: 'No longer there' }
        // A label made since the card was: the parcel would leave with that one, and not as the card says.
        : label && label.number !== parcel.trackingNumber && commerce.isToSend(order) ? { allowed: false, reason: `Has a ${label.courier ?? 'new'} label now` }
          : commerce.fulfillStateOf(order)
      const sent = state.allowed && commerce.markOrderFulfilled(orderId, parcel, by)
      if (!sent) left.push({ name: number, reason: state.reason || 'Could not be sent' })
      return sent
    })
    if (!done.length) {
      card.state = 'closed'
      return { tone: 'warning', title: 'Nothing was marked as shipped', sub: skippedText(left) }
    }
    const ids = new Set(done.map(({ orderId }) => String(orderId)))
    card.state = 'done'
    card.items?.forEach((item) => { if (ids.has(item.id)) item.statuses = [{ status: 'Shipped', type: 'fulfillment' }] })
    card.statuses = card.statuses?.map((entry) => (entry.type === 'fulfillment' ? { ...entry, status: 'Shipped' } : entry))
    card.result = [done.length === 1 ? `Marked as shipped with ${done[0]!.parcel.carrier}.` : `${done.length} orders are marked as shipped.`, skippedText(left)].filter(Boolean).join(' ')
    card.undo = { kind: 'ship-orders', day: isoDate(new Date()), orders: done.map(({ orderId, number, parcel }) => ({ orderId, number, tracking: commerce.shownFulfillmentOf(commerce.getOrderById(orderId)!).tracking?.number ?? parcel.trackingNumber })) }
    return null
  }

  /** The orders are to send again, as they were. */
  function takeBack(card: JobCardProps, orders: Array<{ orderId: number; number: string; tracking?: string }>): DaVinciToastInput | null {
    if (!may('commerce.fulfillment.manage')) return { tone: 'warning', title: 'Your role can’t take a shipment back', sub: 'Nothing was changed.' }
    delete card.undo
    // One that is to send again already was taken back in another window.
    const stay = orders.filter(({ orderId, tracking }) => {
      const order = commerce.getOrderById(orderId)
      // Shipped again since, in another parcel: that shipment is not this card's.
      const now = order && commerce.shownFulfillmentOf(order).tracking?.number
      if (tracking && now && now !== tracking && !commerce.isToSend(order)) return true
      return !commerce.takeBackShipment(orderId) && !(order && commerce.isToSend(order))
    })
    const back = orders.length - stay.length
    if (!back) return { tone: 'warning', title: orders.length === 1 ? `Order ${orders[0]!.number} stays shipped` : 'These orders stay shipped', sub: 'Something else has happened to it since. Open the order to see what.' }
    card.state = 'undone'
    const stays = new Set(stay.map(({ orderId }) => String(orderId)))
    card.items?.forEach((item) => { const order = commerce.getOrderById(Number(item.id)); if (order && !stays.has(item.id)) item.statuses = worthALook(order) })
    const order = commerce.getOrderById(orders[0]!.orderId)
    card.statuses = card.statuses?.map((entry) => (entry.type === 'fulfillment' && order ? { ...entry, status: commerce.shownFulfillmentOf(order).status } : entry))
    card.result = [back === 1 ? 'Taken back: the order is waiting to ship again.' : `Taken back: ${back} orders are waiting to ship again.`, stay.length ? `${stay.map(({ number }) => number).join(', ')} ${stay.length === 1 ? 'stays' : 'stay'} shipped.` : ''].filter(Boolean).join(' ')
    return null
  }

  /** Does what the card says, once. The card keeps the outcome, so it reads as done on every surface and after a reload. */
  function confirm(card: JobCardProps): DaVinciToastInput | null {
    const act = card.button?.act
    if (card.state === 'open' && act?.kind === 'ship-orders') return ship(card, act.orders)
    if (card.state === 'open' && act?.kind === 'new-draft') return drafts.confirm(card, act)
    if (card.state === 'open' && act?.kind === 'pause-campaigns') return campaigns.confirmPause(card, act.of)
    if (card.state === 'open' && act?.kind === 'new-text') return campaigns.confirmText(card, act)
    if (card.state === 'open' && (act?.kind === 'tag-contacts' || act?.kind === 'export-contacts')) return people.confirm(card, act)
    if (card.state === 'open' && act?.kind === 'change-tickets') return tickets.confirmChange(card, act)
    if (card.state === 'open' && act?.kind === 'change-subscription') return business.confirm(card, act)
    if (card.state === 'open' && act?.kind === 'ticket-reply') return tickets.confirmReply(card, act)
    if (card.state === 'open' && act && act.kind !== 'new-coupon') return goods.confirm(card, act)
    if (card.state !== 'open' || act?.kind !== 'new-coupon') return null
    // The card can be older than the role.
    if (!may('commerce.products.edit')) return { tone: 'warning', title: 'Your role can’t create coupons', sub: 'Nothing was created.' }
    if (act.input.code && taken(act.input.code)) {
      card.state = 'closed'
      return { tone: 'warning', title: `The code ${act.input.code} is in use by now`, sub: 'Nothing was created. Ask for the coupon again.' }
    }
    const promotion = commerce.createPromotion(act.input)
    card.state = 'done'
    card.statuses = [{ status: act.input.startDate > isoDate(new Date()) ? 'Scheduled' : 'Active', type: 'coupon' }]
const { startDate, endDate } = act.input
    const span = [startDate > isoDate(new Date()) ? `from ${day(startDate)}` : null, endDate ? `until ${day(endDate)}` : null].filter(Boolean).join(' ')
    card.result = `Shoppers can use it ${span || 'now'}.`
    card.undo = { kind: 'new-coupon', promotionId: promotion.id }
    return null
  }

  function undo(card: JobCardProps): DaVinciToastInput | null {
    if (card.state !== 'done' || !card.undo) return null
    if (card.undo.kind === 'ship-orders') return takeBack(card, card.undo.orders)
    const act = card.button?.act
    if (act?.kind === 'new-draft') return drafts.undo(card, act)
    if (act?.kind === 'pause-campaigns') return campaigns.undoPause(card, act.of)
    if (act?.kind === 'new-text') return campaigns.undoText(card, act)
    if (act?.kind === 'tag-contacts') return people.undo(card, act)
    if (act?.kind === 'change-tickets') return tickets.undoChange(card, act)
    if (act?.kind === 'change-subscription') return business.undo(card, act)
    if (act?.kind === 'ticket-reply') return tickets.undoReply(card, act)
    if (act && card.undo.kind !== 'new-coupon') return goods.undo(card, act)
    if (card.undo.kind !== 'new-coupon') return null
    const { promotionId } = card.undo
    const promotion = commerce.promotions.find(({ id }) => id === promotionId)
    delete card.undo
    if (promotion?.usage) return { tone: 'warning', title: 'The coupon has been used', sub: 'It stays. Switch it off in Promotions.' }
    // The number can have gone to another coupon since: only the one this card made is taken back.
    const code = card.button?.act.kind === 'new-coupon' ? card.button.act.input.code : undefined
    if (!promotion || promotion.code !== code) {
      card.state = 'undone'
      card.result = 'The coupon was already removed.'
      return null
    }
    commerce.deletePromotion(promotionId)
    card.state = 'undone'
    delete card.statuses
    card.result = 'The coupon was removed.'
    return null
  }

  return { prepare, fits, isMisread: goods.isMisreadAsk, isProduct: goods.isProduct, isWaiting: campaigns.waits, withNames: goods.withNames, inOwnWords: goods.inOwnWords, topSellers, open, confirm, undo, answerAtCard }
}
