import { ref } from 'vue'
import type { Meta, StoryObj } from '@storybook/vue3'
import { BUILDER_SOURCES, CHARTS, chartsFor, type WidgetQuery } from '@/widgetBuilder/query'
import ChoiceTiles from './ChoiceTiles.vue'

const charts = (query: Pick<WidgetQuery, 'source' | 'measures' | 'by' | 'breakdown'>) =>
  chartsFor(query).map((kind) => ({ value: kind, label: CHARTS[kind].label, icon: CHARTS[kind].icon }))

const meta = {
  title: 'Product/Dashboards/Builder/ChoiceTiles',
  component: ChoiceTiles,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: `
Pick one, with every choice in view. The widget builder uses it for the figure and the chart.
Which charts suit is decided by \`chartsFor\` (\`src/widgetBuilder/query.ts\`): one that does not suit is
not shown.
        `,
      },
    },
  },
  args: {
    items: charts({ source: 'products', measures: ['revenue'], by: 'brand', breakdown: null }),
    modelValue: 'bar',
    ariaLabel: 'Chart',
  },
  render: (args) => ({
    components: { ChoiceTiles },
    setup() {
      const choice = ref(args.modelValue)
      return { args, choice }
    },
    template: '<div style="max-width: 340px"><ChoiceTiles v-bind="args" v-model="choice" /></div>',
  }),
} satisfies Meta<typeof ChoiceTiles>

export default meta
type Story = StoryObj<typeof meta>

/** The charts for revenue by brand: its parts add up, so a donut suits. */
export const Default: Story = {}

/** The ten figures orders have, close together. */
export const Figures: Story = {
  args: {
    items: BUILDER_SOURCES.orders.measures.map((measure) => ({ value: measure.id, label: measure.label })),
    modelValue: 'net',
    ariaLabel: 'Figure',
    density: 'compact',
  },
}

/** An average by channel: no donut, since averages do not add up. */
export const Averages: Story = {
  args: { items: charts({ source: 'orders', measures: ['aov'], by: 'channel', breakdown: null }) },
}
