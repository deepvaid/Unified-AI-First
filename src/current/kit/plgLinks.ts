// Where the target app's plan screens link while they are shown in the replica, for an account someone
// signed up for: the replica's own addresses, so nothing leaves /current. Checkout is the one page the
// two apps share (paths.ts checkoutUrl): the order says where it came from and where paying leads.
import type { PlgLinks } from '@/composables/usePlgLinks'
import { checkoutUrl, cur } from '../paths'

/** The replica's page for a setup task. One left out has no page here that does what the task asks. */
const TASK_PAGES: Record<string, (accountId: string) => string> = {
  'sending-domain': (id) => cur(`/accounts/${id}/settings/sending-domains`),
  'link-tracking': (id) => cur(`/accounts/${id}/settings/link-tracking-domains`),
  'inventory-location': (id) => cur(`/commerce/${id}/settings/locations`),
  'first-product': (id) => cur(`/commerce/${id}/products/new`),
  'store-branding': (id) => cur(`/commerce/${id}/settings/account-configuration`),
  theme: (id) => cur(`/commerce/${id}/sales-channel`),
  shipping: (id) => cur(`/commerce/${id}/settings/shipping-options/shipping-zones`),
  taxes: (id) => cur(`/commerce/${id}/settings/taxes`),
  payments: (id) => cur(`/commerce/${id}/retail/payments`),
  domain: (id) => cur(`/commerce/${id}/settings/custom-domains`),
  'first-list': (id) => cur(`/accounts/${id}/lists`),
  'add-contacts': (id) => cur(`/accounts/${id}/contacts`),
  'first-email': (id) => cur(`/accounts/${id}/campaigns/new/email`),
  'first-campaign': (id) => cur(`/accounts/${id}/campaigns/new`),
  'support-inbox': (id) => cur(`/service/${id}/settings/inboxes`),
  'first-ticket': (id) => cur(`/service/${id}/tickets/create-new`),
}

const storeHome = (accountId: string, channelId: string) => cur(`/merchandise/${accountId}/stores/${channelId}/home`)

/** `storeOf`: the account's own store, which searching it and paying lead to. */
export function currentPlgLinks(storeOf: (accountId: string) => string | undefined): PlgLinks {
  const billing = (accountId: string) => cur(`/accounts/${accountId}/account-&-billing`)
  return {
    dashboard: (accountId) => cur(`/accounts/${accountId}/dashboard`),
    getStarted: (accountId) => cur(`/accounts/${accountId}/onboarding`),
    plans: (accountId, query) => ({ path: cur(`/accounts/${accountId}/plans`), query }),
    checkout: (accountId, order) => ({
      path: checkoutUrl(accountId),
      query: { ...order, back: cur(`/accounts/${accountId}/plans`), landing: (order.commerce || order.merchandising) && storeOf(accountId) ? storeHome(accountId, storeOf(accountId)!) : billing(accountId) },
    }),
    billing,
    trialEnded: (accountId) => cur(`/accounts/${accountId}/trial-ended`),
    merchandising: storeHome,
    newStore: (accountId) => cur(`/commerce/${accountId}/sales-channel/new`),
    task: (accountId, task) => {
      const store = storeOf(accountId)
      if (task.id === 'store-search') return store ? cur(`/merchandise/${accountId}/stores/${store}/search/preview`) : undefined
      return TASK_PAGES[task.id]?.(accountId)
    },
  }
}
