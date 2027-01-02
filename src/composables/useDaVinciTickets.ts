import { toRaw } from 'vue'
import type { DvIntentResult } from '@/composables/useDaVinciIntents'
import type { DaVinciToastInput } from '@/composables/useDaVinciToasts'
import { listed, type JobTools } from '@/composables/useDaVinciGoods'
import type { JobAct, JobCardProps, JobItem, JobRow } from '@/davinci/jobs/card'
import { aboutTicket, changeSaid, isTicketAbout, listSaid, replySaid, sumSaid, type TicketAsk, type TicketChange, type TicketFilter, type TicketsNamed } from '@/davinci/jobs/tickets'
import { amountRefunded, hasLeft, orderStatusOf, refundedByHand } from '@/commerce/orderRules'
import router from '@/router'
import { isoDate } from '@/segments/describedDates'
import { firstName, isAnswered, lastWords, replyFor, ticketStands, type OrderKnown } from '@/service/answer'
import { draftText, hasDraftContent, newDraft, withInserted, withMode, type TicketDraft } from '@/service/drafts'
import { inboxReplyState, type TicketStatus } from '@/service/model'
import { money } from '@/service/orderSummary'
import { replyDue, replyFrom, signOff, tagValues } from '@/service/replies'
import { filtersFromQuery } from '@/service/listQuery'
import { matchesFilters, matchesSearch, UNASSIGNED } from '@/service/ticketFilters'
import { useAccountsStore } from '@/stores/useAccounts'
import { useCommerceStore, type Order } from '@/stores/useCommerce'
import { useCopilotStore, type IntentCardsProps } from '@/stores/useCopilot'
import { shortDate } from '@/stores/dashboards/period'
import { useServiceSettingsStore } from '@/stores/useServiceSettings'
import { useTicketsStore, type Ticket } from '@/stores/useTickets'
import { parseLocalDateKey } from '@/utils/localDate'

// Support tickets: one summed up, some listed, given to somebody, closed, and a reply put in the ticket's reply box. The
// tickets are looked up here and never guessed. A reply is written from what the order says; an internal note is never in it,
// and nothing is sent from here. What a customer wrote stands on the card, apart from Da Vinci's own words: those go on to the
// advisor with the conversation, and a stranger's do not.

const SHOWN = 4
/** Most that are changed from one card, which names every one of them. */
const CHANGED_AT_ONCE = 10
const DAY = 86_400_000

const count = (n: number, one = 'ticket') => `${n} ${n === 1 ? one : `${one}s`}`
const quoted = (text: string) => `“${text}”`
const chip = (label: string, value: string, icon: string) => ({ label, value, icon })
const cut = (text: string, most: number) => { const line = text.replace(/\s+/g, ' ').trim(); return line.length > most ? `${line.slice(0, most - 1).replace(/\s+\S*$/, '')}…` : line }
const plural = (n: number, unit: string) => `${n} ${unit}${n === 1 ? '' : 's'} ago`
/** "5 hours ago": said aloud too, so in whole words. */
function ago(iso: string): string {
  const minutes = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60_000))
  return minutes < 1 ? 'just now' : minutes < 60 ? plural(minutes, 'minute') : minutes < 1440 ? plural(Math.round(minutes / 60), 'hour') : plural(Math.round(minutes / 1440), 'day')
}
const statusSaid = (status: TicketStatus) => (status === 'On Hold' ? 'on hold' : status.toLowerCase())

type Found = { tickets: Ticket[]; note?: string } | { several: Ticket[]; lead: string } | { none: string }

export function useDaVinciTickets({ records, may, say, show, waitFor, closeOlder }: JobTools) {
  const store = useTicketsStore()
  const settings = useServiceSettingsStore()
  const commerce = useCommerceStore()
  const copilot = useCopilotStore()
  const accounts = useAccountsStore()

  // ── Which ones ─────────────────────────────────────────────────────────────

  /** The ticket on the page: its own page, or the one open beside the list. */
  function onPage(): Ticket | undefined {
    const { name, params, query } = router.currentRoute.value
    const id = name === 'TicketDetail' ? params.id : name === 'Tickets' ? query.selected : undefined
    return id ? store.find(Number(id)) : undefined
  }
  /** Those on the card of the answer before. */
  function onCard(): Ticket[] {
    const last = [...copilot.messages].reverse().find(({ role }) => role === 'assistant')
    const cards = (last?.componentData ?? []).flatMap((part) => (part.type === 'intentCards' ? (part.props as IntentCardsProps).cards ?? [] : []))
    const ids = cards.flatMap((card): number[] => {
      if (card.type !== 'job') return []
      const listedIds = (card.props.items ?? []).flatMap(({ id }) => (id.startsWith('ticket:') ? [Number(id.slice(7))] : []))
      if (listedIds.length) return listedIds
      const act = card.props.button?.act
      return act?.kind === 'change-tickets' ? act.of.map(({ id }) => id) : act?.kind === 'ticket-reply' ? [act.ticketId] : act?.kind === 'open-page' && act.routeName === 'TicketDetail' ? [Number(act.params?.id)] : []
    })
    // "Who should get it?" has no card: it says what it is about.
    if (!ids.length && last?.about && isTicketAbout(last.about)) ids.push(...[...last.about.matchAll(/#(\d+)/g)].map(([, number]) => Number(number)))
    return [...new Set(ids)].flatMap((id) => store.find(id) ?? [])
  }
  /** How many more there were than the card listed. */
  function beyondCard(): number {
    const last = [...copilot.messages].reverse().find(({ role }) => role === 'assistant')
    return (last?.componentData ?? []).flatMap((part) => (part.type === 'intentCards' ? (part.props as IntentCardsProps).cards ?? [] : [])).reduce((sum, card) => sum + (card.type === 'job' ? card.props.more ?? 0 : 0), 0)
  }

  const agentsNamed = (said: string) => {
    if (said === 'me') return [settings.currentAgent.name]
    const wanted = said.toLowerCase()
    const whole = settings.agents.filter(({ name }) => name.toLowerCase() === wanted)
    return (whole.length ? whole : settings.agents.filter(({ name, nickname }) => nickname.toLowerCase() === wanted || wanted.split(' ').every((word) => name.toLowerCase().split(' ').includes(word)))).map(({ name }) => name)
  }
  const isFrom = (ticket: Ticket, said: string) => {
    const wanted = said.toLowerCase()
    return wanted.includes('@') ? ticket.customerEmail.toLowerCase() === wanted : wanted.split(' ').every((word) => ticket.customer.toLowerCase().split(/\s+/).includes(word))
  }
  /** "Refunds" finds a refund. */
  const isAbout = (ticket: Ticket, said: string) => {
    // "About order 128785": the one it is linked to, or that the customer names.
    const number = /^(?:order )?#?(\d{4,})$/i.exec(said)?.[1]
    if (number && orderOf(ticket).order?.orderNumber.replace(/\D/g, '') === number) return true
    const word = said.toLowerCase().replace(/(?<=\w{3})s$/, '')
    return matchesSearch(ticket, word) || [ticket.type, ...ticket.tags].some((entry) => entry.toLowerCase().includes(word))
  }
  const isLate = (ticket: Ticket) => replyDue(ticket, settings.findInbox(ticket.inboxId)?.slaMinutes ?? null, Date.now())?.state === 'late'

  const isCustomer = (name: string) => store.visibleTickets.some((ticket) => isFrom(ticket, name))
  /** "Chris's tickets": a customer's, or an agent's when no customer is called that. "Which does Rohan have?" the other way round. */
  function whose(filter: TicketFilter): TicketFilter {
    if (filter.agent && filter.agent !== 'me' && !agentsNamed(filter.agent).length && filter.from === undefined && isCustomer(filter.agent)) {
      const { agent, ...rest } = filter
      return { ...rest, from: agent }
    }
    if (!filter.from || filter.agent !== undefined || isCustomer(filter.from) || !agentsNamed(filter.from).length) return filter
    const { from, ...rest } = filter
    return { ...rest, agent: from }
  }
  /** A customer and an agent of one name: which of the two is not guessed. */
  function twoCalled(filter: TicketFilter): string | null {
    if (!filter.from || !isCustomer(filter.from)) return null
    const agents = agentsNamed(filter.from)
    const customers = [...new Set(store.visibleTickets.filter((ticket) => isFrom(ticket, filter.from!)).map(({ customer }) => customer))]
    return agents.length && !customers.some((name) => name.toLowerCase() === filter.from!.toLowerCase()) ? `${filter.from} can be ${listed(customers, 'or')}, a customer, or ${listed(agents, 'or')}, an agent. Say “tickets from ${customers[0]}” or “tickets assigned to ${agents[0]}”.` : null
  }
  function fitting(filter: TicketFilter): Ticket[] {
    const agents = filter.agent ? agentsNamed(filter.agent) : []
    return store.visibleTickets.filter((ticket) =>
      (!filter.status || filter.status.includes(ticket.status)) && (!filter.priority || filter.priority.includes(ticket.priority))
      && (filter.agent === undefined || (filter.agent ? agents.includes(ticket.assignee) : !ticket.assignee))
      && (!filter.from || isFrom(ticket, filter.from)) && (!filter.about || isAbout(ticket, filter.about))
      && (!filter.late || isLate(ticket)) && (!filter.waits || !isAnswered(ticket)) && (!filter.answered || (isAnswered(ticket) && ticket.status !== 'Closed'))
      && (!filter.unread || ticket.unread) && (!filter.older || Date.now() - Date.parse(ticket.createdAt) > filter.older * DAY))
  }

  /** "3 open tickets from Rohan with nobody on them". */
  function described(filter: TicketFilter, n: number): string {
    const waits = filter.status?.length === 2 && filter.status.includes('New') && filter.status.includes('Open')
    const kinds = [filter.unread ? 'unread' : '', waits ? '' : (filter.status ?? []).map(statusSaid).filter((status) => status !== 'on hold').join(' or '), filter.priority ? `${filter.priority.join(' or ').toLowerCase()} priority` : ''].filter(Boolean).join(', ')
    return [`${n || 'no'} ${kinds ? `${kinds} ` : ''}${n === 1 ? 'ticket' : 'tickets'}`,
      filter.status?.includes('On Hold') ? 'on hold' : '', filter.from ? `from ${filter.from}` : '', filter.about ? `about ${quoted(filter.about)}` : '',
      filter.agent === undefined ? '' : filter.agent === 'me' ? 'with you' : filter.agent ? `with ${listed(agentsNamed(filter.agent), 'or') || filter.agent}` : `with nobody on ${n === 1 ? 'it' : 'them'}`,
      filter.older ? `older than ${count(filter.older, 'day')}` : '', waits ? 'waiting for an answer' : '', filter.late ? 'with an overdue first answer' : ''].filter(Boolean).join(' ')
  }
  const listedOnly = (n: number, beyond: number) => `These are the ${n} I listed, and not the other ${beyond === 1 ? 'one' : beyond}.`
  const byNewest = (a: Ticket, b: Ticket) => b.createdAt.localeCompare(a.createdAt)

  /** The tickets a request names. `able`: those it can be done to, out of a group that was described. */
  function resolve(which: TicketsNamed | null, able: (ticket: Ticket) => boolean = () => true): Found {
    const waiting = () => store.visibleTickets.filter((ticket) => able(ticket) && ticket.status !== 'Closed').sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    if (!which) return { several: waiting(), lead: '' }
    if (which.by === 'numbers') {
      const found = which.numbers.map((number) => ({ number, ticket: store.find(Number(number)) }))
      const missing = found.filter(({ ticket }) => !ticket).map(({ number }) => `#${number}`)
      const tickets = found.flatMap(({ ticket }) => ticket ?? [])
      return tickets.length ? { tickets, ...(missing.length ? { note: `I can’t find ${missing.length > 1 ? 'tickets' : 'ticket'} ${listed(missing)}.` } : {}) } : { none: `I can’t find ${missing.length > 1 ? 'tickets' : 'ticket'} ${listed(missing, 'or')} in this account.` }
    }
    if (which.by === 'shown') {
      const [page, card] = [onPage(), onCard()]
      const beyond = beyondCard()
      if (which.several) return card.length ? { tickets: card, ...(beyond ? { note: listedOnly(card.length, beyond) } : {}) } : page ? { tickets: [page] } : { several: waiting(), lead: 'I’m not sure which ones you mean.' }
      // "This ticket" is the one on the page; "it" is the one we were talking about.
      const one = which.page ? page ?? (card.length === 1 ? card[0] : undefined) : card.length === 1 ? card[0] : card.length ? undefined : page
      return one ? { tickets: [one] } : { several: card.length ? card : waiting(), lead: '' }
    }
    const two = twoCalled(which.filter)
    if (two) return { none: two }
    const filter = whose(which.filter)
    if (filter.agent && !agentsNamed(filter.agent).length) return { none: `I can’t find an agent called ${quoted(filter.agent)}. The agents here are ${listed(settings.agentNames)}.` }
    const all = fitting(filter)
    if (!all.length) return { none: `There are ${described(filter, 0)}.` }
    if (!which.one) return { tickets: all }
    // The oldest is the one that still waits, unless closed ones were asked for.
    const live = filter.status ? all : all.filter((ticket) => ticket.status !== 'Closed' && able(ticket))
    if (which.one !== true) return { tickets: [[...(live.length ? live : all)].sort((a, b) => (which.one === 'latest' ? byNewest(a, b) : byNewest(b, a)))[0]!] }
    // "Rohan's ticket": the one there is, or the one that is not closed.
    const open = all.filter((ticket) => ticket.status !== 'Closed' && able(ticket))
    const some = open.length ? open : all
    return some.length === 1 ? { tickets: some } : { several: [...some].sort(byNewest), lead: `There are ${described(filter, some.length)}.` }
  }

  /** Whether there is a ticket a request read as "maybe" can be about. */
  function fits(ask: TicketAsk): boolean {
    if (!accounts.hasSubscription('service') || !store.visibleTickets.length || ask.job === 'list-tickets') return false
    if (!ask.which) return true
    if (ask.which.by === 'shown') return !!onPage() || onCard().length > 0 || ask.job === 'reply-ticket'
    return ask.which.by === 'numbers' ? ask.which.numbers.every((number) => !!store.find(Number(number))) : fitting(whose(ask.which.filter)).length > 0 || !!twoCalled(ask.which.filter)
  }

  // ── What a card says of one ────────────────────────────────────────────────

  const openTicket = (ticket: Pick<Ticket, 'id'>): JobAct => ({ kind: 'open-page', routeName: 'TicketDetail', params: { id: String(ticket.id) } })
  const statusesOf = (ticket: Ticket): JobItem['statuses'] => [...(ticket.priority === 'High' ? [{ status: 'High', type: 'priority' as const }] : []), { status: ticket.status, type: 'ticket' }]
  const itemOf = (ticket: Ticket, act = openTicket(ticket)): JobItem => ({
    id: `ticket:${ticket.id}`, title: ticket.subject, subtitle: [ticket.number, ticket.customer, ago(ticket.updatedAt), ticket.assignee || UNASSIGNED].join(' · '), statuses: statusesOf(ticket), act,
  })
  /** What a list is kept as while it is asked which one: by its number, its subject and whose it is. */
  const nameOf = (ticket: Ticket) => `${ticket.number} ${ticket.subject.replace(/\|/g, ' ')} ${ticket.customer}`

  /** Several to choose from: pressing a row is the answer. */
  function whichOf(tickets: Ticket[], lead: string, question: string, said: string, request: (number: string) => string): DvIntentResult {
    const some = tickets.slice(0, SHOWN)
    if (!some.length) return say([lead, 'There is no ticket to choose from.'].filter(Boolean).join(' '))
    const more = tickets.length > SHOWN ? ` Here are ${SHOWN} of the ${tickets.length}.` : ''
    const reply = [lead, question].filter(Boolean).join(' ') + more
    return waitFor('which', said, show(reply, { title: 'Tickets', items: some.map((ticket) => itemOf(ticket, { kind: 'answer', request: request(String(ticket.id)) })), ...(tickets.length > SHOWN ? { more: tickets.length - SHOWN } : {}), state: 'open' }, {
      speech: `${reply} ${listed(some.map(({ subject, customer }) => `${cut(subject, 50)}, from ${customer}`), 'or')}.`,
    }), some.map(nameOf))
  }

  // ── The order ──────────────────────────────────────────────────────────────

  /** The role shows them, and the plan has them. */
  const seesOrders = () => may('commerce.orders.view') && accounts.hasAnySubscription(['commerce', 'retail']) && records.orders.value.length > 0
  /**
   * The order a ticket is about: the one the customer names, the one linked to it, or the only one they have. `unknown`: they name
   * one that is not theirs. `isOther`: they name another one than the ticket is linked to.
   */
  function orderOf(ticket: Ticket): { order?: Order; theirs: number; unknown?: string; isOther?: true } {
    if (!seesOrders()) return { theirs: 0 }
    const mine = new Set(toRaw(records.orders.value).map(({ id }) => id))
    const linked = ticket.linkedOrderId ? commerce.getOrderById(ticket.linkedOrderId) : undefined
    const theirs = commerce.ordersForCustomer(ticket.customerEmail).filter(({ id }) => mine.has(id))
    const words = [ticket.subject, ...ticket.thread.filter(({ role }) => role === 'customer').map(({ body }) => body)].join(' ')
    const numbers = [...new Set([...words.matchAll(/(?:#\s?|\border\s+(?:number\s+|no\.?\s*)?#?)((?:[a-z]{2,5}-)?\d{4,})\b|\b(pos-\d{3,}|\d{5,7})\b/gi)].map((match) => (match[1] ?? match[2])!.toUpperCase()))]
    const bare = (number: string) => number.toUpperCase().replace('#', '')
    const named = [...new Set([...(linked ? [linked] : []), ...theirs])].filter(({ orderNumber }) => numbers.includes(bare(orderNumber)))
    if (named.length === 1) return { order: named[0], theirs: theirs.length, ...(linked && named[0] !== linked ? { isOther: true as const } : {}) }
    if (named.length > 1) return { theirs: theirs.length }
    // A number written as an order's, and none of theirs: they are not told about another one.
    const strange = numbers.find((number) => new RegExp(`(?:#\\s?|\\border\\s+(?:number\\s+|no\\.?\\s*)?#?)${number}\\b`, 'i').test(words))
    if (strange) return { theirs: theirs.length, unknown: `#${strange}` }
    return { order: linked ?? (theirs.length === 1 ? theirs[0] : undefined), theirs: theirs.length }
  }
  function knownOf(order: Order): OrderKnown {
    const shown = commerce.shownFulfillmentOf(order)
    const back = amountRefunded(order)
    const refunds = order.refunds ?? []
    // Its day, when it went back in one go.
    const on = refunds.length === 1 && Math.abs(Number(refunds[0]!.amount) - back) < 0.01 ? refunds[0]!.at : undefined
    const tracking = shown.tracking ?? (order.trackingNumber ? { number: order.trackingNumber, courier: order.courier } : null)
    return {
      number: order.orderNumber, status: orderStatusOf(order), isCharged: /^(?:paid|partially refunded|refunded)$/i.test(order.paymentStatus), isByHand: refundedByHand(order), isRegister: !!order.pos,
      canCancel: !order.pos && commerce.cancelStateOf(order).allowed, hasLeft: hasLeft(shown.status), isDelivered: /^delivered$/i.test(shown.status), isReturning: shown.status === 'Return Requested',
      ...(back > 0 ? { refunded: { amount: money(back, order.currency), all: order.paymentStatus === 'Refunded', ...(on ? { on: shortDate(parseLocalDateKey(on)) } : {}) } } : {}),
      ...(tracking ? { parcel: { courier: tracking.courier ?? undefined, tracking: tracking.number ?? undefined } } : {}),
    }
  }
  const orderButton = (order: Order) => chip(`Show order ${order.orderNumber}`, `Where is order ${order.orderNumber.replace('#', '')}?`, 'package')

  // ── Summing one up ─────────────────────────────────────────────────────────

  function sumUp(ask: Extract<TicketAsk, { job: 'sum-up-ticket' }>): DvIntentResult {
    const found = resolve(ask.which)
    if ('none' in found) return say(found.none)
    if ('several' in found) return whichOf(found.several, found.lead, 'Which ticket should I sum up?', sumSaid(null), sumSaid)
    const ticket = found.tickets[0]!
    const { order, theirs, unknown, isOther } = orderOf(ticket)
    const known = order ? knownOf(order) : null
    const { customer, team } = lastWords(ticket)
    const notes = ticket.thread.filter(({ role }) => role === 'note')
    const note = notes.find(({ pinned }) => pinned) ?? notes[notes.length - 1]
    const stands = [ticketStands(ticket, known, { ago, isMine: ticket.assignee === settings.currentAgent.name, isLate: isLate(ticket) }), unknown ? `They name order ${unknown}, which is not one of theirs.` : isOther ? 'It is linked to another order than the one they write about.' : '', note ? 'Your team left a note.' : ''].filter(Boolean).join(' ')
    const rows: JobRow[] = [
      ...(order ? [{ label: 'Order', value: `${order.orderNumber} · ${orderStatusOf(order)}${ticket.linkedOrderId === order.id ? '' : theirs === 1 ? ' (their only one)' : ''}` }] : theirs ? [{ label: 'Orders', value: `${theirs}, none linked` }] : []),
      { label: 'With', value: ticket.assignee || UNASSIGNED },
      ...(note ? [{ label: note.pinned ? 'Pinned note' : 'Note', value: `${cut(note.body, 160)} (${firstName(note.author)})` }] : []),
    ]
    const open = ticket.folder === 'inbox' && ticket.status !== 'Closed'
    return show(stands, {
      title: ticket.subject, subtitle: [ticket.number, ticket.customer, ticket.channel].filter(Boolean).join(' · '), statuses: statusesOf(ticket).reverse(),
      bubbles: [customer, team].filter((message) => !!message).sort((a, b) => a.time.localeCompare(b.time)).map(({ author, time, body }) => ({ author, time: ago(time), body: cut(body, 280) })),
      rows, button: { label: 'Open ticket', does: 'open', act: openTicket(ticket) }, state: 'open',
    }, {
      speech: customer ? `${stands} ${firstName(ticket.customer)} says: ${cut(customer.body, 200)}` : stands,
      about: aboutTicket(sumSaid(String(ticket.id)), order?.orderNumber),
      quickReplies: open ? [
        ...(may('service.tickets.edit') ? [chip('Draft a reply', replySaid(String(ticket.id)), 'pencil')] : []),
        ...(order ? [orderButton(order)] : []),
        ...(may('service.tickets.edit') ? [chip('Close it', changeSaid({ status: 'Closed' }, [String(ticket.id)]), 'circle-check')] : []),
      ] : order ? [orderButton(order)] : undefined,
    })
  }

  // ── A list ─────────────────────────────────────────────────────────────────

  function list(ask: Extract<TicketAsk, { job: 'list-tickets' }>): DvIntentResult {
    const two = twoCalled(ask.which.filter)
    if (two) return say(two)
    const filter = whose(ask.which.filter)
    if (filter.agent && !agentsNamed(filter.agent).length) return say(`I can’t find an agent called ${quoted(filter.agent)}. The agents here are ${listed(settings.agentNames)}.`)
    // The one that waits longest first; of the others, the one that something happened to last.
    const waits = !!filter.late || !!filter.status?.includes('New')
    const all = fitting(filter).sort((a, b) => (waits ? a.createdAt.localeCompare(b.createdAt) : b.updatedAt.localeCompare(a.updatedAt)))
    // What waits for an answer, beside all that is new or open: the page counts those, and so does "What needs my attention?".
    const live = filter.waits ? fitting({ ...filter, waits: undefined }) : all
    const answered = live.length - all.length
    if (!all.length) return say(answered ? `Nothing waits for an answer: your team has answered ${answered === 1 ? 'the one ticket that is open' : `all ${answered} that are open`}.` : `There are ${described(filter, 0)}.`)
    const some = all.slice(0, SHOWN)
    // "Open" is a status here, and new ones wait as well.
    const fresh = filter.status?.length === 1 && filter.status[0] === 'Open' ? fitting({ ...filter, status: ['New'] }).length : 0
    const counted = answered ? `There are ${count(live.length, 'new or open ticket')}. Your team has answered ${answered}, so ${all.length} ${all.length === 1 ? 'waits' : 'wait'} for an answer.`
      : `There ${all.length === 1 ? 'is' : 'are'} ${described(filter, all.length)}${fresh ? `, and ${fresh} new ${fresh === 1 ? 'one' : 'ones'}` : ''}.`
    const { query, isWhole } = pageFor(filter, live)
    const reply = [counted, all.length > SHOWN ? `Here are the ${waits ? 'ones that have waited longest' : 'latest'}.` : '', isWhole ? '' : 'The Tickets page has no filter for that, so it shows more than these.'].filter(Boolean).join(' ')
    return show(reply, { title: 'Tickets', items: some.map((ticket) => itemOf(ticket)), ...(all.length > SHOWN ? { more: all.length - SHOWN } : {}), button: { label: 'Open tickets', does: 'open', act: { kind: 'open-page', routeName: 'Tickets', query } }, state: 'open' }, {
      speech: `${reply} ${listed(some.map(({ subject, customer }) => `${cut(subject, 50)}, from ${customer}`))}.`, about: listSaid(some.map(({ id }) => String(id))),
    })
  }
  /** The Tickets page with the filters it has. `isWhole`: it lists the same ones. */
  function pageFor(filter: TicketFilter, tickets: readonly Ticket[]): { query: Record<string, string>; isWhole: boolean } {
    const agents = filter.agent ? agentsNamed(filter.agent) : []
    const words = filter.about?.toLowerCase().replace(/(?<=\w{3})s$/, '')
    const query: Record<string, string | string[]> = {
      ...(filter.status ? { status: filter.status } : {}), ...(filter.priority ? { priority: filter.priority } : {}), ...(filter.agent === '' ? { agent: UNASSIGNED } : agents.length === 1 ? { agent: agents[0]! } : {}),
      ...(filter.unread ? { read: 'Unread' } : {}), ...(filter.from ?? words ? { q: filter.from ?? words! } : {}), ...(filter.older ? { to: isoDate(new Date(Date.now() - (filter.older + 1) * DAY)) } : {}),
    }
    const asked = filtersFromQuery(query, { types: settings.typeNames, tags: settings.tagNames })
    const shown = store.visibleTickets.filter((ticket) => matchesFilters(ticket, asked) && matchesSearch(ticket, String(query.q ?? '')))
    return { query: query as Record<string, string>, isWhole: shown.length === tickets.length && shown.every(({ id }) => tickets.some((ticket) => ticket.id === id)) }
  }

  // ── Changing them ──────────────────────────────────────────────────────────

  const isSo = (ticket: Ticket, to: TicketChange) => Object.values(to).some((value) => value !== undefined) && (to.agent === undefined || ticket.assignee === to.agent) && (!to.status || ticket.status === to.status) && (!to.priority || ticket.priority === to.priority)
  const patchOf = (to: TicketChange): Partial<Pick<Ticket, 'assignee' | 'status' | 'priority'>> => ({ ...(to.agent === undefined ? {} : { assignee: to.agent }), ...(to.status ? { status: to.status } : {}), ...(to.priority ? { priority: to.priority } : {}) })
  /** "With Priya Shah", "closed", "high priority": what they are afterwards. */
  const becomes = (to: TicketChange): string => listed([...(to.agent === undefined ? [] : [to.agent ? `with ${to.agent}` : 'with nobody']), ...(to.status ? [statusSaid(to.status)] : []), ...(to.priority ? [`${to.priority.toLowerCase()} priority`] : [])])
  /** Why a role can't do it, or "". Giving tickets to others is a permission of its own; taking one is not. */
  function refusal(to: TicketChange): string {
    if (!may('service.tickets.edit')) return 'Your role can’t change tickets.'
    return to.agent !== undefined && to.agent !== settings.currentAgent.name && to.agent !== 'me' && !may('service.tickets.manage') ? 'Your role can’t give tickets to others. You can take one yourself: say “assign it to me”.' : ''
  }

  function change(ask: Extract<TicketAsk, { job: 'change-tickets' }>): DvIntentResult {
    const no = refusal(ask.to)
    if (no) return say(no)
    const numbers = ask.which?.by === 'numbers' ? ask.which.numbers : []
    // Whom to: looked up among the agents, and asked when there is nobody called that.
    let to: TicketChange = Object.fromEntries(Object.entries(ask.to).filter(([, value]) => value !== undefined))
    if (to.agent) {
      const agents = agentsNamed(to.agent)
      if (agents.length !== 1) return askAgent(ask, agents.length ? `${agents.length} agents are called ${to.agent}.` : `I can’t find an agent called ${quoted(to.agent)}.`, agents.length ? agents : settings.agentNames)
      to = { ...to, agent: agents[0]! }
    }
    const needsAgent = ask.needsAgent && to.agent === undefined ? { needsAgent: true as const } : {}
    const said = changeSaid({ ...to, ...needsAgent }, [])
    const request = (number: string) => changeSaid({ ...to, ...needsAgent }, [number])
    const verb = needsAgent.needsAgent ? 'assign' : to.agent !== undefined ? (to.agent ? 'give to somebody' : 'take off its agent') : to.status === 'Closed' ? 'close' : 'change'
    const which = `Which ticket should I ${to.agent ? `give to ${firstName(to.agent)}` : verb}?`

    if (ask.unclear) {
      const chosen = numbers.length ? resolve(ask.which) : null
      const lead = `I can’t work out ${quoted(ask.unclear)}. A ticket is changed when you press the button, and not later.`
      return chosen && 'tickets' in chosen
        ? say(`${lead} Leave that out?`, { quickReplies: [chip(changeSaid(to, numbers), changeSaid(to, numbers), 'ticket')] })
        : whichOf(ask.which?.by === 'filter' ? among(ask.which.filter, to) : resolveOpen(to), `I can’t work out ${quoted(ask.unclear)}.`, which, said, request)
    }
    if (ask.which?.by === 'filter' && ask.which.filter.answered) return askSolved(to, which, said, request)
    const found = resolve(ask.which, (ticket) => !isSo(ticket, to))
    if ('none' in found) return say(found.none)
    if ('several' in found) return whichOf(found.several.filter((ticket) => !isSo(ticket, to)), found.lead, which, said, request)
    if (needsAgent.needsAgent) return askAgent({ ...ask, which: { by: 'numbers', numbers: found.tickets.map(({ id }) => String(id)) } }, '', settings.agentNames)
    const waiting = ask.which?.by === 'filter' ? null : pendingChange(found.tickets)
    if (waiting) to = { ...waiting, ...to }
    const isGroup = ask.which?.by === 'filter' && !ask.which.one
    const notes = found.note ? [found.note] : []
    // "All of them", to a question that listed four of the five.
    const [card, beyond] = [onCard(), beyondCard()]
    if (!found.note && numbers.length > 1 && beyond && card.length === numbers.length && card.every(({ id }) => numbers.includes(String(id)))) notes.push(listedOnly(card.length, beyond))
    // "Assign Rohan's tickets to Chris": not the ones that were closed long ago, unless they were asked for.
    const asksClosed = isGroup && ask.which?.by === 'filter' && ask.which.filter.status?.includes('Closed')
    const inGroup = isGroup && !asksClosed && to.status !== 'Open' ? found.tickets.filter(({ status }) => status !== 'Closed') : found.tickets
    if (inGroup.length < found.tickets.length && to.status !== 'Closed') notes.push(`${count(found.tickets.length - inGroup.length, 'closed ticket')} left out.`)
    const away = inGroup.filter(({ folder }) => folder !== 'inbox')
    const here = inGroup.filter(({ folder }) => folder === 'inbox')
    const able = here.filter((ticket) => !isSo(ticket, to))
    const already = here.filter((ticket) => isSo(ticket, to))
    if (away.length) notes.push(`${listed(away.map(({ number }) => number))} ${away.length === 1 ? 'is' : 'are'} in ${away[0]!.folder === 'spam' ? 'Spam' : 'the trash'}, so I leave ${away.length === 1 ? 'it' : 'them'} there.`)
    if (!able.length) {
      if (already.length === 1) return show([`Ticket ${already[0]!.number} is ${becomes(to)} already.`, ...notes].join(' '), { title: already[0]!.subject, subtitle: `${already[0]!.number} · ${already[0]!.customer}`, statuses: statusesOf(already[0]!).reverse(), button: { label: 'Open ticket', does: 'open', act: openTicket(already[0]!) }, state: 'open' }, { about: sumSaid(String(already[0]!.id)) })
      return say([already.length ? `These ${already.length} are ${becomes(to)} already.` : inGroup.length ? '' : 'All of those are closed already.', ...notes].filter(Boolean).join(' '))
    }
    if (already.length) notes.push(`${listed(already.map(({ number }) => number))} ${already.length === 1 ? 'is' : 'are'} ${becomes(to)} already.`)
    if (able.length > CHANGED_AT_ONCE) return say(`That is ${able.length} tickets. I change up to ${CHANGED_AT_ONCE} at a time, so that you can check each one. In Tickets you can tick as many as you like.`, { quickReplies: [chip('Go to Tickets', 'Take me to tickets', 'arrow-right')] })
    return changeCard(able, to, notes)
  }
  /** Those a filter fits, for a question about which of them. */
  function among(filter: TicketFilter, to: TicketChange): Ticket[] {
    const some = fitting(whose(filter)).filter((ticket) => ticket.status !== 'Closed' && !isSo(ticket, to)).sort(byNewest)
    return some.length ? some : resolveOpen(to)
  }
  /** The change on the card above, while nobody has pressed it: "also close it" adds to it, "no, close it" takes its place. */
  function pendingChange(tickets: readonly Ticket[]): TicketChange | null {
    const last = [...copilot.messages].reverse().find(({ role }) => role === 'assistant')
    const card = (last?.componentData ?? []).flatMap((part) => (part.type === 'intentCards' ? (part.props as IntentCardsProps).cards ?? [] : [])).find((entry) => entry.type === 'job')
    const act = card?.type === 'job' && card.props.state === 'open' ? card.props.button?.act : undefined
    if (act?.kind !== 'change-tickets' || act.of.length !== tickets.length || !act.of.every(({ id }) => tickets.some((ticket) => ticket.id === id))) return null
    const said = [...copilot.messages].reverse().find(({ role }) => role === 'user')?.text ?? ''
    return /^\W*(?:no|nope|wait|actually|rather|not that)\b|\binstead\b/i.test(said) ? null : act.to
  }
  const resolveOpen = (to: TicketChange) => store.visibleTickets.filter((ticket) => ticket.status !== 'Closed' && !isSo(ticket, to)).sort(byNewest)

  function askAgent(ask: Extract<TicketAsk, { job: 'change-tickets' }>, lead: string, names: string[]): DvIntentResult {
    const numbers = ask.which?.by === 'numbers' ? ask.which.numbers : (() => { const found = resolve(ask.which); return 'tickets' in found ? found.tickets.map(({ id }) => String(id)) : [] })()
    // The question holds the request without the name: whoever is said next is who gets it.
    const said = changeSaid({ ...ask.to, agent: undefined, needsAgent: true }, numbers)
    const asked = `${lead ? `${lead} ` : ''}Who should get ${numbers.length > 1 ? 'them' : 'it'}?`
    return waitFor('agent', said, say(asked, {
      speech: `${asked} ${listed(names, 'or')}?`,
      about: numbers.length ? said : undefined,
      quickReplies: names.slice(0, SHOWN).map((name) => chip(name, changeSaid({ ...ask.to, agent: name }, numbers), 'user')),
    }), names)
  }

  /** "Close the solved ones": nothing on a ticket says that it is solved, so those that may be are listed, and chosen from. */
  function askSolved(to: TicketChange, which: string, said: string, request: (number: string) => string): DvIntentResult {
    const answered = fitting({ answered: true }).filter((ticket) => !isSo(ticket, to))
    if (!answered.length) return say('No ticket says that it is solved, and there is none that your team has answered and the customer has not written back to.')
    const one = answered.length === 1
    const lead = `Nothing on a ticket says that it is solved. ${one ? 'This one has' : `These ${answered.length} have`} an answer from your team, and the customer has not written back.`
    const asked = whichOf(answered, lead, which, said, request)
    // Only as many as the list shows: "all of them" is all that were listed.
    return one || answered.length > SHOWN ? asked : { ...asked, quickReplies: [chip(`All ${answered.length}`, changeSaid(to, answered.map(({ id }) => String(id))), 'list-checks')] }
  }

  function changeCard(tickets: Ticket[], to: TicketChange, more: string[]): DvIntentResult {
    const several = tickets.length > 1
    const numbers = tickets.map(({ id }) => String(id))
    const ids = new Set(tickets.map(({ id }) => id))
    // Another change for the same tickets waited for a press: it is shut, and that is said when this one leaves something of it out.
    let isReplaced = false
    closeOlder((act) => {
      const is = act.kind === 'change-tickets' && act.of.some(({ id }) => ids.has(id))
      if (is && Object.entries(act.to).some(([key, value]) => to[key as keyof TicketChange] !== value)) isReplaced = true
      return is
    })
    const only = Object.keys(to).length === 1
    const verb = only && to.agent ? 'Assign' : only && to.agent === '' ? 'Unassign' : only && to.status === 'Closed' ? 'Close' : only && to.status === 'Open' ? 'Reopen' : 'Change'
    const reopens = verb === 'Reopen' && tickets.some(({ status }) => status !== 'Closed')
    const button: JobCardProps['button'] = {
      label: `${reopens ? 'Change' : verb} ${several ? `${tickets.length} tickets` : 'ticket'}`, does: 'confirm',
      act: { kind: 'change-tickets', to, of: tickets.map(({ id, number, assignee, status, priority }) => ({ id, number, was: { assignee, status, priority } })) },
    }
    const unanswered = to.status === 'Closed' ? tickets.filter((ticket) => !isAnswered(ticket)) : []
    const unsent = to.status === 'Closed' ? tickets.filter((ticket) => store.drafts[ticket.id] && hasDraftContent(store.drafts[ticket.id]!, ticket.customerEmail)) : []
    const notes = [
      ...(!unanswered.length ? [] : [several ? `${unanswered.length === tickets.length ? 'None of them has' : `${listed(unanswered.map(({ number }) => number))} ${unanswered.length === 1 ? 'has' : 'have'} not`} had an answer to what the customer wrote last.` : `${firstName(tickets[0]!.customer)} has had no answer to what they wrote last.`]),
      ...(unsent.length ? [`${listed(unsent.map(({ number }) => number))} ${unsent.length === 1 ? 'has' : 'have'} a reply that was not sent.`] : []),
      ...(isReplaced ? ['This takes the place of the card before it.'] : []),
      ...more,
    ]
    const what = several ? `These ${tickets.length} tickets will be ${becomes(to)}.` : `Ticket ${tickets[0]!.number} from ${tickets[0]!.customer} will be ${becomes(to)}.`
    const reply = [what, ...notes, `Check ${several ? 'them' : 'it'}, then press ${button.label}.`].join(' ')
    const about = changeSaid(to, numbers)
    if (several) {
      return show(reply, { title: `${tickets.length} tickets`, rows: rowsOf(to), items: tickets.map((ticket) => itemOf(ticket)), button, state: 'open' }, {
        about, speech: [`${listed(tickets.map(({ subject, customer }) => `${cut(subject, 50)}, from ${customer}`))} will be ${becomes(to)}.`, ...notes, `Check them, then press ${button.label}.`].join(' '),
      })
    }
    const [ticket] = tickets
    return show(reply, { title: ticket!.subject, subtitle: `${ticket!.number} · ${ticket!.customer}`, rows: rowsOf(to, ticket), button, state: 'open' }, { about: aboutTicket(about, orderOf(ticket!).order?.orderNumber) })
  }
  /** What it is now, and what it will be. Of several, only the new. */
  const rowsOf = (to: TicketChange, ticket?: Ticket): JobRow[] => [
    ...(to.agent === undefined ? [] : [{ label: 'With', value: to.agent || UNASSIGNED, ...(ticket ? { was: ticket.assignee || UNASSIGNED } : {}) }]),
    ...(to.status ? [{ label: 'Status', value: to.status, ...(ticket ? { was: ticket.status } : {}) }] : []),
    ...(to.priority ? [{ label: 'Priority', value: to.priority, ...(ticket ? { was: ticket.priority } : {}) }] : []),
  ].filter((row) => !('was' in row) || row.was !== row.value)

  const by = () => `Da Vinci for ${settings.currentAgent.name}`
  const showNow = (card: JobCardProps) => card.items?.forEach((item) => { const ticket = store.find(Number(item.id.slice(7))); if (ticket) Object.assign(item, { statuses: statusesOf(ticket), subtitle: itemOf(ticket).subtitle }) })

  function confirmChange(card: JobCardProps, act: Extract<JobAct, { kind: 'change-tickets' }>): DaVinciToastInput | null {
    // The card can be older than the role, and the agent can have left.
    const no = refusal(act.to) || (act.to.agent && !settings.agentNames.includes(act.to.agent) ? `${act.to.agent} is not an agent any more.` : '')
    if (no) return { tone: 'warning', title: no, sub: 'Nothing was changed.' }
    const done: typeof act.of = []
    const left: string[] = []
    for (const entry of act.of) {
      const ticket = store.find(entry.id)
      const { was } = entry
      if (!ticket || ticket.folder !== 'inbox') left.push(`${entry.number} is not in the inbox any more.`)
      else if (ticket.assignee !== was.assignee || ticket.status !== was.status || ticket.priority !== was.priority) left.push(`${entry.number} was changed by somebody since, and stays as it is.`)
      else {
        store.updateTicket(entry.id, patchOf(act.to), by())
        done.push(entry)
      }
    }
    if (!done.length) {
      card.state = 'closed'
      return { tone: 'warning', title: 'Nothing was changed', sub: left.join(' ') }
    }
    showNow(card)
    card.state = 'done'
    card.button = { ...card.button!, act: { ...act, of: done } }
    card.result = [`${done.length > 1 ? `${done.length} tickets are` : `Ticket ${done[0]!.number} is`} ${becomes(act.to)} now.`, ...left].join(' ')
    card.link = done.length === 1 ? { label: 'Open ticket', act: openTicket(done[0]!) }
      : { label: 'Open tickets', act: { kind: 'open-page', routeName: 'Tickets', query: { ...(act.to.agent === undefined ? {} : { agent: act.to.agent || UNASSIGNED }), ...(act.to.status ? { status: act.to.status } : {}), ...(act.to.priority ? { priority: act.to.priority } : {}) } } }
    card.undo = { kind: 'change-tickets', day: isoDate(new Date()) }
    return null
  }

  function undoChange(card: JobCardProps, act: Extract<JobAct, { kind: 'change-tickets' }>): DaVinciToastInput | null {
    if (!may('service.tickets.edit')) return { tone: 'warning', title: 'Your role can’t change tickets', sub: 'It stays as it is.' }
    delete card.undo
    const left: string[] = []
    const back = act.of.filter(({ id, number, was }) => {
      const ticket = store.find(id)
      if (!ticket || !isSo(ticket, act.to)) { left.push(`${number} was changed since, and stays as it is.`); return false }
      const isGone = act.to.agent !== undefined && !!was.assignee && !settings.agentNames.includes(was.assignee)
      if (isGone) left.push(`${was.assignee} is not an agent any more, so nobody has ${number} now.`)
      store.updateTicket(id, { ...(act.to.agent === undefined ? {} : { assignee: isGone ? '' : was.assignee }), ...(act.to.status ? { status: was.status } : {}), ...(act.to.priority ? { priority: was.priority } : {}) }, by())
      return true
    })
    showNow(card)
    if (!back.length) {
      card.result = left.join(' ')
      return { tone: 'warning', title: 'Nothing was taken back', sub: left.join(' ') }
    }
    delete card.link
    card.state = 'undone'
    const [one] = back
    const before = one && { ...(act.to.agent === undefined ? {} : { agent: store.find(one.id)?.assignee ?? '' }), ...(act.to.status ? { status: one.was.status } : {}), ...(act.to.priority ? { priority: one.was.priority } : {}) }
    const what = [act.to.agent === undefined ? '' : 'agent', act.to.status ? 'status' : '', act.to.priority ? 'priority' : ''].filter(Boolean)
    // What was taken back, and not "as it was": something else can have been changed on it since.
    card.result = [back.length > 1 ? `Taken back: ${back.length} tickets have their ${listed(what)} of before.` : `Taken back: ticket ${one!.number} is ${becomes(before!)} again.`, ...left].join(' ')
    return null
  }

  // ── A reply ────────────────────────────────────────────────────────────────

  function writeFor(ticket: Ticket, message: string | null) {
    const { order, theirs, unknown, isOther } = orderOf(ticket)
    const known = order ? knownOf(order) : null
    return { ...replyFor(ticket, known, { message, unknown, seesOrders: seesOrders() }), order, known, theirs, unknown, isOther }
  }

  function reply(ask: Extract<TicketAsk, { job: 'reply-ticket' }>): DvIntentResult {
    if (!may('service.tickets.edit')) return say('Your role can’t answer tickets.')
    if (ask.isNote) {
      const noted = resolve(ask.which)
      const one = 'tickets' in noted && noted.tickets.length === 1 ? noted.tickets[0] : undefined
      const reply = 'I write replies to customers, and no notes for your team. You add a note on the ticket itself.'
      return one ? show(reply, { title: one.subject, subtitle: `${one.number} · ${one.customer}`, button: { label: 'Open ticket', does: 'open', act: openTicket(one) }, state: 'open' }, { about: sumSaid(String(one.id)) }) : say(reply)
    }
    // "Reply to Priya": an agent, whom no reply goes to.
    const name = ask.which?.by === 'filter' ? ask.which.filter.from : undefined
    if (name && !isCustomer(name) && agentsNamed(name).length) return say(`${listed(agentsNamed(name), 'or')} is an agent here, and a reply goes to a customer. Whose ticket should I answer?`)
    const found = resolve(ask.which)
    if ('none' in found) return say(found.none)
    if ('several' in found) return whichOf(found.several, found.lead, 'Which ticket should I answer?', replySaid(null, ask.message), (number) => replySaid(number, ask.message))
    if (found.tickets.length > 1) return whichOf(found.tickets, 'I draft one reply at a time.', 'Which ticket first?', replySaid(null, ask.message), (number) => replySaid(number, ask.message))
    const ticket = found.tickets[0]!
    const id = String(ticket.id)
    if (ticket.folder !== 'inbox') return say(`Ticket ${ticket.number} is in ${ticket.folder === 'spam' ? 'Spam. An answer would tell the sender that somebody reads it, so I don’t write one' : 'the trash. Restore it first, and then ask me again'}.`)
    const box = store.drafts[ticket.id]
    const written = writtenReply(ticket)
    // "Send it", of one that is in the box already.
    if (ask.sends && !ask.message && written && box?.mode === 'Reply') return show(`The reply to ${ticket.customer} is in the ticket’s reply box. I don’t send replies myself: open the ticket, read it and press Send.`, { title: ticket.subject, subtitle: `${ticket.number} · ${ticket.customer}`, isReply: true, message: draftText(box), button: { label: 'Open ticket', does: 'open', act: openTicket(ticket) }, state: 'open' }, { about: replySaid(id) })
    if (!ticket.customerEmail.trim()) return show(`${ticket.customer} left no email address, so a reply has nowhere to go.${ticket.customerPhone ? ` Their phone number is ${ticket.customerPhone}.` : ''}`, { title: ticket.subject, subtitle: `${ticket.number} · ${ticket.customer}`, button: { label: 'Open ticket', does: 'open', act: openTicket(ticket) }, state: 'open' }, { about: sumSaid(id) })
    if (forwards(ticket)) return show('A forward is being written on this ticket. Send or discard it first: a reply would take its place.', { title: ticket.subject, subtitle: `${ticket.number} · ${ticket.customer}`, button: { label: 'Open ticket', does: 'open', act: openTicket(ticket) }, state: 'open' }, { about: sumSaid(id) })
    if (ask.other) return waitFor('message', replySaid(id), say(`What should the reply to ${firstName(ticket.customer)} say?`))

    const draft = writeFor(ticket, ask.message)
    if (ask.adds) draft.text += `\n\n${ask.adds.replace(/^\p{Ll}/u, (letter) => letter.toUpperCase())}${/[.!?]$/.test(ask.adds) ? '' : '.'}`
    const boxed = boxWith(ticket, draft.text)
    const { canReply } = inboxReplyState(settings.emailsFor(ticket.inboxId))
    const lead = draft.from === 'words' ? `Here is your reply to ${ticket.customer}.`
      : draft.from === 'nothing' ? `Nothing in the app answers this one, so the reply to ${ticket.customer} only says that you are on it. Tell me what it should say, and I put that in.`
        : draft.from === 'answered' ? `Your team has answered ${ticket.customer} already, so this only asks whether all is well. Tell me what it should say, and I put that in.`
        : `Here is a reply to ${ticket.customer}${draft.order ? `, from what order ${draft.order.orderNumber} says` : ''}.`
    const isAsking = draft.from === 'order' && !draft.order && !draft.unknown && /^(?:refund|cancel|delivery|exchange|return)$/.test(draft.topic)
    const notes = [
      ...(isAsking ? [draft.theirs > 1 ? `No order is linked to the ticket, and they have ${draft.theirs}, so it asks which one.` : 'I can’t find an order for them, so it asks which one.'] : []),
      ...(draft.unknown && !ask.message ? [`They name order ${draft.unknown}, which is not one of theirs.`] : []),
      ...(draft.isOther && !ask.message ? ['The ticket is linked to another order than the one they write about.'] : []),
      ...(draft.known?.refunded && draft.known.isByHand && !ask.message ? [`${draft.known.refunded.amount} is recorded as refunded, and somebody has to send it: the order was paid outside the store.`] : []),
      ...(ask.style && !ask.message ? [`Not in it: ${quoted(ask.style)}. Give me the words, and I put them in.`] : []),
      ...(ask.unclear ? [`Not in it: ${quoted(ask.unclear)}. Tell me what to say about it.`] : []),
      ...(ask.isAbout ? [`It speaks about ${firstName(ticket.customer)}, and not to them. Say it the way they should read it.`] : []),
      ...(written ? ['It goes under what is already written there.'] : []),
      ...(isAnswered(ticket) && !ask.message ? [`${firstName(lastWords(ticket).team!.author)} answered ${ago(lastWords(ticket).team!.time)}, and ${firstName(ticket.customer)} has not written since.`] : []),
      ...(boxed.to.trim().toLowerCase() !== ticket.customerEmail.toLowerCase() ? [`Somebody has changed who it goes to: ${boxed.to.trim() || 'nobody'}, and not ${ticket.customerEmail}.`] : []),
      ...(ticket.status === 'Closed' ? ['The ticket is closed.'] : []),
      ...(canReply ? [] : ['Nothing can be sent from this inbox yet: its email address is not verified.']),
    ]
    const button: JobCardProps['button'] = { label: 'Put in reply box', does: 'confirm', act: { kind: 'ticket-reply', ticketId: ticket.id, number: ticket.number, text: draft.text, since: ticket.thread[ticket.thread.length - 1]?.id ?? 0, ...(draft.from === 'order' ? { isFromOrder: true as const } : {}) } }
    closeOlder((act) => act.kind === 'ticket-reply' && act.ticketId === ticket.id)
    const close = `Check it, then press ${button.label}. ${ask.sends ? 'You send it yourself, on the ticket.' : 'Nothing is sent: you do that on the ticket.'}`
    return show([lead, ...notes, close].join(' '), {
      title: `Reply to ${ticket.customer}`, subtitle: `${ticket.number} · ${cut(ticket.subject, 80)}`, isReply: true, message: draft.text,
      rows: [{ label: 'To', value: boxed.to.trim() || 'Nobody yet' }, ...(draft.order ? [{ label: 'Order', value: `${draft.order.orderNumber} · ${orderStatusOf(draft.order)}` }] : [])],
      button, state: 'open',
    }, {
      speech: [lead, `It says: ${draft.text.replace(/\n+/g, ' ')}`, ...notes, close].join(' '), about: aboutTicket(ask.adds && !ask.message ? `${replySaid(id)} adding “${ask.adds}”` : replySaid(id, ask.message), draft.order?.orderNumber),
      quickReplies: ask.message ? undefined : [chip('Say something else', 'Change the words of the reply', 'pencil')],
    })
  }

  const boxOf = (ticket: Ticket) => { const box = store.drafts[ticket.id]; return box && hasDraftContent(box, ticket.customerEmail) ? box : undefined }
  /** A forward to a colleague is open, or waits behind a note: a reply would take its words and its address along. */
  function forwards(ticket: Ticket): boolean {
    const box = boxOf(ticket)
    if (!box) return false
    return box.mode === 'Forward' || (box.mode === 'Note' && box.waiting?.mode === 'Forward' && (!!draftText({ body: box.waiting.body, signature: box.signature }) || !!box.to.trim()))
  }
  /** Whether a reply has been started, in the open box or behind a note. */
  function writtenReply(ticket: Ticket): boolean {
    const box = boxOf(ticket)
    return !!box && !!draftText({ body: box.mode === 'Reply' ? box.body : box.waiting?.mode === 'Reply' ? box.waiting.body : '', signature: box.signature })
  }
  /** The reply box with the reply in it: under what is written there, above the sign-off. A note that is being written waits behind it. */
  function boxWith(ticket: Ticket, text: string): TicketDraft {
    const before = boxOf(ticket)
    const signature = signOff(settings.findInbox(ticket.inboxId)?.signature ?? '', tagValues(ticket, settings.currentAgent))
    return withInserted(before ? withMode(JSON.parse(JSON.stringify(before)) as TicketDraft, 'Reply', ticket.customerEmail) : newDraft('Reply', { from: replyFrom(settings.emailsFor(ticket.inboxId)), customerEmail: ticket.customerEmail, signature }), text)
  }
  /** Everything somebody can have worked on in the box. */
  const stampOf = ({ mode, to, cc, bcc, body, attachments, waiting }: TicketDraft): string => JSON.stringify([mode, to, cc, bcc, body, attachments, waiting ?? null])

  function confirmReply(card: JobCardProps, act: Extract<JobAct, { kind: 'ticket-reply' }>): DaVinciToastInput | null {
    if (!may('service.tickets.edit')) return { tone: 'warning', title: 'Your role can’t answer tickets', sub: 'Nothing was written.' }
    const ticket = store.find(act.ticketId)
    const stop = (title: string, sub: string): DaVinciToastInput => { card.state = 'closed'; return { tone: 'warning', title, sub } }
    if (!ticket || ticket.folder !== 'inbox') return stop(`Ticket ${act.number} is not in the inbox any more`, 'Nothing was written.')
    if ((ticket.thread[ticket.thread.length - 1]?.id ?? 0) !== act.since) return stop('Somebody has written on the ticket since', 'Nothing was written. Ask again, and the reply is up to date.')
    // The order can have been refunded or sent since the card was made.
    if (act.isFromOrder && !act.text.startsWith(writeFor(ticket, null).text)) return stop('The order or the ticket has changed since', 'Nothing was written. Ask again, and the reply is up to date.')
    if (forwards(ticket)) return stop('A forward is being written on this ticket', 'Nothing was written.')
    const box = boxOf(ticket)
    const before = box ? JSON.parse(JSON.stringify(box)) as TicketDraft : null
    const made = boxWith(ticket, act.text)
    store.drafts[ticket.id] = made
    card.state = 'done'
    card.result = 'It is in the ticket’s reply box. Nothing was sent.'
    card.link = { label: 'Open ticket', act: openTicket(ticket) }
    card.undo = { kind: 'ticket-reply', day: isoDate(new Date()), before, made: stampOf(made) }
    return null
  }

  function undoReply(card: JobCardProps, act: Extract<JobAct, { kind: 'ticket-reply' }>): DaVinciToastInput | null {
    const kept = card.undo?.kind === 'ticket-reply' ? card.undo : undefined
    delete card.undo
    const box = store.drafts[act.ticketId]
    if (!box) {
      card.state = 'undone'
      delete card.link
      card.result = 'It is not in the reply box any more: it was sent or discarded.'
      return null
    }
    if (stampOf(box) !== kept?.made) return { tone: 'warning', title: 'The reply has been worked on since', sub: 'It stays in the reply box.' }
    if (kept.before) store.drafts[act.ticketId] = kept.before
    else delete store.drafts[act.ticketId]
    card.state = 'undone'
    delete card.link
    card.result = kept.before ? 'Taken out of the reply box. What was there before is back.' : 'Taken out of the reply box.'
    return null
  }

  // ── Together ───────────────────────────────────────────────────────────────

  function prepare(ask: TicketAsk): DvIntentResult {
    if (!may('service.tickets.view')) return say('Your role can’t see tickets.')
    if (!store.tickets.length) return say('There are no tickets in this account yet.')
    return ask.job === 'sum-up-ticket' ? sumUp(ask) : ask.job === 'list-tickets' ? list(ask) : ask.job === 'change-tickets' ? change(ask) : reply(ask)
  }

  return { prepare, fits, onPage, confirmChange, undoChange, confirmReply, undoReply }
}
