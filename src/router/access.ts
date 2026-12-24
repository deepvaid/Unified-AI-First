// Whether the account may open a page: the one rule, used by the router's own gate and by
// anything that offers a page before going there (Da Vinci's places and its cards' buttons).
// A page is gated by its route's `meta.requires` (one subscription) or `meta.requiresAny`
// (any of several); a menu may ask for more beside that (`needs`). Marketing and Service pages
// have `meta.clouds`, which closes them only once an account's trial has ended and its plan holds
// none of them. Sample accounts have no trial, so they keep them. No store is imported
// here, only its type, so the router can use it without a cycle.

import type { RouteLocationRaw, RouteMeta, Router } from 'vue-router'
import type { SubscriptionKey } from '@/stores/useAccounts'

/** What each subscription is called, as the plans page names the clouds. */
export const CLOUD_NAMES: Record<SubscriptionKey, string> = {
  commerce: 'Commerce Cloud',
  retail: 'Retail Cloud',
  marketing: 'Marketing Cloud',
  analytics: 'Analytics',
  service: 'Service Cloud',
  davinci: 'Da Vinci',
}

/** "Commerce Cloud", or "Commerce Cloud or Retail Cloud" when any one of them would do. */
export function cloudsNamed(keys: readonly SubscriptionKey[]): string {
  return keys.map((key) => CLOUD_NAMES[key]).join(' or ')
}

/** The part of the accounts store this reads: what the active account subscribes to. */
export interface Subscriptions {
  hasSubscription(key: SubscriptionKey): boolean
  hasAnySubscription(keys: SubscriptionKey[]): boolean
  /** The account someone signed up for has had its trial, and the trial is over. */
  trialEnded?: boolean
}

export interface RouteAccess {
  open: boolean
  /** The subscriptions any one of which would open it. Empty when it is open, and when there is no such page. */
  missing: SubscriptionKey[]
}

const OPEN: RouteAccess = { open: true, missing: [] }

/** A route's own gate, in the order the router checks it: `requiresAny`, `requires`, then `clouds`. */
export function metaAccess(meta: RouteMeta, accounts: Subscriptions): RouteAccess {
  if (meta.requiresAny && !accounts.hasAnySubscription(meta.requiresAny)) return { open: false, missing: [...meta.requiresAny] }
  if (meta.requires && !accounts.hasSubscription(meta.requires)) return { open: false, missing: [meta.requires] }
  if (meta.clouds && accounts.trialEnded && !accounts.hasAnySubscription(meta.clouds)) return { open: false, missing: [...meta.clouds] }
  return OPEN
}

/**
 * Whether the active account may open `target` (a path, or a named route with its params):
 * the route's own gate, then `needs`, what a menu asks for beside it. A target that is no
 * page of the app is not open, and nothing is missing for it.
 */
export function routeAccess(router: Router, accounts: Subscriptions, target: RouteLocationRaw, needs?: SubscriptionKey | SubscriptionKey[]): RouteAccess {
  let meta: RouteMeta
  try {
    const resolved = router.resolve(target)
    if (!resolved.matched.length) return { open: false, missing: [] }
    meta = resolved.meta
  } catch {
    return { open: false, missing: [] }
  }
  const gate = metaAccess(meta, accounts)
  if (!gate.open) return gate
  const wanted = needs === undefined ? [] : Array.isArray(needs) ? needs : [needs]
  return wanted.length && !accounts.hasAnySubscription(wanted) ? { open: false, missing: wanted } : OPEN
}
