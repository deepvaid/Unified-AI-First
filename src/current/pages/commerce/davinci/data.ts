// DaVinci AI › Conversations (docs/current-app/specs/davinci-conversations.md): the Recent list and
// the preset queries of the start screen. The preset wording is live's; the conversations are
// fictional prompts with fictional dates, newest first. Pure TS.
import { CATALOGUE } from '@/business/catalogue'
import { webOrderFacts } from '@/business/orders'
import { dailyTotals, windowTotal } from '@/business/series'
import { ago, money, SAMPLE_TODAY } from '../../../kit/seed'
import { customerSpend } from './customerSpend'

export interface Conversation {
  id: number
  /** The first prompt, which live shows as the conversation's title. */
  title: string
  at: Date
  exchanges: { question: string; reply: string; at: Date }[]
  draft: string
}

const pad = (n: number) => String(n).padStart(2, '0')

/** Live's list date: "DD/MM/YYYY". */
export function listDate(d: Date): string {
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`
}

/** Live's message time: "hh:mm AM". */
export function messageTime(d: Date): string {
  const h = d.getHours() % 12 || 12
  return `${pad(h)}:${pad(d.getMinutes())} ${d.getHours() < 12 ? 'AM' : 'PM'}`
}

const PROMPTS: [title: string, daysAgo: number, minutes: number, reply?: string][] = [
  ['Which scooters sold best last week', 3, 95, 'The Boltline Glide 350 led with 42 units, ahead of the Commuter Max (36) and City Lite (31).'],
  ['Top 10 products by revenue in last 30 days', 19, 1210],
  ['Repeat customers in November', 19, 1260, 'In November, 814 customers placed at least two orders. Of those, 168 ordered three or more times.'],
  ['Best selling helmets', 26, 300, 'The Halocap Urban Helmet in Matte Black sold 212 units, followed by the Light-Up Commuter Helmet with 156.'],
  ['AOV by channel this quarter', 26, 330],
  ['Revenue by sales channel last month', 33, 120, 'The web store accounted for 74% of last month’s revenue, followed by in-store sales at 18% and marketplaces at 8%.'],
  ['Compare this month to last month', 33, 150],
  ['Orders with free shipping this week', 37, 400, 'This week, 126 of 420 orders qualified for free shipping (30%).'],
  ['Return rate by category for last 90 days', 44, 60],
  ['Top 20 customers by spend this year', 51, 200],
  ['Best day of the week for sales', 58, 640, 'Saturday had the highest average sales, 10% above the daily average. Monday was second at 6% above average.'],
  ['Customer churn rate for last 12 months', 62, 30],
  ['Helmet sales by size', 69, 500, 'Medium accounted for 46% of helmet sales, followed by large (32%) and small (22%).'],
  ['Average items per order', 75, 260, 'Customers bought 2.4 items per order on average, up from 2.1 in the previous month.'],
]

function ranking(rows: { name: string; amount: number }[]) {
  return rows.map(({ name, amount }, i) => `${i + 1}. ${name} — ${money(amount)}`).join('\n')
}

function topProducts() {
  const products = CATALOGUE.map(({ name }) => ({ name, amount: 0 }))
  for (const order of webOrderFacts()) {
    if (order.daysAgo >= 30 || order.status === 'Cancelled' || order.status === 'Refunded') continue
    for (const line of order.lines) products[line.product]!.amount += line.price * line.qty
  }
  return ranking(products.sort((a, b) => b.amount - a.amount).slice(0, 10))
}

function compareMonths() {
  const days = dailyTotals(webOrderFacts())
  const elapsed = SAMPLE_TODAY.getDate()
  const prior = new Date(SAMPLE_TODAY.getFullYear(), SAMPLE_TODAY.getMonth(), 0).getDate()
  const current = windowTotal(days, 0, elapsed)
  const previous = windowTotal(days, prior, prior + elapsed)
  return `Web sales for the first ${elapsed} days of each month:\nThis month: ${money(current.revenue)} across ${current.orders} orders.\nLast month: ${money(previous.revenue)} across ${previous.orders} orders.`
}

export interface PresetGroup {
  label: string
  icon: string
  /** A theme colour: live gives each group its own pill colour. */
  color: string
  presets: { title: string; description: string; reply: string; example?: string }[]
}

export const PRESET_GROUPS: PresetGroup[] = [
  {
    label: 'Commerce',
    icon: 'shopping-cart',
    color: 'secondary',
    presets: [
      {
        title: 'Top 10 products by revenue in last 30 days', description: 'See your best performing products',
        example: 'Show me top products by revenue',
        reply: `Top products by web revenue over the last 30 days, excluding cancelled and refunded orders:\n${topProducts()}`,
      },
      {
        title: 'AOV by channel this quarter', description: 'Compare average order values across channels',
        reply: 'The web store had the highest average order value this quarter at $186.40. In-store orders averaged $112.60 and marketplace orders averaged $94.20.',
      },
    ],
  },
  {
    label: 'Customers',
    icon: 'users',
    color: 'warning',
    presets: [
      {
        title: 'Top 20 customers by spend this year', description: 'Identify your most valuable customers',
        reply: `Top customers by total spend this year:\n${ranking(customerSpend)}`,
      },
      {
        title: 'Customer churn rate for last 12 months', description: 'Track customer retention trends',
        reply: 'Over the last 12 months, 624 of the 5,200 customers who bought in the previous year did not return. That’s a churn rate of 12%, down from 15% a year earlier.',
      },
    ],
  },
  {
    label: 'Trends',
    icon: 'trending-up',
    color: 'primary',
    presets: [
      {
        title: 'Compare this month to last month', description: 'Year-over-year performance comparison',
        reply: compareMonths(),
      },
      {
        title: 'Return rate by category for last 90 days', description: 'Identify categories with high returns',
        reply: 'Helmets had the highest return rate over the last 90 days.\nHelmets: 6.4%\nAccessories: 4.1%\nElectric Scooters: 3.2%\nE-Bikes: 2.8%\nSafety & Lights: 2.2%\nParts & Service: 1.6%',
      },
    ],
  },
]

const presets = PRESET_GROUPS.flatMap(group => group.presets)

/** Only the examples and the sample history have results. Free text never leaves this page. */
export function sampleReply(question: string): string {
  const query = question.toLowerCase().replace(/\?$/, '')
  const preset = presets.find(p => p.title.toLowerCase() === query || p.example?.toLowerCase() === query)
  return preset?.reply ?? PROMPTS.find(([title]) => title.toLowerCase() === query)?.[3]
    ?? 'I don’t have a result for that question. Try “AOV by channel this quarter” or “Top 10 products by revenue in last 30 days”.'
}

export function seedConversations(): Conversation[] {
  return PROMPTS.map(([title, daysAgo, minutes], i) => {
    const at = ago(daysAgo, minutes)
    return {
      id: 4100 + (PROMPTS.length - i) * 7,
      title, at, draft: '',
      exchanges: [{ question: title, reply: sampleReply(title), at }],
    }
  })
}
