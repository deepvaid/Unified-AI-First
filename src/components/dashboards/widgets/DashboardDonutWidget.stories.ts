import type { Meta, StoryObj } from '@storybook/vue3'
import type { DashboardDonutData } from '@/stores/dashboards/types'
import DashboardDonutWidget from './DashboardDonutWidget.vue'

const RING: DashboardDonutData = {
  kind: 'donut',
  variant: 'ring',
  segments: [
    { label: 'Direct', value: 6300, formattedValue: '$6,300 · 31%' },
    { label: 'Email', value: 4450, formattedValue: '$4,450 · 21.9%' },
    { label: 'Paid search', value: 3450, formattedValue: '$3,450 · 17%' },
    { label: 'Social', value: 2440, formattedValue: '$2,440 · 12%' },
    { label: 'Organic', value: 2040, formattedValue: '$2,040 · 10%' },
    { label: 'Referral', value: 1650, formattedValue: '$1,650 · 8.1%' },
  ],
  centerValue: '$20,330',
  centerCaption: 'attributed',
  footerStats: [
    { label: 'Email open rate', value: '54.6%' },
    { label: 'Total contacts', value: '12,604' },
  ],
}

const PIE: DashboardDonutData = {
  kind: 'donut',
  variant: 'pie',
  segments: [
    { label: 'Online store', value: 25, formattedValue: '25' },
    { label: 'POS retail', value: 12, formattedValue: '12' },
    { label: 'Marketplace', value: 7, formattedValue: '7' },
    { label: 'Social shop', value: 3, formattedValue: '3' },
  ],
  footerStats: [
    { label: 'Fastest growing', value: 'Marketplace' },
    { label: 'Average order value', value: '$433' },
  ],
}

const meta = {
  title: 'Product/Dashboards/Widgets/DashboardDonutWidget',
  component: DashboardDonutWidget,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Donut widget from the Overview v2 design. The ring variant is a stroked-circle donut with a centered figure and legend below; the pie variant is a solid wedge pie with the legend beside it. Segment colors come from the chart blues palette by index.',
      },
    },
  },
  argTypes: {
    data: {
      control: 'object',
      description:
        '`DashboardDonutData` — `{ kind: \'donut\', variant, segments, centerValue?, centerCaption?, footerStats? }`. `variant` picks `ring` (hollow, with a centre readout) or `pie` (solid). Segment colours are assigned **by index** from the dotted blues palette, so segment order is a visual decision, not just a data one.',
    },
  },
} satisfies Meta<typeof DashboardDonutWidget>

export default meta
type Story = StoryObj<typeof meta>

export const Ring: Story = {
  args: { data: RING },
}

export const Pie: Story = {
  args: { data: PIE },
}

// ── Composed example ────────────────────────────────────────────────────────

/**
 * **In context.** The widget inside a card, at the size a dashboard row gives it. The inset is
 * the card's (`mp-card-inset`, `component.card.padding`), so its content starts on the same
 * edge as every other widget in the family. A ring with six channels and a footer is the
 * Revenue attribution widget, 10 grid rows tall on the Commerce dashboard: the ring, legend and
 * footer stack, so the card is that tall here too.
 */
export const InContextDashboardRow: Story = {
  args: { data: RING },
  render: (args) => ({
    components: { DashboardDonutWidget },
    setup: () => ({ args, second: PIE }),
    template: `
      <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: var(--mp-component-card-gap)">
        <v-card flat border rounded="lg" class="mp-card-inset" style="height: 540px"><DashboardDonutWidget v-bind="args" /></v-card>
        <v-card flat border rounded="lg" class="mp-card-inset" style="height: 540px"><DashboardDonutWidget :data="second" /></v-card>
      </div>
    `,
  }),
}
