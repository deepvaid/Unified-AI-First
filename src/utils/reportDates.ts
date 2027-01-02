// The dates a report opens on, carried in its address: "View report" on a dashboard card opens the same days the
// card shows. The Refunds report already kept its dates this way, so this is its wording.
import type { LocationQuery, LocationQueryRaw } from 'vue-router'
import { dateRangePresets, type DateRangePreset, type DateRangeValue } from '@/stores/useAnalytics'
import { getDateWindow } from '@/stores/dashboards/period'
import type { DashboardDatePreset, DashboardFilterState } from '@/stores/dashboards/types'

/** The reports that have dates to set. */
const DATED = new Set(['SalesSummary', 'OrdersReport', 'DispatchedOrders', 'RefundsReport', 'CampaignReports'])
/** The dashboard's presets that a report has under another name. The rest are sent as their days. */
const SAME: Partial<Record<DashboardDatePreset, DateRangePreset>> = { last_7_days: 'Last 7 days', last_30_days: 'Last 30 days', last_90_days: 'Last 90 days' }

const dayOf = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

export function reportQueryOf(routeName: string, filters: DashboardFilterState): LocationQueryRaw | undefined {
  if (!DATED.has(routeName)) return undefined
  const preset = SAME[filters.rangePreset]
  if (preset) return { range: preset }
  const { currentStart, currentEnd } = getDateWindow(filters)
  return { range: 'Custom', from: dayOf(currentStart), to: dayOf(currentEnd) }
}

const text = (value: LocationQuery[string] | undefined) => (typeof value === 'string' ? value : undefined)

/** The dates in the address, or the report's own. */
export function datesFromQuery(query: LocationQuery, own: DateRangeValue): DateRangeValue {
  if (query.range === 'Custom') return { preset: 'Custom', from: text(query.from), to: text(query.to) }
  const preset = dateRangePresets.find((name) => name === query.range)
  return preset ? { preset } : own
}
