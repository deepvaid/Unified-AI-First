import { ref } from 'vue'
import type { Meta, StoryObj } from '@storybook/vue3'
import WidgetFilterRow from './WidgetFilterRow.vue'

const meta = {
  title: 'Product/Dashboards/Builder/WidgetFilterRow',
  component: WidgetFilterRow,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: `
One filter of a built widget. A field's values come from the account's own records, with how many of the period
have each; a number is over or under an amount. A filter still being filled in leaves the figures as they are.
        `,
      },
    },
  },
  args: {
    source: 'orders',
    place: 1,
    values: [{ value: 'Online store', count: 1526 }, { value: 'Marketplace', count: 812 }, { value: 'In store', count: 753 }, { value: 'Social shop', count: 264 }],
    dates: 'Last 30 days',
    modelValue: { field: 'channelType', op: 'is', values: ['Marketplace'], amount: null },
  },
  render: (args) => ({
    components: { WidgetFilterRow },
    setup() {
      const filter = ref(args.modelValue)
      return { args, filter }
    },
    template: '<v-card flat border rounded="lg" width="384"><WidgetFilterRow v-model="filter" :source="args.source" :place="args.place" :values="args.values" :dates="args.dates" /></v-card>',
  }),
} satisfies Meta<typeof WidgetFilterRow>

export default meta
type Story = StoryObj<typeof meta>

/** One or more values. */
export const Default: Story = {}

/** An amount. */
export const Number: Story = {
  args: { modelValue: { field: 'gross', op: 'over', values: [], amount: 200 } },
}

/** Just added: nothing chosen yet. */
export const Empty: Story = {
  args: { modelValue: { field: 'channelType', op: 'is', values: [], amount: null } },
}
