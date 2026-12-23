// Where the plan screens (Plans, Account & Billing, the trial-ended page, Get started, a locked
// Merchandising page, the trial's banner and chip) send someone: one place that says so, so the same
// screens can sit in another frame. This app links by route name. The replica of the current live app
// (`/current`) shows these screens for an account someone signed up for and provides its own
// addresses (src/current/kit/plgLinks.ts), so a link there stays inside the replica.
//
// Sign-up and checkout are full pages both apps share, as on live, where Identity and Chargebee host
// them. The order carries what checkout needs to lead back: `back` (the plans page) and `landing`
// (where paying leads when no page was asked for).
import { inject, provide, type InjectionKey } from 'vue'
import type { LocationQueryRaw, RouteLocationRaw } from 'vue-router'
import type { OnboardingTask } from '@/stores/useOnboarding'

/** A link as the router and a page header's back link both take it: an address, a named route, or a path with a query. */
export type PlgLink =
  | string
  | { name: string; params: Record<string, string>; query?: LocationQueryRaw }
  | { path: string; query?: LocationQueryRaw }

export interface PlgLinks {
  dashboard(accountId: string): PlgLink
  getStarted(accountId: string): PlgLink
  plans(accountId: string, query?: LocationQueryRaw): PlgLink
  checkout(accountId: string, order: LocationQueryRaw): PlgLink
  billing(accountId: string): PlgLink
  trialEnded(accountId: string): PlgLink
  /** A store's Merchandising overview. */
  merchandising(accountId: string, channelId: string): PlgLink
  /** Where a web store is made. */
  newStore(accountId: string): PlgLink
  /** A setup task's page, given this app's own; undefined where the frame has none. */
  task(accountId: string, task: OnboardingTask, here: RouteLocationRaw): RouteLocationRaw | undefined
}

const APP_LINKS: PlgLinks = {
  dashboard: (accountId) => ({ name: 'Dashboard', params: { accountId } }),
  getStarted: (accountId) => ({ name: 'GetStarted', params: { accountId } }),
  plans: (accountId, query) => ({ name: 'Plans', params: { accountId }, query }),
  checkout: (accountId, order) => ({ name: 'Checkout', params: { accountId }, query: order }),
  billing: (accountId) => ({ name: 'Billing', params: { accountId } }),
  trialEnded: (accountId) => ({ name: 'TrialEnded', params: { accountId } }),
  merchandising: (accountId, channelId) => ({ name: 'MerchandisingChannelOverview', params: { accountId, channelId } }),
  newStore: (accountId) => ({ name: 'CreateSalesChannel', params: { accountId } }),
  task: (_accountId, _task, here) => here,
}

const PLG_LINKS: InjectionKey<PlgLinks> = Symbol('plg-links')

/** The plan screens' links: this app's own unless a frame above provides others. */
export const usePlgLinks = (): PlgLinks => inject(PLG_LINKS, APP_LINKS)

/** Give every plan screen below this component other addresses. */
export const providePlgLinks = (links: PlgLinks): void => provide(PLG_LINKS, links)
