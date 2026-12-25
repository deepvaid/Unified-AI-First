import type { Meta, StoryObj } from '@storybook/vue3'
import MpColumnChart from './MpColumnChart.vue'
import { grid } from '@/stories/storyTemplate'

const money = (value: number) => `$${Math.round(value).toLocaleString('en-US')}`
const HOURS = ['9 am', '10 am', '11 am', '12 pm', '1 pm', '2 pm', '3 pm', '4 pm', '5 pm', '6 pm', '7 pm']
const TODAY = [140, 260, 310, 722, 410, 240, 180, 220, 390, 0, 0]
const YESTERDAY = [90, 200, 260, 540, 380, 300, 260, 180, 420, 610, 240]

const meta = {
  title: 'Molecules/MpColumnChart',
  component: MpColumnChart,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: `
### Overview
Columns along a time axis: the hours of a day, the months of a year. One measure, with an optional
second series to compare it against in a quiet neutral. Hover a column for its figures.

**Use when:** a card needs one small chart over time.

**Don't use when:** there are three or more series, or people need to zoom or filter: use a dashboard widget.

### A11y
- **Provides:** the drawing is hidden from assistive tech, which gets the same figures as a table named by \`ariaLabel\`.
- **Consumer must:** say what is measured, and over what, in \`ariaLabel\`.
        `,
      },
    },
  },
  args: { columns: HOURS.map((label, i) => ({ label, value: TODAY[i]! })), format: money, ariaLabel: 'Sales by hour today' },
} satisfies Meta<typeof MpColumnChart>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const Variants: Story = {
  render: grid({ MpColumnChart }, [
    { label: 'One series', args: {} },
    { label: 'Against another', args: { columns: HOURS.map((label, i) => ({ label, value: TODAY[i]!, compare: YESTERDAY[i]! })), seriesLabel: 'Today', compareLabel: 'Yesterday' } },
    { label: 'Many columns, a date under every seventh', args: { columns: Array.from({ length: 30 }, (_, i) => ({ label: `Nov ${i + 1}`, axis: i % 7 === 0 && i < 26 ? `Nov ${i + 1}` : '', value: TODAY[i % 9]! + 60 * i })), ariaLabel: 'Sales by day in November' } },
  ], { columns: '1fr' }),
}

export const States: Story = {
  render: grid({ MpColumnChart }, [
    { label: 'Nothing yet', args: { columns: HOURS.map((label) => ({ label, value: 0 })) } },
    { label: 'One column', args: { columns: [{ label: 'Nov', value: 499_521 }] } },
  ], { columns: '1fr' }),
}
