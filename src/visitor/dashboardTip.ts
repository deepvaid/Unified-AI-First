// Whether this tab has already been shown, or no longer needs, the "New here?" tip that points at
// "Go to dashboard" on the Da Vinci page. Once per session; a browser that blocks storage remembers it
// for the page only.

export const DASHBOARD_TIP_SEEN_KEY = 'mp_demo_dashboard_tip_seen'

let seenInMemory = false

function tabStorage(): Storage | undefined {
  try {
    return typeof sessionStorage === 'undefined' ? undefined : sessionStorage
  } catch {
    return undefined
  }
}

export function dashboardTipSeen(): boolean {
  if (seenInMemory) return true
  try {
    return tabStorage()?.getItem(DASHBOARD_TIP_SEEN_KEY) === '1'
  } catch {
    return false
  }
}

export function markDashboardTipSeen(): void {
  seenInMemory = true
  try {
    tabStorage()?.setItem(DASHBOARD_TIP_SEEN_KEY, '1')
  } catch {
    // Kept in memory above.
  }
}
