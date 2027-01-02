import { defineStore } from 'pinia'
import type { InboxOrder, TradeBuyer } from '@/b2b/accounts'
import type { EmailedOrder } from '@/b2b/emailOrder'
import type { AccountingLink } from '@/b2b/accounting'
import { defaultCreditPolicy } from '@/b2b/invoices'
import type { CreditPolicy } from '@/b2b/invoices'
import { fieldsOn } from '@/b2b/ownFields'
import type { HiddenWays } from '@/b2b/payWays'
import { defaultReminders } from '@/b2b/reminders'
import type { ReminderRules } from '@/b2b/reminders'
import type { FieldPlace, OwnField } from '@/b2b/ownFields'
import { nextQuoteNumber } from '@/b2b/quotes'
import type { Quote } from '@/b2b/quotes'
import type { RepeatOrder } from '@/b2b/repeatOrders'
import { listsFor } from '@/b2b/savedLists'
import type { SavedList } from '@/b2b/savedLists'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import { useUserProfile } from '@/stores/useUserProfile'

// What business buyers and staff work through on a store: saved lists, quotes, repeat orders, the store's own fields and
// the orders that came by email. The rules are in src/b2b/; everything is kept with the store's other business account
// records (CompanyRecords), so a reload, another tab and "Restore original store" treat it like them.

const newId = (kind: string): string => `${kind}-${crypto.randomUUID()}`
const now = (): string => new Date().toISOString()

export const useTradeDeskStore = defineStore('tradeDesk', () => {
  const trade = useTradeAccountsStore()
  const records = (channelId: string) => trade.records[channelId]

  /* ── Saved lists ── */

  const listsOf = (buyer: TradeBuyer): SavedList[] => listsFor(records(buyer.company.channelId)?.lists ?? [], buyer.companyId, buyer.email)
  const allLists = (channelId: string): SavedList[] => records(channelId)?.lists ?? []
  function saveList(buyer: TradeBuyer, list: Pick<SavedList, 'name' | 'shared' | 'lines'> & { id?: string }): SavedList | undefined {
    const data = records(buyer.company.channelId)
    if (!data) return
    const before = data.lists?.find(({ id }) => id === list.id)
    const kept: SavedList = { id: before?.id ?? newId('list'), companyId: buyer.companyId, by: before?.by ?? buyer.email, byName: before?.byName ?? buyer.name, updatedAt: now(), ...(before?.usedAt && { usedAt: before.usedAt }), name: list.name.trim(), shared: list.shared, lines: list.lines.map((line) => ({ ...line })) }
    data.lists = before ? data.lists!.map((one) => (one.id === kept.id ? kept : one)) : [kept, ...(data.lists ?? [])]
    return kept
  }
  function removeList(channelId: string, id: string): void {
    const data = records(channelId)
    if (data) data.lists = (data.lists ?? []).filter((list) => list.id !== id)
  }
  function usedList(channelId: string, id: string): void {
    const list = records(channelId)?.lists?.find((one) => one.id === id)
    if (list) list.usedAt = now()
  }

  /* ── Quotes ── */

  const quotesOn = (channelId: string): Quote[] => records(channelId)?.quotes ?? []
  const quoteById = (channelId: string, id: string): Quote | undefined => quotesOn(channelId).find((quote) => quote.id === id || quote.number === id)
  /** A buyer's quotes; a company admin has those of every location. */
  const quotesOf = (buyer: TradeBuyer): Quote[] => quotesOn(buyer.company.channelId)
    .filter((quote) => quote.companyId === buyer.companyId || (buyer.isCompanyAdmin && trade.companyById(quote.companyId)?.parentId === buyer.companyId))
    .sort((a, b) => b.askedAt.localeCompare(a.askedAt))
  function askQuote(buyer: TradeBuyer, ask: Pick<Quote, 'lines' | 'note' | 'own'>): Quote | undefined {
    const data = records(buyer.company.channelId)
    if (!data) return
    const quote: Quote = { id: newId('quote'), number: nextQuoteNumber(data.quotes ?? []), channelId: buyer.company.channelId, companyId: buyer.companyId, buyer: { name: buyer.name, email: buyer.email }, status: 'Requested', askedAt: now(), ...ask, note: ask.note.trim() }
    data.quotes = [quote, ...(data.quotes ?? [])]
    return quote
  }
  function changeQuote(quote: Quote, change: Partial<Quote>): void {
    const mine = records(quote.channelId)?.quotes?.find(({ id }) => id === quote.id)
    if (mine) Object.assign(mine, change)
  }
  const sendQuote = (quote: Quote, offer: Pick<Quote, 'lines' | 'validUntil' | 'reply' | 'deposit'>): void => changeQuote(quote, { ...offer, status: 'Sent', sentAt: now(), sentBy: useUserProfile().isGuest ? undefined : useUserProfile().displayName })
  const declineQuote = (quote: Quote, closedBy: 'store' | 'buyer', reason: string): void => changeQuote(quote, { status: 'Declined', closedBy, closedAt: now(), ...(reason.trim() && { reason: reason.trim() }) })
  const orderedQuote = (quote: Quote, orderId: number): void => changeQuote(quote, { status: 'Ordered', orderId, closedAt: now() })

  /* ── Repeat orders ── */

  const repeatsOn = (channelId: string, companyId?: string): RepeatOrder[] => (records(channelId)?.repeats ?? []).filter((one) => !companyId || one.companyId === companyId)
  function saveRepeat(channelId: string, order: RepeatOrder | Omit<RepeatOrder, 'id'>): void {
    const data = records(channelId)
    if (!data) return
    const id = 'id' in order ? order.id : newId('repeat')
    const kept = { ...order, id }
    data.repeats = data.repeats?.some((one) => one.id === id) ? data.repeats.map((one) => (one.id === id ? kept : one)) : [kept, ...(data.repeats ?? [])]
  }

  /* ── The store's own fields ── */

  const fieldsFor = (channelId: string, on: FieldPlace, buyerOnly = false): OwnField[] => fieldsOn(records(channelId)?.fields ?? [], on, buyerOnly)
  const allFields = (channelId: string): OwnField[] => records(channelId)?.fields ?? []
  function saveField(channelId: string, field: Omit<OwnField, 'id'> & { id?: string }): void {
    const data = records(channelId)
    if (!data) return
    const kept: OwnField = { ...field, id: field.id ?? newId('field'), label: field.label.trim() }
    data.fields = data.fields?.some(({ id }) => id === kept.id) ? data.fields.map((one) => (one.id === kept.id ? kept : one)) : [...(data.fields ?? []), kept]
  }
  function removeField(channelId: string, id: string): void {
    const data = records(channelId)
    if (data) data.fields = (data.fields ?? []).filter((field) => field.id !== id)
  }
  const companyValues = (channelId: string, companyId: string): Record<string, string> => records(channelId)?.own?.[companyId] ?? {}
  function saveCompanyValues(channelId: string, companyId: string, values: Record<string, string>): void {
    const data = records(channelId)
    if (data) data.own = { ...data.own, [companyId]: { ...values } }
  }

  /* ── Orders that came by email ── */

  const inboxOf = (channelId: string): InboxOrder[] => records(channelId)?.inbox ?? []
  function addEmail(channelId: string, email: Omit<EmailedOrder, 'id' | 'at'>): string {
    const id = newId('mail')
    const data = records(channelId)
    if (data) data.inbox = [{ email: { ...email, id, at: now() } }, ...(data.inbox ?? [])]
    return id
  }
  function settleEmail(channelId: string, id: string, change: Omit<InboxOrder, 'email'>): void {
    const data = records(channelId)
    if (data) data.inbox = (data.inbox ?? []).map((one) => (one.email.id === id ? { email: one.email, ...change } : one))
  }

  /* ── Money: over the limit, ways to pay, reminders, the books ── */

  const policyOf = (channelId: string): CreditPolicy => records(channelId)?.credit ?? defaultCreditPolicy
  function savePolicy(channelId: string, policy: CreditPolicy): void {
    const data = records(channelId)
    if (data) data.credit = { ...policy }
  }
  const hiddenWaysOf = (channelId: string): HiddenWays => records(channelId)?.hiddenWays ?? {}
  function saveHiddenWays(channelId: string, hidden: HiddenWays): void {
    const data = records(channelId)
    if (data) data.hiddenWays = Object.fromEntries(Object.entries(hidden).map(([group, ways]) => [group, [...ways]]))
  }
  const remindersOf = (channelId: string): ReminderRules => records(channelId)?.reminders ?? defaultReminders
  function saveReminders(channelId: string, rules: ReminderRules): void {
    const data = records(channelId)
    if (data) data.reminders = { ...rules, days: [...rules.days].sort((a, b) => a - b), skip: [...rules.skip] }
  }
  const booksOf = (channelId: string): AccountingLink | undefined => records(channelId)?.books ?? undefined
  function saveBooks(channelId: string, link: AccountingLink | null): void {
    const data = records(channelId)
    if (data) data.books = link && { ...link }
  }

  return {
    policyOf, savePolicy, hiddenWaysOf, saveHiddenWays, remindersOf, saveReminders, booksOf, saveBooks,
    listsOf, allLists, saveList, removeList, usedList,
    quotesOn, quoteById, quotesOf, askQuote, sendQuote, declineQuote, orderedQuote,
    repeatsOn, saveRepeat,
    fieldsFor, allFields, saveField, removeField, companyValues, saveCompanyValues,
    inboxOf, addEmail, settleEmail,
  }
})
