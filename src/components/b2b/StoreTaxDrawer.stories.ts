import type { Meta, StoryObj } from '@storybook/vue3'
import { ref } from 'vue'
import { overlayDocs } from '@/stories/decorators'
import StoreTaxDrawer from './StoreTaxDrawer.vue'

const meta = {
  title: 'Product/B2B/StoreTaxDrawer',
  component: StoreTaxDrawer,
  tags: ['autodocs'],
  parameters: {
    ...overlayDocs(),
    docs: {
      ...overlayDocs().docs,
      description: {
        component: `### Overview
A store's tax: its name, its rate, and whether it is in the prices or added at checkout.

**How it behaves:** each choice says what it does to a price of 100 at the rate typed. \`save\` gives the tax, or \`null\` for none.`,
      },
    },
  },
  args: { modelValue: true, store: 'Torqline Auto Parts (demo)', tax: { label: 'GST', ratePct: 10, included: true }, currency: 'USD' },
  render: (args) => ({
    components: { StoreTaxDrawer },
    setup: () => ({ args, open: ref(true) }),
    template: '<StoreTaxDrawer v-bind="args" v-model="open" />',
  }),
} satisfies Meta<typeof StoreTaxDrawer>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const AddedAtCheckout: Story = { args: { tax: { label: 'Sales tax', ratePct: 7.5 } } }
/** The store has none yet. */
export const NoTax: Story = { args: { tax: undefined } }
