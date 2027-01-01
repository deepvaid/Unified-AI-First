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
One filter of a built widget. A field's values come from the account's own records; a number is over or
under an amount. A filter still being filled in leaves the figures as they are.
        `,
      },
    },
  },
  args: {
    source: 'orders',
    place: 1,
    values: ['Online store', 'Marketplace', 'In store', 'Social shop'],
    modelValue: { field: 'channelType', op: 'is', values: ['Marketplace'], amount: null },
  },
  render: (args) => ({
    components: { WidgetFilterRow },
    setup() {
      const filter = ref(args.modelValue)
      return { args, filter }
    },
    template: '<div style="max-width: 340px"><WidgetFilterRow v-model="filter" :source="args.source" :place="args.place" :values="args.values" /></div>',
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
