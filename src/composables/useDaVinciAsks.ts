import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useDaVinciToday } from '@/composables/useDaVinciToday'
import { pageGroupOf, startSuggestions, type AskCan, type AskNeed } from '@/davinci/followUps'
import type { RouteContext } from '@/davinci/promptRouting'
import type { TodayRow } from '@/davinci/today'
import { routeAccess } from '@/router/access'
import { useAccountsStore } from '@/stores/useAccounts'
import { useCommerceStore } from '@/stores/useCommerce'
import { useContactsStore } from '@/stores/useContacts'
import { useRbacStore } from '@/stores/useRbac'

/**
 * What Da Vinci can be asked here: the requests this account's plan, its data and the person's role have an
 * answer for (which ones fit is src/davinci/followUps.ts). A new trial with nothing in it is not sent looking for an order.
 */
export function useDaVinciAsks() {
  const route = useRoute()
  const router = useRouter()
  const accounts = useAccountsStore()
  const commerce = useCommerceStore()
  const contacts = useContactsStore()
  const rbac = useRbacStore()
  const today = useDaVinciToday()

  const can = computed<AskCan>(() => {
    const permissions = rbac.effectivePermissions(rbac.currentUserId)
    const opens = (name: string) => routeAccess(router, accounts, { name, params: { accountId: String(route.params.accountId ?? accounts.activeAccount?.id ?? '') } }).open
    const shop = accounts.hasSubscription('commerce')
    const orders = shop && commerce.orders.length > 0
    const products = shop && commerce.products.length > 0
    const has: Record<AskNeed, boolean> = {
      orders: orders && permissions.has('commerce.orders.view'),
      refunds: orders && permissions.has('commerce.orders.manage'),
      products: products && permissions.has('commerce.products.view'),
      catalog: products && permissions.has('commerce.products.edit') && opens('ProductNew'),
      campaigns: opens('CreateCampaign'),
      segments: contacts.contacts.length > 0 && opens('Segments'),
      journeys: opens('CreateJourney'),
    }
    return new Set((Object.keys(has) as AskNeed[]).filter((need) => has[need]))
  })

  /** For the start of a conversation: what fits the page on screen and is not in the Today shown beside it. */
  const suggestionsFor = (context: RouteContext, shown: readonly TodayRow[]) => startSuggestions(pageGroupOf(route.path), can.value, context, shown)

  return { can, today: today.rows, suggestionsFor }
}
