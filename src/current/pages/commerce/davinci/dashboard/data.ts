// DaVinci AI › Dashboard (docs/current-app/specs/davinci-dashboard.md). Saved examples are
// independent of the questions asked in Conversations.
import { monthlyTotals } from '@/business/series'
import type { DashboardDonutData, DashboardSeriesData } from '@/stores/dashboards/types'
import { ago, SAMPLE_TODAY } from '../../../../kit/seed'
import { customerSpend } from '../customerSpend'

type SavedAnalysis = {
  id: number
  title: string
  saved: Date
} & (
  | { chartType: 'line' | 'bar' | 'pie'; chart: DashboardSeriesData }
  | { chartType: 'doughnut'; chart: DashboardDonutData }
  | { chartType: null; chart: null }
)

const SAVED_DATE = new Intl.DateTimeFormat('en-US', { month: 'short', day: '2-digit', year: 'numeric' })

/** Live's saved date: "MMM DD, YYYY". */
export function savedDate(d: Date): string {
  return SAVED_DATE.format(d)
}

const customers = customerSpend.slice(0, 6)
const bar: SavedAnalysis = {
  id: 7,
  title: 'Analytics Query',
  chartType: 'bar',
  saved: ago(64),
  chart: {
    kind: 'series',
    unit: 'currency',
    labels: customers.map(c => c.name),
    series: [{ name: 'Total Spend ($)', data: customers.map(c => c.amount) }],
  },
}

const months = monthlyTotals(SAMPLE_TODAY)
const month = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' })
const review: SavedAnalysis[] = [
  {
    id: 8, title: 'Monthly revenue', chartType: 'line', saved: ago(1),
    chart: {
      kind: 'series', unit: 'currency',
      labels: months.map(m => month.format(new Date(`${m.month}-01`))),
      series: [{ name: 'Revenue', data: months.map(m => m.revenue) }],
    },
  },
  { ...bar, title: 'Total spend by customer', saved: ago(2) },
  {
    id: 6, title: 'Orders by channel', chartType: 'doughnut', saved: ago(4),
    chart: {
      kind: 'donut', variant: 'ring', centerCaption: 'Orders', centerValue: '1,250',
      segments: [
        { label: 'Web store', value: 825, formattedValue: '825' },
        { label: 'In store', value: 300, formattedValue: '300' },
        { label: 'Marketplace', value: 125, formattedValue: '125' },
      ],
    },
  },
  {
    id: 5, title: 'Sales by category', chartType: 'pie', saved: ago(6),
    chart: {
      kind: 'series', unit: 'percent',
      labels: ['Scooters', 'E-Bikes', 'Helmets', 'Other'],
      series: [{ name: 'Sales', data: [42, 31, 18, 9] }],
    },
  },
  { id: 4, title: 'Analytics Query', chartType: null, chart: null, saved: ago(9) },
]

export function savedAnalyses(accountId: string): SavedAnalysis[] {
  return accountId === '2000290' ? review : [bar]
}
