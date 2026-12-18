// DaVinci AI › Dashboard (docs/current-app/specs/davinci-dashboard.md): the account's one saved
// analysis, a bar chart of total spend by customer. Names come from the sample people, figures are
// fictional. Pure TS.
import type { DashboardSeriesData } from '@/stores/dashboards/types'
import { ago, people } from '../../../../kit/seed'

export interface SavedAnalysis {
  id: number
  title: string
  /** The chart type, as live writes it on the chip (lowercase). */
  chartType: string
  saved: Date
  chart: DashboardSeriesData
}

const SAVED_DATE = new Intl.DateTimeFormat('en-US', { month: 'short', day: '2-digit', year: 'numeric' })

/** Live's saved date: "MMM DD, YYYY". */
export function savedDate(d: Date): string {
  return SAVED_DATE.format(d)
}

const SPEND = [42180, 33640, 19870, 9540, 8310, 7260]

export const savedAnalyses: SavedAnalysis[] = [
  {
    id: 7,
    title: 'Analytics Query',
    chartType: 'bar',
    saved: ago(64),
    chart: {
      kind: 'series',
      unit: 'currency',
      labels: people(SPEND.length, 3).map((p) => p.name),
      series: [{ name: 'Total Spend ($)', data: SPEND }],
    },
  },
]
