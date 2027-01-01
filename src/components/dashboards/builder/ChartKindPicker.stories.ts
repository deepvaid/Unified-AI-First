import { ref } from 'vue'
import type { Meta, StoryObj } from '@storybook/vue3'
import { CHARTS, chartsFor, type ChartKind } from '@/widgetBuilder/query'
import ChartKindPicker from './ChartKindPicker.vue'

const meta = {
  title: 'Product/Dashboards/Builder/ChartKindPicker',
  component: ChartKindPicker,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: `
The charts that suit what the widget builder was asked for. \`chartsFor\` (\`src/widgetBuilder/query.ts\`)
decides: a chart that does not suit is not shown.
        `,
      },
    },
  },
  args: { kinds: Object.keys(CHARTS) as ChartKind[], modelValue: 'line', ariaLabel: 'Chart' },
  render: (args) => ({
    components: { ChartKindPicker },
    setup() {
      const kind = ref(args.modelValue)
      return { args, kind }
    },
    template: '<div style="max-width: 640px"><ChartKindPicker v-model="kind" :kinds="args.kinds" :ariaLabel="args.ariaLabel" /></div>',
  }),
} satisfies Meta<typeof ChartKindPicker>

export default meta
type Story = StoryObj<typeof meta>

/** Every chart there is. The builder never offers all of them at once. */
export const Default: Story = {}

/** Revenue by brand: its parts add up, so a donut suits. */
export const PartsOfAWhole: Story = {
  args: { kinds: chartsFor({ source: 'products', measures: ['revenue'], by: 'brand', breakdown: null }), modelValue: 'bar' },
}

/** An average by channel: no donut, since averages do not add up. */
export const Averages: Story = {
  args: { kinds: chartsFor({ source: 'orders', measures: ['aov'], by: 'channel', breakdown: null }), modelValue: 'bar' },
}
