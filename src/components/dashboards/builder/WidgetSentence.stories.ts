import { ref } from 'vue'
import type { Meta, StoryObj } from '@storybook/vue3'
import { SOURCE_IDS, newQuery, settle, type WidgetQuery } from '@/widgetBuilder/query'
import WidgetSentence from './WidgetSentence.vue'

const query = (change: Partial<WidgetQuery> = {}) => settle({ ...newQuery('orders'), ...change })

const meta = {
  title: 'Product/Dashboards/Builder/WidgetSentence',
  component: WidgetSentence,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: `
A widget as a sentence. Each choice is a word that opens its list; the data and the split are searched. What is
optional is a button under the sentence until it is used. The words in between are muted, so the choices alone
say what the widget shows.
        `,
      },
    },
  },
  args: { modelValue: query(), sources: [...SOURCE_IDS], dashboardDates: 'Last 30 days', filters: { rangePreset: 'last_30_days', grain: 'daily', comparison: 'previous_period' } },
  render: (args) => ({
    components: { WidgetSentence },
    setup() {
      const asked = ref(args.modelValue)
      return { args, asked }
    },
    template: '<WidgetSentence v-bind="args" v-model="asked" />',
  }),
} satisfies Meta<typeof WidgetSentence>

export default meta
type Story = StoryObj<typeof meta>

/** What a new widget starts from. */
export const Default: Story = {}

/** Split by a field, so it has an order. */
export const ByField: Story = {
  args: { modelValue: query({ by: 'channel' }) },
}

/** Everything in use: a breakdown, two filters and dates of its own. */
export const Long: Story = {
  args: {
    modelValue: query({
      by: 'channel',
      breakdown: 'returning',
      range: 'last_90_days',
      filters: [{ field: 'gross', op: 'over', values: [], amount: 200 }, { field: 'state', op: 'not', values: ['Ohio', 'Texas', 'Utah'], amount: null }],
    }),
  },
}

/** Several figures side by side. */
export const Figures: Story = {
  args: { modelValue: query({ measures: ['net', 'gross', 'aov'] }) },
}
