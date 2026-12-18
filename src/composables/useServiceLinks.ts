// Where the Service screens (tickets and their settings) send someone: one place that says so, so
// the same screens can sit in another frame. This app links by route name. The replica of the
// current live app (`/current`) shows these screens too and provides its own addresses
// (src/current/kit/serviceLinks.ts), so a link there stays inside the replica.
import { inject, provide, type InjectionKey } from 'vue'
import type { LocationQueryRaw } from 'vue-router'

/** A link as the router and a page header's back link both take it: an address, a named route or a path with a query. */
export type ServiceLink =
  | string
  | { name: string; params: Record<string, string>; query?: LocationQueryRaw }
  | { path: string; query?: LocationQueryRaw }

export interface ServiceLinks {
  /** The ticket list, with the list's own query (inbox, view, filters, the selected ticket). */
  tickets(accountId: string, query?: LocationQueryRaw): ServiceLink
  ticketCreate(accountId: string): ServiceLink
  /** A ticket on its own page; the list's query rides along so Back returns to that list. */
  ticket(accountId: string, id: string, query?: LocationQueryRaw): ServiceLink
  contactCreate(accountId: string): ServiceLink
  contacts(accountId: string): ServiceLink
  /** An order in Commerce. */
  order(accountId: string, orderId: string): ServiceLink
  inboxes(accountId: string): ServiceLink
  inboxCreate(accountId: string): ServiceLink
  inbox(accountId: string, inboxId: string, tab?: string): ServiceLink
  replyTemplates(accountId: string): ServiceLink
  /** Users and permissions, where an agent's account is managed. */
  users(accountId: string): ServiceLink
}

const named = (name: string, accountId: string, params: Record<string, string> = {}, query?: LocationQueryRaw): ServiceLink =>
  ({ name, params: { accountId, ...params }, query })

const APP_LINKS: ServiceLinks = {
  tickets: (accountId, query) => named('Tickets', accountId, {}, query),
  ticketCreate: (accountId) => named('TicketCreate', accountId),
  ticket: (accountId, id, query) => named('TicketDetail', accountId, { id }, query),
  contactCreate: (accountId) => named('CreateContact', accountId),
  contacts: (accountId) => named('AllContacts', accountId),
  order: (accountId, orderId) => named('OrderDetail', accountId, { orderId }),
  inboxes: (accountId) => named('SettingsServiceInboxes', accountId),
  inboxCreate: (accountId) => named('SettingsServiceInboxCreate', accountId),
  inbox: (accountId, inboxId, tab) => named('SettingsServiceInbox', accountId, { inboxId }, tab ? { tab } : undefined),
  replyTemplates: (accountId) => named('SettingsServiceReplyTemplates', accountId),
  users: (accountId) => named('SettingsUsersPermissions', accountId),
}

const SERVICE_LINKS: InjectionKey<ServiceLinks> = Symbol('service-links')

/** The Service screens' links: this app's own unless a frame above provides others. */
export const useServiceLinks = (): ServiceLinks => inject(SERVICE_LINKS, APP_LINKS)

/** Give every Service screen below this component other addresses. */
export const provideServiceLinks = (links: ServiceLinks): void => provide(SERVICE_LINKS, links)
