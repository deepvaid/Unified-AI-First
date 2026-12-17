// The sample account's cloud subscriptions, and the dashboards they give it. One list read by
// Account & Billing (its Overview and Subscriptions tab), the left menu's Dashboard options and the
// Dashboard's title switcher, so a cloud the account does not have is gone from all three at once.
// Fictional: the plans and dates are invented. Pure: no Vue and no `@/` imports, because the menu
// (and through it the route table) reads it.

export interface CloudSubscription {
  name: string
  /** As the Usage tab's radios print it, lowercase. */
  key: string
  plan: string
  icon: string
  start: Date
  next: Date
}

export const SUBSCRIPTIONS: CloudSubscription[] = [
  { name: 'Marketing Cloud', key: 'marketing', plan: 'Enterprise', icon: 'send', start: new Date(2026, 2, 4), next: new Date(2027, 0, 4) },
  { name: 'Commerce Cloud', key: 'commerce', plan: 'Professional', icon: 'shopping-cart', start: new Date(2026, 0, 12), next: new Date(2027, 0, 12) },
  { name: 'Service Cloud', key: 'service', plan: 'Essential', icon: 'message-circle', start: new Date(2026, 5, 18), next: new Date(2026, 11, 18) },
  { name: 'Retail Cloud', key: 'retail', plan: 'Professional', icon: 'store', start: new Date(2026, 8, 1), next: new Date(2027, 0, 1) },
]

export type DashboardKey = 'marketing' | 'service' | 'commerce' | 'retail'

export interface DashboardOption {
  key: DashboardKey
  label: string
  /** The menu's own icon for the cloud. */
  icon: string
}

/**
 * Every dashboard, in the order the menu and the switcher list them: Commerce first, the one
 * Dashboard opens on (the product owner's order, 17 Dec 2026; live's tab row starts with Marketing).
 */
export const DASHBOARDS: readonly DashboardOption[] = [
  { key: 'commerce', label: 'Commerce', icon: 'shopping-cart' },
  { key: 'marketing', label: 'Marketing', icon: 'megaphone' },
  { key: 'service', label: 'Service', icon: 'headset' },
  { key: 'retail', label: 'Retail', icon: 'store' },
]

/** The dashboards of the clouds the account subscribes to. */
export function subscribedDashboards(subscriptions: readonly { key: string }[] = SUBSCRIPTIONS): DashboardOption[] {
  const keys = new Set(subscriptions.map((s) => s.key))
  return DASHBOARDS.filter((d) => keys.has(d.key))
}

/** The dashboard Dashboard opens on when the address names none (the product owner's ask, 16 Dec 2026). */
export const DEFAULT_DASHBOARD: DashboardKey = 'commerce'

/**
 * The dashboard an address asks for. When it names none, or one the account lacks: Commerce, or the
 * account's first dashboard when it has no Commerce Cloud.
 */
export function resolveDashboard(wanted: unknown, options: readonly DashboardOption[] = subscribedDashboards()): DashboardOption | undefined {
  return options.find((d) => d.key === wanted) ?? options.find((d) => d.key === DEFAULT_DASHBOARD) ?? options[0]
}
