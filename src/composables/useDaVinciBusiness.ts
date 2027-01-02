import { toRaw } from 'vue'
import type { DvIntentResult } from '@/composables/useDaVinciIntents'
import type { DaVinciToastInput } from '@/composables/useDaVinciToasts'
import { listed, type JobTools } from '@/composables/useDaVinciGoods'
import { applicantName, applicationNumber, businessName, daysWaiting, isOpen, statusLabel as applicationStatus, type TradeApplication } from '@/b2b/applications'
import { amountNow, invoiceDate, invoiceStatus, isUnpaid, termsLabels, type Invoice } from '@/b2b/invoices'
import { applicationSaid, invoiceSaid, inviteSaid, listAbout, type AccountsAsk, type BusinessAsk, type InvoiceState } from '@/davinci/jobs/business'
import type { JobAct, JobCardProps, JobItem, JobRow } from '@/davinci/jobs/card'
import { dayIn, isSubscriptionAbout, shifted, subscriptionSaid, type SubscriptionAsk, type SubscriptionFilter, type SubscriptionNamed, type SubscriptionStart } from '@/davinci/jobs/subscriptions'
import { formatMoney, sum } from '@/maropay/money'
import { localDateKey } from '@/maropay/model'
import router from '@/router'
import { isoDate } from '@/segments/describedDates'
import { formatStorePrice } from '@/storefront/price'
import { useAccountsStore } from '@/stores/useAccounts'
import { useCommerceStore } from '@/stores/useCommerce'
import { useCopilotStore } from '@/stores/useCopilot'
import { useRbacStore } from '@/stores/useRbac'
import type { Role } from '@/stores/rbacData'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { useSubscriptionsStore } from '@/stores/useSubscriptions'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import * as rules from '@/subscriptions/contracts'
import type { SubscriptionContract } from '@/subscriptions/contracts'

// The rest of the business: the subscriptions shoppers hold, the applications for a business account, trade invoices, and an
// invitation for somebody who should sign in. A delivery is skipped or moved, and a subscription paused or resumed, on the
// card's button, and Undo puts it back. Everything that takes money, ends a subscription, decides on an application or lets
// somebody in is done on its own page, which opens at the form.

const SHOWN = 4
const quoted = (text: string) => `“${text}”`
const chip = (label: string, value: string, icon: string) => ({ label, value, icon })
const count = (n: number, one: string) => `${n.toLocaleString('en-US')} ${n === 1 ? one : `${one}s`}`
const isAre = (n: number) => (n === 1 ? 'is' : 'are')
const words = (text: string) => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').split(/[^\p{L}\p{N}]+/u).filter(Boolean)
/** Whether every word of what was said is in one of these. */
const isCalled = (said: string, ...names: string[]) => names.some((name) => {
  const own = words(name)
  // "Emmas" is Emma's, with the apostrophe left out.
  return words(said).length > 0 && words(said).every((word) => own.includes(word) || (word.length > 3 && own.includes(word.replace(/s$/, ''))))
})
/** A product by part of its name: "vitamin D" is Vitamin D3 + K2, "the electrolytes" Vitaheal Electrolytes. */
const isProduct = (said: string, ...names: string[]) => names.some((name) => { const own = words(name); return words(said).length > 0 && words(said).every((word) => own.some((entry) => entry.startsWith(word) || entry === word.replace(/s$/, ''))) })
const day = rules.dayLabel

type Change = Extract<SubscriptionAsk, { job: 'change-subscription' }>
type Act = Extract<JobAct, { kind: 'change-subscription' }>

export function useDaVinciBusiness({ records, may, say, show, waitFor, closeOlder }: JobTools) {
  const subscriptions = useSubscriptionsStore()
  const trade = useTradeAccountsStore()
  const commerce = useCommerceStore()
  const channels = useSalesChannelsStore()
  const copilot = useCopilotStore()
  const accounts = useAccountsStore()
  const rbac = useRbacStore()

  const today = () => localDateKey(Date.now())
  const storeOf = (channelId: string) => channels.channels.find(({ id }) => id === channelId)
  const storeName = (channelId: string) => storeOf(channelId)?.name ?? ''

  // ── Subscriptions: which one ───────────────────────────────────────────────

  const contracts = () => records.subscriptions.value
  const price = (contract: SubscriptionContract) => formatStorePrice(rules.chargeAmount(contract), storeOf(contract.channelId)?.webStore?.locale)
  const openContract = (contract: SubscriptionContract, start?: SubscriptionStart): JobAct => ({ kind: 'open-page', routeName: 'SubscriptionDetail', params: { subscriptionId: contract.id }, ...(start ? { query: { start } } : {}) })
  const statusOf = (contract: SubscriptionContract): JobCardProps['statuses'] => [{ status: rules.statusLabel(contract), type: 'subscription' }]
  const heading = (contract: SubscriptionContract) => ({ title: contract.customer.name, subtitle: `${contract.number} · ${contract.product}` })
  /** What is ahead of it, or why nothing is. */
  const ahead = (contract: SubscriptionContract): string => (contract.status === 'Active' ? day(contract.nextChargeOn!)
    : contract.status === 'Payment failed' ? rules.failedChargeText(contract, today()) : contract.status === 'Paused' ? 'None while it is paused' : 'None')

  /** The one on the page, else the one of the answer before. */
  function shown(): SubscriptionContract | undefined {
    const last = [...copilot.messages].reverse().find(({ role }) => role === 'assistant')
    const number = last?.about && isSubscriptionAbout(last.about) ? /S-\d+/.exec(last.about)?.[0] : undefined
    const { name, params } = router.currentRoute.value
    return contracts().find((contract) => (number ? contract.number === number : name === 'SubscriptionDetail' && contract.id === params.subscriptionId))
  }
  const heldBy = (name: string) => contracts().filter(({ customer }) => (name.includes('@') ? customer.email.toLowerCase() === name.toLowerCase() : isCalled(name, customer.name)))
  const ofProduct = (name: string) => contracts().filter((contract) => isProduct(name, contract.product, rules.sendsText(contract)))
  function named(who: SubscriptionNamed): SubscriptionContract[] {
    if (who.by === 'shown') return [shown() ?? []].flat()
    if (who.by === 'number') return contracts().filter(({ number }) => number === who.number)
    // "Daily Greens", said to "Whose?": what is sent tells them apart as well.
    const theirs = heldBy(who.name)
    return theirs.length || who.name.includes('@') ? theirs : ofProduct(who.name)
  }
  const row = (contract: SubscriptionContract, act: JobAct = openContract(contract)): JobItem => ({
    id: `subscription:${contract.id}`, title: contract.customer.name, subtitle: [contract.number, contract.product, contract.status === 'Active' ? `next charge ${day(contract.nextChargeOn!)}` : ''].filter(Boolean).join(' · '),
    statuses: statusOf(contract)!, act, ...(contract.productId === null ? {} : { picture: { productId: contract.productId } }),
  })
  /** Asks which one is meant, with a row for each that fits. */
  function whichOf(from: readonly SubscriptionContract[], lead: string, ask: Exclude<SubscriptionAsk, { job: 'list-subscriptions' }>): DvIntentResult {
    const some = from.slice(0, SHOWN)
    const question = `${lead}${from.length > some.length ? ` Here are ${some.length} of the ${from.length}.` : ''}`.trim()
    if (!some.length) return say(question)
    const asked = show(question, { title: 'Subscriptions', items: some.map((contract) => row(contract, { kind: 'answer', request: subscriptionSaid(ask, contract.number) })), ...(from.length > some.length ? { more: from.length - some.length } : {}), state: 'open' },
      { speech: `${question} ${listed(some.map(({ customer, product }) => `${customer.name}, ${product}`), 'or')}?`, about: listAbout('Subscriptions', some.map(({ number }) => number)) })
    return waitFor('subscription', subscriptionSaid(ask), asked, some.map(({ number }) => number))
  }
  /** The one that is meant, or the answer that says why there is none. `able`: those the request can be done to. */
  function oneOf(ask: Exclude<SubscriptionAsk, { job: 'list-subscriptions' }>, question: string, able: (contract: SubscriptionContract) => boolean): SubscriptionContract | DvIntentResult {
    const all = contracts()
    if (!all.length) return say('There are no subscriptions in this account yet.')
    const possible = all.filter(able)
    if (!ask.who) return whichOf(possible.length ? possible : all, question, ask)
    const found = named(ask.who)
    if (!found.length) {
      return ask.who.by === 'number' ? say(`I can’t find subscription ${ask.who.number} in this account.`)
        : ask.who.by === 'customer' ? show(`Nobody ${ask.who.name.includes('@') ? 'with the address' : 'called'} ${ask.who.name} has a subscription in this account.`, { title: 'Subscribers', button: { label: 'Open Subscribers', does: 'open', act: { kind: 'open-page', routeName: 'Subscribers' } }, state: 'open' })
          : whichOf(possible.length ? possible : all, question, ask)
    }
    if (found.length === 1) return found[0]!
    // Two people of one name are asked about, also when it can be done for one of them only. One customer's own are told apart by that.
    const people = new Set(found.map(({ customer }) => customer.email)).size
    const fit = found.filter(able)
    if (people === 1 && fit.length === 1) return fit[0]!
    return whichOf(people > 1 || !fit.length ? found : fit, `${count(found.length, 'subscription')} fit ${quoted(ask.who.by === 'customer' ? ask.who.name : '')}. Which one do you mean?`, ask)
  }
  const isAnswer = (found: SubscriptionContract | DvIntentResult): found is DvIntentResult => 'reply' in found

  // ── Looking them up ────────────────────────────────────────────────────────

  function find(ask: Extract<SubscriptionAsk, { job: 'find-subscription' }>): DvIntentResult {
    const contract = oneOf(ask, 'Whose subscription do you want to see?', () => true)
    if (isAnswer(contract)) return contract
    const { customer, number } = contract
    const state = contract.status === 'Active' ? `is active. The next charge is on ${day(contract.nextChargeOn!)}: ${price(contract)} for ${rules.sendsText(contract)}.`
      : contract.status === 'Paused' ? 'is paused. Nothing is charged or sent until it is resumed.'
        : contract.status === 'Cancelled' ? `is cancelled${contract.cancelReason ? `. The reason given was ${quoted(contract.cancelReason)}` : ''}.`
          : `${rules.statusLabel(contract) === 'On hold' ? 'is on hold' : 'has a failed renewal'}: ${rules.failureText(contract.failure ?? { reason: 'payment' }, contract)}.`
    const able = rules.allowedActions(contract)
    const offers = [
      able.includes('skip') ? chip('Skip the next delivery', subscriptionSaid({ job: 'change-subscription', what: 'skip', who: null }, number), 'skip-forward') : null,
      able.includes('pause') ? chip('Pause it', subscriptionSaid({ job: 'change-subscription', what: 'pause', who: null }, number), 'pause') : null,
      able.includes('resume') ? chip('Resume it', subscriptionSaid({ job: 'change-subscription', what: 'resume', who: null }, number), 'play') : null,
      able.includes('retry') ? chip('Retry the payment', subscriptionSaid({ job: 'open-subscription', start: 'retry', who: null }, number), 'refresh-cw') : null,
    ].flatMap((entry) => entry ?? [])
    return show(`${customer.name}’s subscription ${number} ${state}`, {
      ...heading(contract), statuses: statusOf(contract),
      rows: [
        { label: 'Next charge', value: ahead(contract) }, { label: 'Per delivery', value: price(contract) }, { label: 'Sends', value: rules.sendsText(contract) }, { label: 'Delivery', value: rules.deliveryText(contract) },
        { label: 'Store', value: storeName(contract.channelId) },
      ].filter(({ value }) => value),
      button: { label: 'Open subscription', does: 'open', act: openContract(contract) }, state: 'open',
    }, { about: subscriptionSaid(ask, number), quickReplies: may('commerce.orders.edit') ? offers : undefined })
  }

  /** When something last happened to it, by its history: paused, cancelled, or a renewal that was not charged. */
  const stoppedOn = (contract: SubscriptionContract): string | undefined => contract.failure?.lastAttemptOn ?? (contract.status === 'Payment failed' ? contract.nextChargeOn ?? undefined
    : contract.history.find(({ text }) => text.startsWith(contract.status))?.date)
  /** The day in these it is charged on: a charge that is overdue is due today, and a monthly one comes more than once. */
  function chargedIn(contract: SubscriptionContract, { from, to }: { from: string; to: string }): string | undefined {
    if (contract.status !== 'Active' || to < today()) return undefined
    const start = contract.nextChargeOn! < today() ? { ...contract, nextChargeOn: today() } : contract
    for (let n = 6; n <= 96; n *= 2) {
      const days = rules.upcomingCharges(start, n)
      const inside = days.find((date) => date >= from && date <= to)
      if (inside || days[days.length - 1]! > to) return inside
    }
    return undefined
  }
  const span = ({ from, to }: { from: string; to: string }) => (from === to ? `on ${day(from)}` : `between ${day(from)} and ${day(to)}`)
  function described({ status, due, of }: SubscriptionFilter, n: number, whose: string): string {
    const one = n <= 1
    const did = status === 'Payment failed' ? (due ? 'had a failed payment' : one ? 'has a failed payment' : 'have a failed payment') : status === 'Cancelled' && due ? 'cancelled' : status && status !== 'Active' && due ? (status === 'Paused' ? 'paused' : 'put on hold') : ''
    const was = did.startsWith('ha') ? did : did ? `${one ? 'was' : 'were'} ${did}` : ''
    const renews = status && status !== 'Active' ? was || `${isAre(one ? 1 : n)} ${status.toLowerCase()}` : due ? `${status ? `${isAre(one ? 1 : n)} active and ` : ''}renew${one ? 's' : ''}` : status ? `${isAre(one ? 1 : n)} active` : ''
    return [`${n ? count(n, 'subscription') : 'No subscription'}${of ? ` ${whose}` : ''}`, renews, due ? span(status && status !== 'Active' ? due : { ...due, from: due.from < today() && due.to >= today() ? today() : due.from }) : ''].filter(Boolean).join(' ')
  }
  /** "On Daybloom", "for Jacob", "for Unwind": a store, a customer or a product, and the words for it. */
  function ofWhat(of: string): { all: SubscriptionContract[]; whose: string } | null {
    const store = channels.channels.find(({ id, name }) => contracts().some(({ channelId }) => channelId === id) && isCalled(of, name))
    // "Vitaheal Electrolytes" starts like the store's own name.
    if (store) return { all: contracts().filter(({ channelId }) => channelId === store.id), whose: `on ${store.name}` }
    const theirs = heldBy(of)
    if (theirs.length) return { all: theirs, whose: `of ${of}` }
    const product = ofProduct(of)
    return product.length ? { all: product, whose: `for ${of}` } : null
  }
  function list(ask: Extract<SubscriptionAsk, { job: 'list-subscriptions' }>): DvIntentResult {
    const { filter } = ask
    if (!contracts().length) return say('There are no subscriptions in this account yet.')
    const found = filter.of ? ofWhat(filter.of) : null
    const tab = filter.status ? { 'Payment failed': 'failed', 'On hold': 'on-hold', Paused: 'paused', Cancelled: 'cancelled', Active: 'active' }[filter.status] : 'all'
    const button: JobCardProps['button'] = { label: 'Open Subscribers', does: 'open', act: { kind: 'open-page', routeName: 'Subscribers', query: { tab } } }
    if (filter.of && !found) return show(`I can’t find ${quoted(filter.of)} among your subscribers, the products they get or your stores.`, { title: 'Subscribers', button, state: 'open' })
    const days = new Map<string, string>()
    const all = (found?.all ?? contracts()).filter((contract) => {
      if (filter.status && rules.statusLabel(contract) !== filter.status) return false
      if (!filter.due) return true
      const on = filter.status && filter.status !== 'Active' ? stoppedOn(contract) : chargedIn(contract, filter.due)
      if (!on || on < filter.due.from || on > filter.due.to) return false
      days.set(contract.id, on)
      return true
    }).sort((a, b) => (days.get(a.id) ?? a.nextChargeOn ?? '9').localeCompare(days.get(b.id) ?? b.nextChargeOn ?? '9'))
    // Without anything asked of them: how many there are, and how they stand.
    if (!Object.keys(filter).length) {
      const states = rules.statusCounts(contracts())
      const rows = rules.STATUS_LABELS.filter((status) => states[status]).map((status): JobRow => ({ label: status, value: String(states[status]) }))
      return show(`There ${isAre(all.length)} ${count(all.length, 'subscription')}, and ${states.Active} of them ${isAre(states.Active)} active.`, { title: 'Subscriptions', rows, button, state: 'open' })
    }
    const words = described(filter, all.length, found?.whose ?? '')
    const reply = filter.status || filter.due || !all.length ? `${words}.` : `There ${isAre(all.length)} ${words}.`
    if (!all.length) return say(reply)
    const some = all.slice(0, SHOWN)
    // The page has tabs for how they stand, and none for a day, a customer, a product or a store.
    const isMore = !!filter.due || !!filter.of
    const lead = [reply, all.length > SHOWN ? 'Here are the first ones.' : '', isMore ? 'The Subscribers page has no filter for that, so it shows more than these.' : ''].filter(Boolean).join(' ')
    const dated = (contract: SubscriptionContract): JobItem => { const on = days.get(contract.id); return on && contract.status === 'Active' ? { ...row(contract), subtitle: `${contract.number} · ${contract.product} · charge on ${day(on)}` } : row(contract) }
    return show(lead, { title: 'Subscriptions', items: some.map(dated), ...(all.length > SHOWN ? { more: all.length - SHOWN } : {}), button, state: 'open' }, {
      speech: `${lead} ${listed(some.map(({ customer, product }) => `${customer.name}, ${product}`))}.`, about: listAbout('Subscriptions', some.map(({ number }) => number)),
    })
  }

  // ── Changing one ───────────────────────────────────────────────────────────

  const NEEDS: Record<Change['what'], rules.ContractAction> = { skip: 'skip', pause: 'pause', resume: 'resume', move: 'reschedule' }
  const apply = (contract: SubscriptionContract, act: Pick<Act, 'what' | 'to'>): SubscriptionContract => {
    const raw = toRaw(contract)
    if (act.what === 'skip') return rules.skipNext(raw, today(), 'merchant')
    if (act.what === 'pause') return rules.pause(raw, today(), 'merchant')
    if (act.what === 'resume') return rules.resume(raw, today(), 'merchant')
    return rules.reschedule(raw, act.to!, today(), 'merchant')
  }
  /** Everything about it that somebody can have changed since the card was made. */
  const stampOf = (contract: SubscriptionContract): string => JSON.stringify(contract)
  function whyNot(contract: SubscriptionContract, what: Change['what']): string {
    const its = `${contract.customer.name}’s subscription ${contract.number}`
    if (contract.status === 'Cancelled') return `${its} is cancelled, so there is nothing to ${what === 'move' ? 'move' : what}.`
    if (what === 'resume') return contract.status === 'Active' ? `${its} is running already. The next charge is on ${day(contract.nextChargeOn!)}.` : `${its} is not paused: ${rules.failureText(contract.failure ?? { reason: 'payment' }, contract)}.`
    if (contract.status === 'Paused') return what === 'pause' ? `${its} is paused already.` : `${its} is paused, so no delivery is coming that I could ${what}.`
    return `The last renewal of ${its} did not go through: ${rules.failureText(contract.failure ?? { reason: 'payment' }, contract)}. That has to be put right first.`
  }

  const LABEL: Record<Change['what'], string> = { skip: 'Skip delivery', pause: 'Pause subscription', resume: 'Resume subscription', move: 'Move delivery' }
  function change(ask: Change): DvIntentResult {
    if (!may('commerce.orders.edit')) return say('Your role can’t change subscriptions.')
    const { what } = ask
    const contract = oneOf(ask, { skip: 'Whose next delivery should I skip?', pause: 'Whose subscription should I pause?', resume: 'Whose subscription should I resume?', move: 'Whose next delivery should I move?' }[what],
      (entry) => rules.allowedActions(entry).includes(NEEDS[what]))
    if (isAnswer(contract)) return contract
    const { number, customer } = contract
    const about = (more: Partial<Change> = {}) => subscriptionSaid({ ...ask, ...more, who: { by: 'number', number } })
    const card = { ...heading(contract), statuses: statusOf(contract) }
    if (!rules.allowedActions(contract).includes(NEEDS[what])) {
      const resume = contract.status === 'Paused' && what !== 'pause' ? [chip('Resume it', `Resume subscription ${number}`, 'play')] : contract.status === 'Payment failed' ? [chip('Retry the payment', `Retry the payment of subscription ${number}`, 'refresh-cw')] : undefined
      return show(whyNot(contract, what), { ...card, rows: [{ label: 'Next charge', value: ahead(contract) }], button: { label: 'Open subscription', does: 'open', act: openContract(contract) }, state: 'open' }, { about: `Show subscription ${number}`, quickReplies: resume })
    }
    // Nothing is prepared on a guess: "until March" and "two deliveries" are not what the button does.
    if (ask.unclear && what !== 'move') {
      const does = what === 'skip' ? `I skip one delivery at a time, the next one: ${day(contract.nextChargeOn!)}.` : what === 'pause' ? 'I pause it until somebody resumes it, and not for a time.' : 'I resume it now, and not later.'
      return say(`I can’t work out ${quoted(ask.unclear)}. ${does} Shall I prepare that?`, { about: `Show subscription ${number}`, quickReplies: [chip(LABEL[what], subscriptionSaid({ job: 'change-subscription', what, who: null }, number), 'check')] })
    }
    let to = ask.to
    if (what === 'move') {
      if (ask.by !== undefined || ask.months !== undefined) to = shifted(contract.nextChargeOn!, ask)
      // "Postpone it to the 30th", "until Friday": the one after the day it is on.
      if (ask.later && to && to <= contract.nextChargeOn!) to = dayIn(ask.later, new Date(`${contract.nextChargeOn}T12:00:00`)) ?? to
      const wrong = to ? (ask.later && to <= contract.nextChargeOn! ? `${day(to)} is not later than the day it is on.` : rules.rescheduleError(to, today()) ? `${day(to)} is not after today.` : null) : null
      const lead = !to ? (ask.unclear ? `I can’t work out ${quoted(ask.unclear)}.` : '') : wrong ? wrong : to === contract.nextChargeOn ? `It is on ${day(to)} already.` : ''
      if (!to || wrong || to === contract.nextChargeOn) return waitFor('date', about({ to: undefined, by: undefined, months: undefined, later: undefined, unclear: undefined }), say([lead, `${customer.name}’s next charge is on ${day(contract.nextChargeOn!)}. Which day should it move to?`].filter(Boolean).join(' '), { about: `Show subscription ${number}` }))
    }
    const act: Act = { kind: 'change-subscription', what, id: contract.id, number, was: stampOf(contract), ...(to ? { to } : {}) }
    const after = apply(contract, act)
    // Skipped ahead of time, and still to come after the new day.
    const dropped = what === 'move' ? (contract.skipped ?? []).filter((date) => date > after.nextChargeOn!).length : 0
    closeOlder((other) => other.kind === 'change-subscription' && other.id === contract.id)
    const press = `Check it, then press ${LABEL[what]}.`
    const reply = what === 'skip' ? `${customer.name}’s delivery of ${day(contract.nextChargeOn!)} will be skipped, and nothing is charged for it. The next charge is then on ${day(after.nextChargeOn!)}.`
      : what === 'pause' ? `${customer.name}’s subscription will be paused. Nothing is charged or sent until it is resumed.`
        : what === 'resume' ? `${customer.name}’s subscription will run again. The next charge is ${after.nextChargeOn === today() ? 'due today' : `on ${day(after.nextChargeOn!)}`}: ${price(contract)}.`
          : `${customer.name}’s next charge moves from ${day(contract.nextChargeOn!)} to ${day(after.nextChargeOn!)}, and the later ones follow from it.${dropped ? ` ${count(dropped, 'later delivery').replace('deliverys', 'deliveries')} that ${dropped === 1 ? 'was' : 'were'} skipped ahead of time will be sent after all.` : ''}`
    return show(`${reply} ${press}`, {
      ...card,
      rows: [
        ...(what === 'pause' || what === 'resume' ? [{ label: 'Status', was: contract.status, value: after.status }] : []),
        ...(what === 'pause' ? [] : what === 'resume' ? [{ label: 'Next charge', value: day(after.nextChargeOn!) }] : [{ label: 'Next charge', was: day(contract.nextChargeOn!), value: day(after.nextChargeOn!) }]),
        { label: 'Sends', value: rules.sendsText(contract) }, { label: 'Per delivery', value: price(contract) },
      ],
      button: { label: LABEL[what], does: 'confirm', act }, state: 'open',
    }, { about: about(what === 'move' ? { to, by: undefined, months: undefined, later: undefined, unclear: undefined } : {}) })
  }

  const showNow = (card: JobCardProps, contract: SubscriptionContract) => { card.statuses = statusOf(contract) }
  function confirm(card: JobCardProps, act: Act): DaVinciToastInput | null {
    if (!may('commerce.orders.edit')) return { tone: 'warning', title: 'Your role can’t change subscriptions', sub: 'Nothing was changed.' }
    const contract = subscriptions.contractById(act.id)
    if (!contract || stampOf(contract) !== act.was) {
      card.state = 'closed'
      return { tone: 'warning', title: contract ? 'The subscription has changed since' : 'The subscription is not there any more', sub: 'Nothing was changed. Ask again for up-to-date details.' }
    }
    const after = apply(contract, act)
    if (!subscriptions.put(after)) { card.state = 'closed'; return { tone: 'warning', title: 'Nothing was changed', sub: 'The subscription can’t be changed like that any more.' } }
    card.state = 'done'
    showNow(card, after)
    card.result = act.what === 'pause' ? 'Paused. Nothing is charged or sent until it is resumed.' : `${{ skip: 'Skipped.', resume: 'Running again.', move: 'Moved.' }[act.what]} The next charge is on ${day(after.nextChargeOn!)}.`
    card.link = { label: 'Open subscription', act: openContract(after) }
    card.undo = { kind: 'change-subscription', day: isoDate(new Date()), made: stampOf(after) }
    return null
  }
  function undo(card: JobCardProps, act: Act): DaVinciToastInput | null {
    if (!may('commerce.orders.edit')) return { tone: 'warning', title: 'Your role can’t change subscriptions', sub: 'It stays as it is.' }
    const made = card.undo?.kind === 'change-subscription' ? card.undo.made : ''
    const contract = subscriptions.contractById(act.id)
    // Charged, moved or edited since, here or by the shopper on the store: that stays. Undo stays too: what came after it can be taken back first.
    if (!contract || stampOf(contract) !== made) return { tone: 'warning', title: 'Something else has happened to it since', sub: 'It stays as it is. Open the subscription to see what.' }
    const before = JSON.parse(act.was) as SubscriptionContract
    subscriptions.put(before)
    delete card.undo
    delete card.link
    card.state = 'undone'
    showNow(card, before)
    card.result = before.status === 'Active' ? `Taken back. The next charge is on ${day(before.nextChargeOn!)} again.` : `Taken back: it is ${before.status.toLowerCase()} again.`
    return null
  }

  // ── What its page finishes ─────────────────────────────────────────────────

  const STARTS: Record<SubscriptionStart, { needs: rules.ContractAction; label: string; at: string; there: string; cannot: string }> = {
    cancel: { needs: 'cancel', label: 'Review the cancellation', at: 'at the cancellation', there: 'You choose the reason and confirm it there.', cannot: 'is cancelled already' },
    charge: { needs: 'charge', label: 'Review the charge', at: 'at the charge', there: 'You see what is taken, and confirm it there.', cannot: 'can’t be charged as it stands' },
    retry: { needs: 'retry', label: 'Review the retry', at: 'at the retry', there: 'You see what is taken, and confirm it there.', cannot: 'has no failed renewal' },
    plan: { needs: 'changePlan', label: 'Choose a plan', at: 'at its plans', there: 'You choose the new one there.', cannot: 'can’t change its plan as it stands' },
    quantity: { needs: 'quantity', label: 'Change the quantity', at: 'at the quantity', there: 'You set it there.', cannot: 'can’t change its quantity as it stands' },
    product: { needs: 'swap', label: 'Choose a product', at: 'at the products', there: 'You choose what it sends there.', cannot: 'can’t change its product as it stands' },
    address: { needs: 'address', label: 'Change the address', at: 'at the address', there: 'You change it there.', cannot: 'can’t change its address as it stands' },
  }
  function openAt(ask: Extract<SubscriptionAsk, { job: 'open-subscription' }>): DvIntentResult {
    const permission = ask.start === 'cancel' || ask.start === 'charge' || ask.start === 'retry' ? 'commerce.orders.manage' : 'commerce.orders.edit'
    if (!may(permission)) return say(ask.start === 'cancel' ? 'Your role can’t cancel subscriptions.' : `Your role can’t ${ask.start === 'charge' || ask.start === 'retry' ? 'charge' : 'change'} subscriptions.`)
    const able = (contract: SubscriptionContract) => rules.allowedActions(contract).includes(STARTS[ask.start].needs) || (ask.start === 'charge' && rules.allowedActions(contract).includes('retry'))
    const contract = oneOf(ask, 'Whose subscription do you mean?', able)
    if (isAnswer(contract)) return contract
    // Charging one whose last payment failed is trying that payment again.
    const start = ask.start === 'charge' && contract.status === 'Payment failed' ? 'retry' : ask.start
    const { label, at, there, cannot } = STARTS[start]
    const card = { ...heading(contract), statuses: statusOf(contract), rows: [{ label: 'Next charge', value: ahead(contract) }, { label: 'Per delivery', value: price(contract) }] }
    const about = `Show subscription ${contract.number}`
    if (!able(contract)) return show(`${contract.customer.name}’s subscription ${contract.number} ${cannot}.`, { ...card, button: { label: 'Open subscription', does: 'open', act: openContract(contract) }, state: 'open' }, { about })
    return show(`I’ll open ${contract.customer.name}’s subscription ${contract.number} ${at}. ${there}${ask.unclear ? ` Not filled in: ${quoted(ask.unclear)}.` : ''}`, { ...card, button: { label, does: 'open', act: openContract(contract, start) }, state: 'open' }, { about })
  }

  // ── Applications for a business account ────────────────────────────────────

  const openApplication = (application: TradeApplication): JobAct => ({ kind: 'open-page', routeName: 'WholesaleApplicationDetail', params: { id: application.id } })
  const waitingFor = (application: TradeApplication): string => { const days = daysWaiting(application, today()); return days === null ? '' : days ? `waiting ${count(days, 'day')}` : 'came in today' }
  const applicationRow = (application: TradeApplication): JobItem => ({
    id: `application:${application.id}`, title: businessName(application), subtitle: [applicationNumber(application), applicantName(application), storeName(application.channelId), waitingFor(application)].filter(Boolean).join(' · '),
    statuses: [{ status: applicationStatus(application), type: 'application' }], act: openApplication(application),
  })
  const waitsLongest = (a: TradeApplication, b: TradeApplication) => a.submittedAt.localeCompare(b.submittedAt)
  /** `from`: the store they were made on. */
  function listApplications(ask: Extract<AccountsAsk, { job: 'list-applications' }>, from?: { id: string; name: string }): DvIntentResult {
    const all = records.tradeApplications.value.filter(({ status, channelId }) => status === ask.status && (!from || channelId === from.id)).sort(waitsLongest)
    const state = ask.status === 'Pending' ? '' : ask.status.toLowerCase()
    const on = from ? ` on ${from.name}` : ''
    if (!all.length) return say(ask.status === 'Pending' ? `No application for a business account${on} is waiting.` : `No application is ${state}.`)
    const reply = [
      ask.status === 'Pending' ? `${count(all.length, 'application')} for a business account${on} ${all.length === 1 ? 'waits' : 'wait'} for an answer.` : `${count(all.length, 'application')} ${isAre(all.length)} ${state}.`,
      all.length > SHOWN ? (ask.status === 'Pending' ? 'Here are the ones that have waited longest.' : 'Here are the oldest.') : '',
      ask.all ? 'You approve them one at a time, each on its own page, where you choose the customer group.' : '',
    ].filter(Boolean).join(' ')
    const some = all.slice(0, SHOWN)
    return show(reply, { title: 'Business applications', items: some.map(applicationRow), ...(all.length > SHOWN ? { more: all.length - SHOWN } : {}), button: { label: 'Open applications', does: 'open', act: { kind: 'open-page', routeName: 'WholesaleApplications', query: { tab: ask.status } } }, state: 'open' }, {
      speech: `${reply} ${listed(some.map((application) => businessName(application)))}.`, about: listAbout('Applications', some.map(applicationNumber)),
    })
  }
  function applicationsNamed(which: string): TradeApplication[] {
    if (/^TA-\d+$/.test(which)) return records.tradeApplications.value.filter((application) => applicationNumber(application) === which)
    return records.tradeApplications.value.filter((application) => isCalled(which, businessName(application), application.business.legalName, applicantName(application)))
  }
  function findApplication(ask: Extract<AccountsAsk, { job: 'find-application' }>): DvIntentResult {
    if (ask.decide && !may('commerce.wholesale.manage')) return say(`Your role can’t ${ask.decide} applications.`)
    const waiting = records.tradeApplications.value.filter(isOpen).sort(waitsLongest)
    if (ask.end && !waiting.length) return say('No application for a business account is waiting.')
    const found = ask.end ? [ask.end === 'oldest' ? waiting[0]! : waiting[waiting.length - 1]!] : applicationsNamed(ask.which)
    // "The applications from Torqline": a store, and no business.
    const store = found.length || ask.end ? undefined : channels.channels.find(({ id, name }) => records.tradeApplications.value.some(({ channelId }) => channelId === id) && isCalled(ask.which, name))
    if (store) return listApplications({ job: 'list-applications', status: 'Pending', ...(ask.decide ? { all: true } : {}) }, store)
    // "Riverbend Strength and Harlow Pharmacy": more than one, and one at a time.
    const several = found.length ? [] : ask.which.split(/,| and /i).map((name) => applicationsNamed(name.trim())).filter((some) => some.length === 1).flat()
    // One that waits is what somebody approves.
    const open = several.length > 1 ? several : ask.decide ? found.filter(isOpen) : found
    const [application] = open.length ? open : found
    if (!application) return say(`I can’t find an application ${/^TA-/.test(ask.which) ? ask.which : `from ${ask.which}`} in this account.`)
    const verb = (number: string) => applicationSaid(number, ask.decide)
    if (open.length > 1) {
      const some = open.slice(0, SHOWN)
      const question = several.length > 1 ? `I take these one at a time${ask.decide ? `, each on its own page` : ''}. Which one first?` : `${count(open.length, 'application')} fit ${quoted(ask.which)}. Which one do you mean?`
      const items = some.map((entry) => ({ ...applicationRow(entry), act: { kind: 'answer' as const, request: verb(applicationNumber(entry)) } }))
      return waitFor('which', verb(applicationNumber(application)), show(question, { title: 'Business applications', items, ...(open.length > SHOWN ? { more: open.length - SHOWN } : {}), state: 'open' }, {
        speech: `${question} ${listed(some.map(businessName), 'or')}?`, about: listAbout('Applications', some.map(applicationNumber)),
      }), some.map((entry) => verb(applicationNumber(entry))))
    }
    const name = businessName(application)
    const status = applicationStatus(application)
    const matches = isOpen(application) ? trade.companyMatching(application)?.company.name : undefined
    const reply = ask.decide && isOpen(application)
      ? `I’ll open the application from ${name}. You ${ask.decide === 'approve' ? 'choose the customer group and approve it there' : 'choose the reason and reject it there'}.`
      : `The application from ${name} is ${status.toLowerCase()}${isOpen(application) ? ` and ${waitingFor(application)}` : ''}.${ask.decide ? ` There is nothing to ${ask.decide}.` : ''}`
    return show(`${reply}${matches ? ` It looks to be from ${matches}, a company you have already.` : ''}`, {
      title: name, subtitle: `${applicationNumber(application)} · ${storeName(application.channelId)}`, statuses: [{ status, type: 'application' }],
      rows: [
        { label: 'Applicant', value: applicantName(application) }, { label: 'Industry', value: application.business.industry }, { label: 'Monthly spend', value: application.expectedMonthlySpend ?? '' },
        { label: 'Documents', value: application.documents?.length ? String(application.documents.length) : 'None' },
      ].filter(({ value }) => value),
      button: { label: ask.decide && isOpen(application) ? 'Review the application' : 'Open application', does: 'open', act: openApplication(application) }, state: 'open',
    }, { about: verb(applicationNumber(application)) })
  }

  // ── Trade invoices ─────────────────────────────────────────────────────────

  const stateOf = (invoice: Invoice) => invoiceStatus(invoice, today(), commerce.getOrderById(invoice.orderId)?.paymentStatus === 'Refunded')
  const companyName = (invoice: Invoice) => trade.companyById(invoice.companyId)?.name ?? ''
  const orderNumber = (invoice: Invoice) => invoice.orderNumber ?? `#${invoice.orderId}`
  const openInvoice = (invoice: Invoice): JobAct => ({ kind: 'open-page', routeName: 'TradeInvoices', query: { invoice: `${invoice.channelId}:${invoice.orderId}` } })
  const invoiceRow = (invoice: Invoice): JobItem => ({
    id: `invoice:${invoice.channelId}:${invoice.orderId}`, title: companyName(invoice), subtitle: [invoice.number, orderNumber(invoice), isUnpaid(invoice) ? `due ${invoiceDate(invoice.due)}` : ''].filter(Boolean).join(' · '),
    statuses: [{ status: stateOf(invoice), type: 'invoice' }], act: openInvoice(invoice), figure: formatMoney(amountNow(invoice)),
  })
  /** One sum for each currency: they are never added up. */
  const total = (invoices: readonly Invoice[]): string => listed([...new Set(invoices.map(({ amount }) => amount.currency))].map((currency) => formatMoney(sum(invoices.filter(({ amount }) => amount.currency === currency).map(amountNow), currency))))
  const fitsState = (invoice: Invoice, state: InvoiceState | undefined) => !state || (state === 'unpaid' ? isUnpaid(invoice) : stateOf(invoice) === state)
  const ofCompany = (invoice: Invoice, said: string) => isCalled(said, companyName(invoice))
  function listInvoices(ask: Extract<AccountsAsk, { job: 'list-invoices' }>): DvIntentResult {
    const { state, company } = ask
    const every = records.tradeInvoices.value
    if (!every.length) return say('There are no trade invoices in this account.')
    const theirs = company ? every.filter((invoice) => ofCompany(invoice, company)) : every
    const known = company ? records.tradeCompanies.value.some(({ name }) => isCalled(company, name)) : true
    if (company && !known) return say(`I can’t find a company called ${company} in this account.`)
    const all = theirs.filter((invoice) => fitsState(invoice, state)).sort((a, b) => a.due.localeCompare(b.due))
    const from = company ? ` for ${company}` : ''
    if (!all.length) return say(state === 'unpaid' ? `${company ?? 'Nobody'} owes ${company ? 'nothing' : 'you anything'} on a trade invoice.` : `No ${state ? `${state.toLowerCase()} ` : ''}trade invoice${from ? `${from} is there` : ' is there'}.`)
    const late = all.filter((invoice) => stateOf(invoice) === 'Overdue')
    const lead = state === 'unpaid' ? `${count(all.length, 'invoice')}${from} ${isAre(all.length)} unpaid: ${total(all)} in all${late.length && late.length < all.length ? `, and ${total(late)} of it is overdue` : late.length ? `, and ${late.length === 1 ? 'it is' : 'all of it is'} overdue` : ''}.`
      : state === 'Overdue' ? `${count(all.length, 'invoice')}${from} ${isAre(all.length)} overdue: ${total(all)}.`
        : state ? `${count(all.length, 'invoice')}${from} ${isAre(all.length)} ${state.toLowerCase()}: ${total(all)}.` : `There ${isAre(all.length)} ${count(all.length, 'invoice')}${from}.`
    const some = all.slice(0, SHOWN)
    // Said in full: the page can still be on the tab and the search of the answer before.
    const query = { status: state && state !== 'unpaid' ? state : 'All', q: company ?? '' }
    return show(lead, { title: 'Trade invoices', items: some.map(invoiceRow), ...(all.length > SHOWN ? { more: all.length - SHOWN } : {}), button: { label: 'Open invoices', does: 'open', act: { kind: 'open-page', routeName: 'TradeInvoices', query } }, state: 'open' }, {
      speech: `${lead} ${listed(some.map((invoice) => `${companyName(invoice)}, ${formatMoney(amountNow(invoice))}`))}.`, about: listAbout('Invoices', some.map((invoice) => `${invoice.number} of ${companyName(invoice)}`)),
    })
  }
  function findInvoice(ask: Extract<AccountsAsk, { job: 'find-invoice' }>): DvIntentResult {
    const every = records.tradeInvoices.value.filter(({ number }) => number === ask.number)
    const theirs = ask.company ? every.filter((invoice) => ofCompany(invoice, ask.company!)) : every
    if (!theirs.length) return say(`I can’t find invoice ${ask.number}${ask.company && every.length ? ` for ${ask.company}` : ''} in this account.`)
    // Each store counts its own from 1001. A payment is of one that is not paid.
    const unpaid = ask.pays ? theirs.filter(isUnpaid) : []
    const found = unpaid.length ? unpaid : theirs
    const invoice = found[0]!
    const request = (entry: Invoice) => invoiceSaid(entry.number, companyName(entry), !!ask.pays)
    if (found.length > 1) {
      const question = `${count(found.length, 'store')} have an invoice ${ask.number}. Which one do you mean?`
      return waitFor('which', invoiceSaid(ask.number, '', !!ask.pays), show(question, { title: ask.number, items: found.map((entry) => ({ ...invoiceRow(entry), act: { kind: 'answer' as const, request: request(entry) } })), state: 'open' }, {
        speech: `${question} ${listed(found.map(companyName), 'or')}?`, about: listAbout('Invoices', found.map((entry) => `${entry.number} of ${companyName(entry)}`)),
      }), found.map(request))
    }
    const state = stateOf(invoice)
    const stands = state === 'Paid' ? `was paid on ${invoiceDate(invoice.receipt!.date)}` : state === 'Overdue' ? `is overdue since ${invoiceDate(invoice.due)}` : state === 'Open' ? `is open, and due on ${invoiceDate(invoice.due)}` : `is ${state.toLowerCase()}`
    const pays = ask.pays && isUnpaid(invoice)
    const more = !ask.unclear ? '' : pays ? ` You give the amount there, so ${quoted(ask.unclear)} is not filled in.` : ' I look invoices up and open their payment, and do nothing else with them.'
    return show(`${pays ? `I’ll open invoice ${invoice.number} for ${companyName(invoice)}: ${formatMoney(amountNow(invoice))}. You record the payment there.` : `Invoice ${invoice.number} for ${companyName(invoice)} ${stands}: ${formatMoney(amountNow(invoice))}${isUnpaid(invoice) && invoice.payments?.length ? ` is left of ${formatMoney(invoice.amount)}` : ''}.`}${more}`, {
      title: companyName(invoice), subtitle: `${invoice.number} · ${storeName(invoice.channelId)}`, statuses: [{ status: state, type: 'invoice' }], total: formatMoney(amountNow(invoice)),
      rows: [{ label: 'Order', value: orderNumber(invoice) }, { label: 'Issued', value: invoiceDate(invoice.issued) }, { label: 'Due', value: invoiceDate(invoice.due) }, { label: 'Terms', value: termsLabels[invoice.terms] }],
      button: { label: pays ? 'Record the payment' : 'Open invoice', does: 'open', act: openInvoice(invoice) }, state: 'open',
    }, { about: invoiceSaid(invoice.number, companyName(invoice)) })
  }

  // ── An invitation ──────────────────────────────────────────────────────────

  /** The roles that can be given in this plan. */
  const roles = (): Role[] => rbac.assignableRoles.filter(({ locked }) => !locked).flatMap((group) => group.roles)
  const spoken = (text: string) => words(text).map((word) => word.replace(/^administrators?$/, 'admin').replace(/(?<=\w{3})s$/, ''))
  /** "Stock counter" is one role; "admin" is several. */
  function rolesCalled(said: string, among = roles()): Role[] {
    const wanted = spoken(said).filter((word) => word !== 'role' && word !== 'access')
    const whole = among.filter(({ name }) => spoken(name).join(' ') === wanted.join(' '))
    return whole.length ? whole : wanted.length ? among.filter(({ name }) => { const own = spoken(name); return wanted.every((word) => own.includes(word)) }) : []
  }
  /** Why a role is not among them: the plan does not have it, it is the owner's, or there is none. */
  function elsewhere(said: string): string {
    const locked = rbac.assignableRoles.filter((group) => group.locked)
    const [role] = rolesCalled(said, locked.flatMap((group) => group.roles))
    if (role) return `The role ${role.name} is part of ${locked.find(({ product }) => product === role.product)!.label.replace(/ \(.*\)$/, '')}, which this account does not have.`
    return /^(?:account )?owners?$/i.test(said) ? 'An account has one owner, and that role is not given in an invitation.' : `I can’t find a role called ${quoted(said)}.`
  }
  function invite(ask: Extract<AccountsAsk, { job: 'invite-user' }>): DvIntentResult {
    if (!accounts.canManage || !may('platform.users.create')) return say('Your role can’t invite users. Someone who manages this account can.')
    const users = 'Settings › Users'
    const known = ask.emails.map((email) => rbac.users.find((user) => user.email.toLowerCase() === email)).flatMap((user) => user ?? [])
    const emails = ask.emails.filter((email) => !known.some((user) => user.email.toLowerCase() === email))
    if (ask.emails.length && !emails.length) {
      const [user] = known
      const state = user!.status === 'invited' ? 'has an invitation already' : user!.status === 'deactivated' ? 'was a user, and is deactivated' : 'is a user already'
      return show(known.length > 1 ? `All of them are users or invited already. You change what they can do in ${users}.` : `${user!.email} ${state}. You change what they can do in ${users}.`, { title: 'Users', button: { label: 'Open Users', does: 'open', act: { kind: 'open-page', routeName: 'SettingsUsersPermissions' } }, state: 'open' })
    }
    const found = ask.role ? rolesCalled(ask.role) : []
    // "Stock counter and campaign manager": the form takes more than one.
    const both = ask.role && !found.length && / and |,|&/.test(ask.role) ? ask.role.split(/,|&| and /i).map((part) => rolesCalled(part.trim().replace(/^(?:an?|the) /i, ''))) : []
    const picked = found.length === 1 ? found : both.length > 1 && both.every((some) => some.length === 1) ? both.flat() : []
    const said = inviteSaid({ ...ask, emails, ...(picked.length ? { role: listed(picked.map(({ name }) => name)) } : {}) })
    // The address first: without one there is nobody to invite.
    if (!emails.length) return waitFor('email', said, say(`Which email address should ${ask.name ? `${ask.name}’s` : 'the'} invitation go to?`))
    const note = known.length ? `${listed(known.map(({ email }) => email))} ${isAre(known.length)} in this account already, so I leave ${known.length === 1 ? 'that one' : 'those'} out.` : ''
    if (!picked.length) {
      const some = (found.length ? found : ['role-mcc-stock-counter', 'role-mcc-store-ops', 'role-mmc-marketing-manager', 'role-msc-agent', 'role-analyst', 'role-platform-admin'].flatMap((id) => roles().find((entry) => entry.id === id) ?? [])).slice(0, SHOWN)
      const lead = !ask.role ? '' : found.length ? `${count(found.length, 'role')} fit ${quoted(ask.role)}.` : elsewhere(ask.role)
      const { role: _role, ...rest } = ask
      return waitFor('role', inviteSaid({ ...rest, emails }), say([note, lead, `Which role should ${emails.length === 1 ? emails[0] : 'they'} have?`].filter(Boolean).join(' '), { quickReplies: some.map(({ name }) => chip(name, name, 'user')) }), some.map(({ name }) => name))
    }
    return show([note, `I’ll open the invitation with ${listed(emails)} and ${picked.length > 1 ? 'the roles' : 'the role'} ${listed(picked.map(({ name }) => name))} filled in. You check it and send it there.`].filter(Boolean).join(' '), {
      title: emails.length === 1 ? `Invite ${emails[0]}` : `Invite ${emails.length} people`, subtitle: 'Nothing is sent until you press Send there',
      rows: [...(emails.length > 1 ? [{ label: 'To', value: listed(emails) }] : []), ...picked.flatMap(({ name, description }) => [{ label: 'Role', value: name }, { label: 'Allows', value: description.replace(/\s*\(Provisional\)$/, '') }])],
      button: { label: 'Open the invitation', does: 'open', act: { kind: 'open-invite', emails, roleIds: picked.map(({ id }) => id) } }, state: 'open',
    })
  }

  // ── All of them ────────────────────────────────────────────────────────────

  function prepare(ask: BusinessAsk): DvIntentResult {
    if (ask.job === 'invite-user') return invite(ask)
    if (ask.job === 'list-applications' || ask.job === 'find-application') return !may('commerce.wholesale.view') ? say('Your role can’t see business applications.') : ask.job === 'list-applications' ? listApplications(ask) : findApplication(ask)
    if (ask.job === 'list-invoices' || ask.job === 'find-invoice') return !may('commerce.wholesale.view') ? say('Your role can’t see trade invoices.') : ask.job === 'list-invoices' ? listInvoices(ask) : findInvoice(ask)
    if (!may('commerce.orders.view')) return say('Your role can’t see subscriptions.')
    return ask.job === 'find-subscription' ? find(ask) : ask.job === 'list-subscriptions' ? list(ask) : ask.job === 'open-subscription' ? openAt(ask) : change(ask)
  }
  /** Whether a request read as "maybe" is about something here. */
  function fits(ask: BusinessAsk): boolean {
    if (ask.job === 'find-application') return applicationsNamed(ask.which).length > 0
    if (ask.job === 'list-invoices') return !!ask.company && records.tradeCompanies.value.some(({ name }) => isCalled(ask.company!, name))
    if (ask.job === 'change-subscription' || ask.job === 'open-subscription') return ask.who?.by === 'customer' && heldBy(ask.who.name).length > 0
    return ask.job === 'list-subscriptions' && contracts().length > 0
  }
  return { prepare, fits, confirm, undo }
}
