import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { useDaVinciToday } from '@/composables/useDaVinciToday'
import { pageGroupOf, startSuggestions, type AskCan, type AskNeed } from '@/davinci/followUps'
import type { RouteContext } from '@/davinci/promptRouting'
import type { TodayRow } from '@/davinci/today'
import { routeAccess } from '@/router/access'
import { hasResults } from '@/marketing/campaignRules'
import { useAccountsStore } from '@/stores/useAccounts'
import { useCampaignsStore } from '@/stores/useCampaigns'
import { usePlgStore } from '@/stores/usePlg'
import { useTicketsStore } from '@/stores/useTickets'
import { useRbacStore } from '@/stores/useRbac'

/**
 * What Da Vinci can be asked here: the requests this account's plan, its data and the person's role have an
 * answer for (which ones fit is src/davinci/followUps.ts). A new trial with nothing in it is not sent looking for an order.
 */
export function useDaVinciAsks() {
  const route = useRoute()
  const router = useRouter()
  const accounts = useAccountsStore()
  const accountId = () => String(route.params.accountId ?? accounts.activeId)
  const records = useAccountRecords(accountId)
  const rbac = useRbacStore()
  const campaigns = useCampaignsStore()
  const today = useDaVinciToday()

  /** What can be asked about tickets: of the one that is open, or of the inbox. */
  function tickets(permissions: ReadonlySet<string>): Record<'tickets' | 'answers' | 'openTicket' | 'answerHere', boolean> {
    const store = useTicketsStore()
    const seen = accounts.hasSubscription('service') && permissions.has('service.tickets.view') && store.visibleTickets.length > 0
    const id = route.name === 'TicketDetail' ? route.params.id : route.name === 'Tickets' ? route.query.selected : undefined
    const answers = seen && permissions.has('service.tickets.edit')
    const ticket = id ? store.find(Number(id)) : undefined
    return { tickets: seen, answers, openTicket: seen && !!ticket, answerHere: answers && ticket?.folder === 'inbox' }
  }

  const can = computed<AskCan>(() => {
    const permissions = rbac.effectivePermissions(rbac.currentUserId)
    const opens = (name: string) => routeAccess(router, accounts, { name, params: { accountId: accountId() } }).open
    const shop = accounts.hasAnySubscription(['commerce', 'retail'])
    const orders = shop && records.orders.value.length > 0
    const products = shop && records.products.value.length > 0
    const has: Record<AskNeed, boolean> = {
      orders: orders && permissions.has('commerce.orders.view'),
      shipping: orders && permissions.has('commerce.orders.view') && permissions.has('commerce.fulfillment.manage'),
      refunds: orders && permissions.has('commerce.orders.manage'),
      drafts: orders && products && permissions.has('commerce.orders.view') && (permissions.has('commerce.orders.edit') || permissions.has('commerce.orders.create')),
      products: products && permissions.has('commerce.products.view'),
      catalog: products && permissions.has('commerce.products.edit') && opens('ProductNew'),
      // Somewhere to move it to: an account that starts has one place.
      stock: products && !records.own.value && permissions.has('commerce.products.view') && permissions.has('commerce.inventory.manage'),
      campaigns: opens('CreateCampaign'),
      segments: records.contacts.value.length > 0 && opens('Segments'),
      journeys: opens('CreateJourney'),
      results: permissions.has('marketing.campaigns.view') && campaigns.campaigns.filter(hasResults).length > 1,
      running: permissions.has('marketing.journeys.manage') && campaigns.journeys.some(({ status }) => status === 'Active'),
      // My VIPs and my lapsed buyers are segments the demo company has.
      texts: !records.own.value && permissions.has('marketing.campaigns.create') && usePlgStore().entitlements.sms,
      export: !records.own.value && permissions.has('marketing.audience.view'),
      ...tickets(permissions),
      subscriptions: shop && records.subscriptions.value.length > 0 && permissions.has('commerce.orders.view'),
      subscribed: shop && records.subscriptions.value.some(({ status }) => status === 'Active') && permissions.has('commerce.orders.edit'),
      openSubscription: shop && permissions.has('commerce.orders.edit') && route.name === 'SubscriptionDetail' && records.subscriptions.value.some(({ id, status }) => id === route.params.subscriptionId && status === 'Active'),
      applications: opens('WholesaleApplications') && records.tradeApplications.value.length > 0 && permissions.has('commerce.wholesale.view'),
      invoices: opens('TradeInvoices') && records.tradeInvoices.value.length > 0 && permissions.has('commerce.wholesale.view'),
      invites: accounts.canManage && permissions.has('platform.users.create'),
    }
    return new Set((Object.keys(has) as AskNeed[]).filter((need) => has[need]))
  })

  /** For the start of a conversation: what fits the page on screen and is not in the Today shown beside it. */
  const suggestionsFor = (context: RouteContext, shown: readonly TodayRow[]) => startSuggestions(pageGroupOf(route.path), can.value, context, shown)

  return { can, today: today.rows, suggestionsFor }
}
