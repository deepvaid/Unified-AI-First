import router from '@/router'
import type { DvIntentResult } from '@/composables/useDaVinciIntents'
import type { DaVinciToastInput } from '@/composables/useDaVinciToasts'
import type { JobAsk, OrderNamed } from '@/davinci/jobs/ask'
import type { JobAct, JobCardProps, JobItem, JobPicture } from '@/davinci/jobs/card'
import { leftToRefund, orderStatusOf, refundState } from '@/commerce/orderRules'
import { LOW_STOCK_THRESHOLD, lowOnStock } from '@/davinci/today'
import { useAccountsStore } from '@/stores/useAccounts'
import { useCommerceStore, type Order, type Product, type PromotionInput } from '@/stores/useCommerce'
import { useCopilotStore } from '@/stores/useCopilot'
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

export function useDaVinciJobs() {
  const accounts = useAccountsStore()
  const commerce = useCommerceStore()
  const copilot = useCopilotStore()
  const rbac = useRbacStore()
  const accountId = () => String(router.currentRoute.value.params.accountId ?? '')
  const may = (permission: string) => rbac.effectivePermissions(rbac.currentUserId).has(permission)

  const say = (reply: string, rest: Partial<DvIntentResult> = {}): DvIntentResult => ({ intent: 'job', reply, speech: reply, cards: [], pending: null, ...rest })
  const show = (reply: string, card: JobCardProps, rest: Partial<DvIntentResult> = {}): DvIntentResult => say(reply, { cards: [{ type: 'job', props: card }], ...rest })

  /** Asks for the one thing that is missing, and waits for it. */
  function askFor(slot: 'order' | 'off' | 'amount', said: string, reply: string, quickReplies?: DvIntentResult['quickReplies']): DvIntentResult {
    const pending = { intent: 'job' as const, slot, context: { said } }
    copilot.pendingSlot = pending
    return say(reply, { pending, quickReplies })
  }

  // ── Orders ─────────────────────────────────────────────────────────────────

  const newestFirst = (orders: Order[]) => [...orders].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id)
  const bare = (number: string) => number.toUpperCase().replace(/[^A-Z0-9]/g, '')

  function ordersNamed(named: OrderNamed): Order[] {
    if (named.by === 'latest') {
      const day = latestDay()
      return newestFirst(commerce.orders.filter((order) => order.date === day)).slice(0, 1)
    }
    if (named.by === 'number') {
      const wanted = bare(named.number)
      const exact = commerce.orders.filter((order) => bare(order.orderNumber) === wanted)
      // "1042" for POS-1042, but not for #31042: the digits must be the whole number.
      return exact.length || !/^\d+$/.test(wanted) ? exact : commerce.orders.filter((order) => bare(order.orderNumber).replace(/^[A-Z]+/, '') === wanted)
    }
    const words = named.name.toLowerCase().split(' ')
    const isThem = (order: Order) => {
      if (named.name.includes('@')) return order.customer.email.toLowerCase() === named.name.toLowerCase()
      const name = order.customer.name.toLowerCase().split(' ')
      return words.every((word) => name.includes(word))
    }
    const theirs = newestFirst(commerce.orders.filter(isThem))
    return named.latest ? theirs.slice(0, 1) : theirs
  }
  const latestDay = () => commerce.orders.reduce((latest, order) => (order.date > latest ? order.date : latest), '')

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
  const notFound = (named: OrderNamed): string =>
    named.by === 'number' ? `I can’t find an order ${named.number} in this account. Check the number, or give me the customer’s name.`
      : named.by === 'customer' ? `I can’t find an order from a customer called ${named.name}. Check the spelling, or give me the order number.`
        : 'There are no orders in this account yet.'

  function severalOrders(orders: Order[], reply: string, act: (order: Order) => JobAct): DvIntentResult {
    const shown = orders.slice(0, SHOWN)
    // Two customers of one name are told apart by their address: on each row, or once above rows that are all one person's.
    const { name, email } = shown[0]!.customer
    const one = shown.every(({ customer }) => customer.email === email)
    const items: JobItem[] = shown.map((order) => ({
      id: String(order.id),
      title: order.orderNumber,
      subtitle: [one ? null : order.customer.email, order.date.startsWith(`${new Date().getFullYear()}`) ? shortDate(parseLocalDateKey(order.date)) : day(order.date), itemsIn(order)].filter(Boolean).join(' · '),
      statuses: [{ status: orderStatusOf(order), type: 'order' }],
      figure: money(parseFloat(order.total), order.currency),
      // The address that tells people of one name apart needs the room.
      ...(one && order.lineItems[0] ? { picture: pictureOf(order.lineItems[0]) } : {}),
      act: act(order),
    }))
    return show(reply, { title: one ? name : 'Orders', ...(one ? { subtitle: email } : {}), items, state: 'open' })
  }

  function findOrder(named: OrderNamed): DvIntentResult {
    const orders = ordersNamed(named)
    const [order] = orders
    if (!order) return say(notFound(named))
    if (orders.length > 1) {
      const people = new Set(orders.map(({ customer }) => customer.email))
      const whose = named.by === 'customer' ? (people.size > 1 ? `${people.size} customers called ${named.name}` : order.customer.name) : ''
      const shown = orders.length > SHOWN ? ` Here are the latest ${SHOWN}.` : ''
      return severalOrders(orders, named.by === 'customer' ? `I found ${orders.length.toLocaleString('en-US')} orders from ${whose}.${shown}` : `${orders.length} orders have that number.`, ({ id }) => ({ kind: 'open-order', orderId: id }))
    }
    const shown = commerce.shownFulfillmentOf(order)
    const tracking = shown.tracking ? ` Tracking number ${shown.tracking.number}.` : ''
    const status = orderStatusOf(order).toLowerCase()
    const speech = `Order ${order.orderNumber} from ${order.customer.name} is ${status}: payment ${order.paymentStatus.toLowerCase()}, fulfillment ${shown.status.toLowerCase()}.${tracking}`
    return show(`Order ${order.orderNumber} is ${status}${commerce.isToSend(order) ? ' and has not shipped yet' : ''}.`, orderCard(order, { label: 'Open order', does: 'open', act: { kind: 'open-order', orderId: order.id } }), { speech, about: about(order) })
  }

  function undoOrder(ask: Extract<JobAsk, { job: 'refund-order' | 'cancel-order' }>, said: string): DvIntentResult {
    const refund = ask.job === 'refund-order'
    const verb = refund ? 'refund' : 'cancel'
    if (!may('commerce.orders.manage')) return say(`Your role can’t ${verb} orders. Someone who manages orders can do it on the order’s page.`)
    if (!ask.order) return askFor('order', said, `Which order should I ${verb}? Give me its number, or the customer’s name.`)
    const start = refund ? ('refund' as const) : ('cancel' as const)
    /** What was asked for of this order: an amount, a share of what is left, its shipping. Null is all of it. */
    const amountOf = (order: Order): number | null => {
      if (ask.amount || !ask.part) return ask.amount
      return ask.part === 'shipping' ? parseFloat(order.shipping) || 0 : Math.round(leftToRefund(order) * ask.part * 100) / 100
    }
    const act = (order: Order): JobAct => ({ kind: 'open-order', orderId: order.id, start, ...(amountOf(order) ? { amount: amountOf(order)! } : {}) })
    const orders = ordersNamed(ask.order)
    if (!orders.length) return say(notFound(ask.order))
    const possible = orders.filter((order) => (refund ? refundState(order) : commerce.cancelStateOf(order)).allowed)
    if (orders.length > 1 && possible.length > 1) return severalOrders(possible, `Which one should I ${verb}? These can still be ${refund ? 'refunded' : 'cancelled'}.`, act)
    const order = possible[0] ?? orders[0]!
    const state = refund ? refundState(order) : commerce.cancelStateOf(order)
    if (!state.allowed) {
      const why = state.reason.replace(/^./, (c) => c.toLowerCase())
      return show(`Order ${order.orderNumber} can’t be ${refund ? 'refunded' : 'cancelled'}: ${why}.`, orderCard(order, { label: 'Open order', does: 'open', act: { kind: 'open-order', orderId: order.id } }), { about: about(order) })
    }
    const left = leftToRefund(order)
    const amount = amountOf(order)
    if (refund && ask.part === 'shipping' && !amount) return askFor('amount', `refund order ${order.orderNumber}`, `Order ${order.orderNumber} was sent free of charge, so there is no shipping to give back. How much should I refund instead?`)
    if (refund && amount && amount > left) return askFor('amount', `refund order ${order.orderNumber}`, `Order ${order.orderNumber} has ${money(left, order.currency)} left to refund, so ${money(amount, order.currency)} is too much. How much should it be?`)
    const card = orderCard(order, { label: refund ? 'Review the refund' : 'Review the cancellation', does: 'open', act: act(order) })
    if (!refund) return show(`I’ll open order ${order.orderNumber} at the cancellation. You check what it does and confirm it there.`, card, { about: about(order) })
    const back = money(amount ?? left, order.currency)
    card.figure = { value: back, note: back === card.total ? 'to give back' : `to give back of ${card.total}` }
    delete card.total
    delete card.rows
    return show(`I’ll open order ${order.orderNumber} with this refund filled in. You choose the reason and confirm it there.`, card, {
      speech: `I’ll open order ${order.orderNumber} with a refund of ${back} filled in. You choose the reason and confirm it there.`,
      about: about(order),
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
    if (!accounts.hasSubscription('commerce') || !may('commerce.orders.view') || !may('commerce.products.view')) return null
    const today = startOfDay(new Date())
    const [from, to] = [isoDate(addDays(today, -29)), isoDate(today)]
    const items = productSales(commerce.orders.filter((order) => order.date.slice(0, 10) >= from && order.date.slice(0, 10) <= to)).flatMap(({ name, value }) => {
      const product = name === OTHER_PRODUCTS ? undefined : commerce.products.find((entry) => entry.name === name)
      return product ? [{ ...productRow(product), figure: money(value) }] : []
    })
    return items.length ? { title: 'Best sellers', subtitle: 'What they brought in, last 30 days', items, state: 'open' } : null
  }


  /** What is running low, the lowest first: the products the workspace facts count (src/composables/useDaVinciContext.ts). */
  function lowStock(): DvIntentResult {
    const low = lowOnStock(commerce.products).sort((a, b) => a.inventory - b.inventory)
    const button: JobCardProps['button'] = { label: 'Open Inventory', does: 'open', act: { kind: 'open-page', routeName: 'Inventory' } }
    if (!low.length) return say('No product is running low right now.')
    const named = low.slice(0, SHOWN)
    const units = (count: number) => `${count} left`
    const list = named.map((product) => `${product.name} (${units(product.inventory)})`)
    const more = low.length > named.length ? ` and ${low.length - named.length} more` : ''
    const found = `${low.length} ${low.length === 1 ? 'product is' : 'products are'} running low.`
    const skus = 'Inventory counts every size and color on its own.'
    return show(
      `${found} ${skus}`,
      {
        title: low.length > named.length ? `The lowest ${named.length}` : 'Lowest first',
        subtitle: `Low means under ${LOW_STOCK_THRESHOLD} units`,
        items: named.map((product) => ({ ...productRow(product), figure: units(product.inventory) })),
        button,
        state: 'open',
      },
      { speech: `${found} The lowest: ${list.join(', ')}${more}. ${skus}` },
    )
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
    if (type === 'Percentage' ? value < 1 || value > 100 : value <= 0) return say(`${value}% is not a discount I can set. Give me a number from 1 to 100.`)
    if (ask.unread) return say(`I can’t tell which day “${ask.unread}” is. Give me a date, such as “until December 31”.`)
    if (ask.ends && ask.ends < ask.starts) return say(`It would end on ${day(ask.ends)}, before it starts on ${day(ask.starts)}. Which dates do you want?`)
    const off = type === 'Percentage' ? `${value}% off` : `${money(value)} off`
    const code = ask.code ?? freeCode(`SAVE${String(value).replace('.', '')}`)
    // What was asked for that a coupon here has no place for: said, or it would look as if it were set.
    const unused = [...ask.unused, ...(ask.freeShipping ? ['free shipping'] : [])]
    const leftOut = unused.length ? ` I left out ${unused.map((words) => `“${words}”`).join(' and ')}: a coupon made here works on every order.` : ''
    if (ask.code && taken(ask.code)) return say(`The code ${ask.code} is already in use. Say another code, or leave it out and I’ll choose one.`)
    // Offered where coupons are used at a checkout of the shop's own.
    const channels = ['Online Store']
    const input: PromotionInput = {
      title: `${off}${ask.ends ? ` until ${shortDate(parseLocalDateKey(ask.ends))}` : ''}`,
      method: 'Order', mechanism: 'Code', code, discountType: type, value,
      salesChannels: channels, startDate: ask.starts, endDate: ask.ends ?? undefined, status: 'Active', limit: ask.limit,
    }
    const check = `Check it, then press Create coupon. It is active ${ask.starts > isoDate(new Date()) ? `from ${day(ask.starts)}` : 'as soon as you do'}.`
    return show(
      `Here is the coupon.${leftOut} ${check}`,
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
      { speech: `Here is the coupon: ${off} the whole order with the code ${code}.${leftOut} ${check}` },
    )
  }

  // ── Preparing and doing ────────────────────────────────────────────────────

  /** The answer to a request for a job: its card, the question it still needs answered, or why it can't be done. */
  function prepare(ask: JobAsk, said: string): DvIntentResult {
    switch (ask.job) {
      case 'find-order': return may('commerce.orders.view') ? findOrder(ask.order) : say('Your role can’t see orders.')
      case 'refund-order':
      case 'cancel-order': return undoOrder(ask, said)
      case 'new-coupon': return newCoupon(ask, said)
      case 'low-stock': return may('commerce.products.view') ? lowStock() : say('Your role can’t see products.')
    }
  }

  function open(act: Extract<JobAct, { kind: 'open-order' | 'open-page' }>) {
    if (act.kind === 'open-page') return { name: act.routeName, params: { accountId: accountId(), ...act.params } }
    const query = act.start ? { start: act.start, ...(act.amount ? { amount: String(act.amount) } : {}) } : {}
    return { name: 'OrderDetail', params: { accountId: accountId(), orderId: String(act.orderId) }, query }
  }

  /** Does what the card says, once. The card keeps the outcome, so it reads as done on every surface and after a reload. */
  function confirm(card: JobCardProps): DaVinciToastInput | null {
    const act = card.button?.act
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
    const { promotionId } = card.undo
    const promotion = commerce.promotions.find(({ id }) => id === promotionId)
    delete card.undo
    if (promotion?.usage) return { tone: 'warning', title: 'The coupon has been used', sub: 'It stays. Switch it off in Promotions.' }
    commerce.deletePromotion(promotionId)
    card.state = 'undone'
    delete card.statuses
    card.result = 'The coupon was removed.'
    return null
  }

  return { prepare, topSellers, open, confirm, undo }
}
