import { ref } from 'vue'
import type { Meta, StoryObj } from '@storybook/vue3'
import ChoiceList from './ChoiceList.vue'

const DAYS = [
  [16, 18, 17, 19, 16, 15, 15, 16, 17, 18, 20, 16],
  [18, 20, 18, 21, 17, 16, 16, 18, 19, 20, 22, 18],
  [3, 4, 3, 3, 4, 3, 2, 3, 3, 4, 4, 3],
]

const meta = {
  title: 'Product/Dashboards/Builder/ChoiceList',
  component: ChoiceList,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: `
The list that opens from a word of the builder's sentence. Each row is one line and shows what the choice would
give: a figure and its shape over the period, how much data there is, or what a field holds. What a choice means
is said once, under the list, for the row you are on. Arrows move and Enter chooses, from the search field or from
the list where there is none.
        `,
      },
    },
  },
  args: {
    name: 'Figure',
    searchLabel: 'Search figures',
    caption: 'Last 30 days',
    modelValue: 'net',
    items: [
      { value: 'net', title: 'Net revenue', group: 'Money', help: 'After refunds and sales tax, as on the Profit report', note: '$493,978', line: DAYS[0] },
      { value: 'gross', title: 'Gross order value', group: 'Money', help: 'Every order placed, before refunds and cancellations', note: '$535,611', line: DAYS[1] },
      { value: 'rate', title: 'Refund rate', group: 'Orders', help: 'Orders refunded in full or in part', note: '2.8%', line: DAYS[2] },
    ],
  },
  render: (args) => ({
    components: { ChoiceList },
    setup() {
      const chosen = ref(args.modelValue)
      const choose = (value: string) => {
        if (!Array.isArray(chosen.value)) chosen.value = value
        else chosen.value = chosen.value.includes(value) ? chosen.value.filter((entry) => entry !== value) : [...chosen.value, value]
      }
      return { args, chosen, choose }
    },
    template: '<v-card flat border rounded="lg" width="384"><ChoiceList v-bind="args" :model-value="chosen" @choose="choose" /></v-card>',
  }),
} satisfies Meta<typeof ChoiceList>

export default meta
type Story = StoryObj<typeof meta>

/** Figures, under headings. */
export const Default: Story = {}

/** What a field holds. */
export const Fields: Story = {
  args: {
    name: 'Split',
    searchLabel: 'Search fields',
    caption: undefined,
    modelValue: 'channel',
    items: [
      { value: 'time', title: 'Over time', line: DAYS[0] },
      { value: 'one', title: 'As one figure', note: '$493,978' },
      { value: 'channel', title: 'Sales channel', group: 'Where it sold', note: 'Online Store +7' },
      { value: 'returning', title: 'New or returning customer', group: 'Who bought', note: 'New, Returning' },
      { value: 'weekday', title: 'Day of the week', group: 'The order', note: 'Monday to Sunday' },
    ],
  },
}

/** Several can be chosen: the values of a filter. */
export const Several: Story = {
  args: {
    name: 'State',
    searchLabel: 'Search values',
    modelValue: ['CA', 'NY'],
    items: [['CA', '612'], ['NY', '340'], ['IL', '171'], ['OR', '160']].map(([value, note]) => ({ value: value!, title: value!, note })),
  },
}

/** A short list has no search: its name is at the top. */
export const Short: Story = {
  args: {
    name: 'Order',
    searchLabel: undefined,
    caption: 'Comes first',
    modelValue: 'high',
    items: [{ value: 'high', title: 'Largest first', note: 'Online Store' }, { value: 'low', title: 'Smallest first', note: 'eBay' }, { value: 'name', title: 'By name', note: 'Amazon' }],
  },
}

/** Nothing has the words that were typed. */
export const NothingMatches: Story = {
  args: { search: 'visits' },
}
