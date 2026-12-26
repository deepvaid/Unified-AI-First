import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAccountRecords } from '@/composables/useAccountRecords'
import { useDaVinciToday } from '@/composables/useDaVinciToday'
import { pageGroupOf, startSuggestions, type AskCan, type AskNeed } from '@/davinci/followUps'
import type { RouteContext } from '@/davinci/promptRouting'
import type { TodayRow } from '@/davinci/today'
import { routeAccess } from '@/router/access'
import { useAccountsStore } from '@/stores/useAccounts'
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
  const today = useDaVinciToday()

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
    }
    return new Set((Object.keys(has) as AskNeed[]).filter((need) => has[need]))
  })

  /** For the start of a conversation: what fits the page on screen and is not in the Today shown beside it. */
  const suggestionsFor = (context: RouteContext, shown: readonly TodayRow[]) => startSuggestions(pageGroupOf(route.path), can.value, context, shown)

  return { can, today: today.rows, suggestionsFor }
}
