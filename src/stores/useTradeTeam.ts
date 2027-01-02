import { defineStore } from 'pinia'
import type { Salesperson, TradeBuyer } from '@/b2b/accounts'
import { approversOf, nextRequestNumber } from '@/b2b/approvals'
import type { ApprovalRequest } from '@/b2b/approvals'
import { may, mustAsk, ruleOf } from '@/b2b/buyerRules'
import type { BuyerRight, BuyerRule } from '@/b2b/buyerRules'
import type { Company } from '@/b2b/companies'
import { defaultDeposit } from '@/b2b/deposits'
import type { DepositRule } from '@/b2b/deposits'
import { localDateKey } from '@/maropay/model'
import { parseDecimal, sum, zero } from '@/maropay/money'
import type { Money } from '@/maropay/money'
import { useCommerceStore } from '@/stores/useCommerce'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'

// Who may do what at a company that buys: each buyer's rule, the orders that wait for somebody there, who of the store's
// team looks after it, and the store's deposit. The rules are in src/b2b/; it is all kept with the store's other business
// account records (CompanyRecords).

export const useTradeTeamStore = defineStore('tradeTeam', () => {
  const trade = useTradeAccountsStore()
  const records = (channelId: string) => trade.records[channelId]

  /* ── What a buyer may do ── */

  const ruleFor = (buyer: TradeBuyer): BuyerRule | null => ruleOf(records(buyer.company.channelId)?.buyerRules, buyer)
  const can = (buyer: TradeBuyer, right: BuyerRight): boolean => may(ruleFor(buyer), right)
  function saveRule(buyer: TradeBuyer, rule: BuyerRule): void {
    const data = records(buyer.company.channelId)
    if (data) data.buyerRules = { ...data.buyerRules, [buyer.id]: { ...rule, rights: [...rule.rights] } }
  }
  /** What a buyer ordered for a company since the first of this month, cancelled orders left out. */
  function spentThisMonth(buyer: TradeBuyer, currency: string): Money {
    const month = localDateKey(Date.now()).slice(0, 7)
    const email = buyer.email.toLowerCase()
    return sum(useCommerceStore().orders.filter((order) => order.channelId === buyer.company.channelId && order.companyId === buyer.companyId && order.date.startsWith(month) && order.status !== 'Cancelled' && order.customer.email.toLowerCase() === email)
      .map((order) => parseDecimal(order.total, currency) ?? zero(currency)), currency)
  }
  const asksFor = (buyer: TradeBuyer, total: Money) => mustAsk(ruleFor(buyer), total, spentThisMonth(buyer, total.currency))

  /* ── Orders that wait for somebody at the company ── */

  const requestsOn = (channelId: string): ApprovalRequest[] => records(channelId)?.approvals ?? []
  const approvers = (request: Pick<ApprovalRequest, 'companyId' | 'buyer'>): TradeBuyer[] => {
    const company = trade.companyById(request.companyId)
    return company ? approversOf(request, trade.members(company), trade.adminFor(company), (buyer) => can(buyer, 'approve')) : []
  }
  /** Those a buyer sees: what they asked, and what they may decide. What waits comes first. */
  const requestsOf = (buyer: TradeBuyer): ApprovalRequest[] => requestsOn(buyer.company.channelId).filter((request) => request.buyer.id === buyer.id || approvers(request).some(({ id }) => id === buyer.id))
    .sort((a, b) => Number(b.status === 'Waiting') - Number(a.status === 'Waiting') || b.askedAt.localeCompare(a.askedAt))
  function ask(buyer: TradeBuyer, request: Pick<ApprovalRequest, 'lines' | 'poNumber' | 'own' | 'note' | 'why'>): ApprovalRequest | undefined {
    const data = records(buyer.company.channelId)
    if (!data) return
    const made: ApprovalRequest = { id: `request-${crypto.randomUUID()}`, number: nextRequestNumber(data.approvals ?? []), channelId: buyer.company.channelId, companyId: buyer.companyId, buyer: { id: buyer.id, name: buyer.name, email: buyer.email }, status: 'Waiting', askedAt: new Date().toISOString(), ...request, note: request.note.trim(), poNumber: request.poNumber.trim() }
    data.approvals = [made, ...(data.approvals ?? [])]
    return made
  }
  function change(request: ApprovalRequest, part: Partial<ApprovalRequest>): void {
    const mine = records(request.channelId)?.approvals?.find(({ id }) => id === request.id)
    if (mine) Object.assign(mine, part)
  }
  const decide = (request: ApprovalRequest, by: TradeBuyer, decision: Pick<ApprovalRequest, 'status' | 'reason' | 'orderId'>): void => change(request, { ...decision, decidedBy: by.name, decidedAt: new Date().toISOString() })
  const placed = (request: ApprovalRequest, orderId: number): void => change(request, { orderId })

  /* ── Who looks after a company ── */

  /** A location has the one of the whole business, unless it has its own. */
  const salespersonOf = (company: Company): Salesperson | undefined => { const sales = records(company.channelId)?.sales; return sales?.[company.id] ?? (company.parentId ? sales?.[company.parentId] : undefined) }
  function assign(companies: readonly Company[], person: Salesperson | null): void {
    for (const company of companies) {
      const data = records(company.channelId)
      if (!data) continue
      const { [company.id]: _was, ...others } = data.sales ?? {}
      data.sales = person ? { ...others, [company.id]: { id: person.id, name: person.name } } : others
    }
  }

  /* ── Deposit ── */

  const depositOf = (channelId: string): DepositRule => records(channelId)?.deposit ?? defaultDeposit
  function saveDeposit(channelId: string, rule: DepositRule): void {
    const data = records(channelId)
    if (data) data.deposit = { ...rule, collections: [...rule.collections] }
  }

  return { ruleFor, can, saveRule, spentThisMonth, asksFor, requestsOn, requestsOf, approvers, ask, decide, placed, salespersonOf, assign, depositOf, saveDeposit }
})
