import { ref } from 'vue'
import type { Meta, StoryObj } from '@storybook/vue3'
import { CHARTS, TIME, chartsFor, type ChartKind, type WidgetQuery } from '@/widgetBuilder/query'
import ChartTiles from './ChartTiles.vue'

const kinds = (query: Pick<WidgetQuery, 'source' | 'measures' | 'by' | 'breakdown'>) => chartsFor(query)
const MONTH = [16.7, 17.4, 16.8, 19, 15.8, 14.7, 17.3, 19.6, 14.6, 18.5, 17.8, 15.5]

const meta = {
  title: 'Product/Dashboards/Builder/ChartTiles',
  component: ChartTiles,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: `
The charts that suit the widget, each a small drawing of the widget's own figures. Which ones suit is decided
by \`chartsFor\` (\`src/widgetBuilder/query.ts\`): one that does not suit is not shown.
        `,
      },
    },
  },
  args: {
    kinds: kinds({ source: 'orders', measures: ['net'], by: 'channel', breakdown: null }),
    sizes: [246, 73, 68, 64, 43],
    by: 'channel',
    modelValue: 'bar',
  },
  render: (args) => ({
    components: { ChartTiles },
    setup() {
      const kind = ref(args.modelValue)
      return { args, kind }
    },
    template: '<div style="max-width: 208px"><ChartTiles v-bind="args" v-model="kind" /></div>',
  }),
} satisfies Meta<typeof ChartTiles>

export default meta
type Story = StoryObj<typeof meta>

/** Revenue by sales channel: its parts add up, so a donut suits. */
export const Default: Story = {}

/** Revenue over a month. */
export const OverTime: Story = {
  args: { kinds: kinds({ source: 'orders', measures: ['net'], by: TIME, breakdown: null }), sizes: MONTH, by: TIME, modelValue: 'line' },
}

/** With nothing to draw, a plain shape still says which chart it is. */
export const NoFigures: Story = {
  args: { kinds: Object.keys(CHARTS).filter((kind) => kind !== 'kpi') as ChartKind[], sizes: [] },
}
