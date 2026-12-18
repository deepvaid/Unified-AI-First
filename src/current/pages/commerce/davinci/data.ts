// DaVinci AI › Conversations (docs/current-app/specs/davinci-conversations.md): the Recent list and
// the preset queries of the start screen. The preset wording is live's; the conversations are
// fictional prompts with fictional dates, newest first. Pure TS.
import { ago } from '../../../kit/seed'

export interface Conversation {
  id: number
  /** The first prompt, which live shows as the conversation's title. */
  title: string
  at: Date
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

const PROMPTS: [title: string, daysAgo: number, minutes: number][] = [
  ['Which scooters sold best last week', 3, 95],
  ['Top 10 products by revenue in last 30 days', 19, 1210],
  ['Repeat customers in November', 19, 1260],
  ['Best selling helmets', 26, 300],
  ['AOV by channel this quarter', 26, 330],
  ['Revenue by sales channel last month', 33, 120],
  ['Compare this month to last month', 33, 150],
  ['Orders with free shipping this week', 37, 400],
  ['Return rate by category for last 90 days', 44, 60],
  ['Top 20 customers by spend this year', 51, 200],
  ['Best day of the week for sales', 58, 640],
  ['Customer churn rate for last 12 months', 62, 30],
  ['Helmet sales by size', 69, 500],
  ['Average items per order', 75, 260],
]

export const conversations: Conversation[] = PROMPTS.map(([title, daysAgo, minutes], i) => ({
  id: 4100 + (PROMPTS.length - i) * 7,
  title,
  at: ago(daysAgo, minutes),
}))

export interface PresetGroup {
  label: string
  icon: string
  /** A theme colour: live gives each group its own pill colour. */
  color: string
  presets: { title: string; description: string }[]
}

export const PRESET_GROUPS: PresetGroup[] = [
  {
    label: 'Commerce',
    icon: 'shopping-cart',
    color: 'secondary',
    presets: [
      { title: 'Top 10 products by revenue in last 30 days', description: 'See your best performing products' },
      { title: 'AOV by channel this quarter', description: 'Compare average order values across channels' },
    ],
  },
  {
    label: 'Customers',
    icon: 'users',
    color: 'warning',
    presets: [
      { title: 'Top 20 customers by spend this year', description: 'Identify your most valuable customers' },
      { title: 'Customer churn rate for last 12 months', description: 'Track customer retention trends' },
    ],
  },
  {
    label: 'Trends',
    icon: 'trending-up',
    color: 'primary',
    presets: [
      { title: 'Compare this month to last month', description: 'Year-over-year performance comparison' },
      { title: 'Return rate by category for last 90 days', description: 'Identify categories with high returns' },
    ],
  },
]
