// Where the target app's Service screens link while they are shown in the replica (the product
// owner's ask, 17 Dec 2026: Service and ticketing are the target's): the replica's own addresses, so
// nothing leaves /current. An order opens Sales Orders: a ticket's order is the target store's, and
// the replica's order page holds other orders.
import type { ServiceLinks } from '@/composables/useServiceLinks'
import { cur } from '../paths'

export const CURRENT_SERVICE_LINKS: ServiceLinks = {
  tickets: (accountId, query) => ({ path: cur(`/service/${accountId}/tickets`), query }),
  ticketCreate: (accountId) => cur(`/service/${accountId}/tickets/create-new`),
  ticket: (accountId, id, query) => ({ path: cur(`/service/${accountId}/tickets/${id}`), query }),
  contactCreate: (accountId) => cur(`/accounts/${accountId}/contact/new`),
  contacts: (accountId) => cur(`/accounts/${accountId}/contacts`),
  order: (accountId) => cur(`/commerce/${accountId}/orders`),
  inboxes: (accountId) => cur(`/service/${accountId}/settings/inboxes`),
  inboxCreate: (accountId) => cur(`/service/${accountId}/settings/inboxes/create`),
  inbox: (accountId, inboxId, tab) => ({ path: cur(`/service/${accountId}/settings/inboxes/${inboxId}`), query: tab ? { tab } : undefined }),
  replyTemplates: (accountId) => cur(`/service/${accountId}/settings/reply-templates`),
  users: (accountId) => cur(`/accounts/${accountId}/users-&-permissions`),
}
