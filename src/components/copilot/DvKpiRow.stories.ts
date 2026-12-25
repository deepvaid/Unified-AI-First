import type { Meta, StoryObj } from '@storybook/vue3-vite'
import DvKpiRow from './DvKpiRow.vue'
import { constrain } from '@/stories/decorators'
import { stack } from '@/stories/storyTemplate'

const meta: Meta<typeof DvKpiRow> = {
  title: 'Product/Da Vinci/DvKpiRow',
  component: DvKpiRow,
  tags: ['autodocs'],
  decorators: [constrain('compact')],
  parameters: {
    docs: {
      description: {
        component: `
The figures of an answer, inside its card: the one that was asked about large, with its change, and the others
small under it (beside it in a wide card). It draws no card and no title: \`DvChartCard\` and \`DvFigureCard\` do.

- The first figure's label is read out but not drawn; the card's title says it.
- Leave \`trendUp\` out where a change is neither good nor bad (ad spend, a flat week): it is drawn muted.`,
      },
    },
  },
  args: {
    kpis: [
      { label: 'Revenue (gross)', value: '$123,869', trend: '-1.0%', trendUp: false },
      { label: 'Orders', value: '741', trend: '+7.4%', trendUp: true },
      { label: 'Avg order value', value: '$167', trend: '-7.8%', trendUp: false },
    ],
  },
}
export default meta
type Story = StoryObj<typeof DvKpiRow>

export const Default: Story = {}

/** In a wide card the small figures stand beside the large one. */
export const Wide: Story = { decorators: [constrain('dialog')] }

export const States: Story = {
  render: stack({ DvKpiRow }, [
    { label: 'Up', args: { kpis: [{ label: 'Revenue', value: '$499,521', trend: '+8.6%', trendUp: true }] } },
    { label: 'Down', args: { kpis: [{ label: 'Revenue', value: '$123,869', trend: '-1.0%', trendUp: false }] } },
    { label: 'Neither good nor bad', args: { kpis: [{ label: 'Ad spend', value: '$25,200', trend: '+8.7%' }] } },
    { label: 'Nothing to compare with', args: { kpis: [{ label: 'Refunds', value: '$3,410' }] } },
  ]),
}
