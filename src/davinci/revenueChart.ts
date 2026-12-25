// The points of a revenue chart drawn in the conversation: every day of the period is in one, so the line adds
// up to the total beside it. The dashboard's own weeks leave a part week at the start out (`groupDays`), and a
// chart that said $927,061 drew $847,536. Pure — tests/davinci/revenueChart.test.ts.

import { addDays, dateSpan, groupDays, shortDate, type DateWindow } from '../stores/dashboards/period.ts'

export interface ChartPoints {
  labels: string[]
  groups: { from: number; to: number }[]
  /** "by week", when a point is more than a day. */
  by: '' | 'by week' | 'by month'
}

export function chartPoints(window: DateWindow): ChartPoints {
  const { days, currentStart } = window
  const day = (index: number) => addDays(currentStart, index)
  if (days <= 31) return { labels: Array.from({ length: days }, (_, index) => shortDate(day(index))), groups: Array.from({ length: days }, (_, index) => ({ from: index, to: index + 1 })), by: '' }
  if (days > 120) {
    const { labels, groups, grain } = groupDays(window, 'monthly')
    if (grain === 'monthly') return { labels, groups, by: 'by month' }
  }
  // Whole weeks ending with the period; the days before the first one are a point of their own.
  const groups: ChartPoints['groups'] = []
  for (let to = days; to > 0; to -= 7) groups.unshift({ from: Math.max(0, to - 7), to })
  return { labels: groups.map(({ from, to }) => (to - from === 1 ? shortDate(day(from)) : dateSpan(day(from), day(to - 1)))), groups, by: 'by week' }
}
