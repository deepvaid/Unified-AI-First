import type { Meta, StoryObj } from '@storybook/vue3'
import { ref } from 'vue'
import { constrain } from '@/stories/decorators'
import TaxInPrices from './TaxInPrices.vue'

const meta = {
  title: 'Product/B2B/TaxInPrices',
  component: TaxInPrices,
  tags: ['autodocs'],
  decorators: [constrain('section')],
  parameters: {
    docs: {
      description: {
        component: `### Overview
Whether a store's business buyers see prices without its tax, and what that looks like beside a shopper's.

**Use when:** in a store's business account settings.

**How it behaves:** the choice is there only where the store's prices have the tax in them. Both views use one real product and the rules of \`src/b2b/tax.ts\`. \`change\` opens \`StoreTaxDrawer\`, and \`open\` asks for the store as a shopper or as its approved buyer.`,
      },
    },
  },
  args: {
    modelValue: true, tax: { label: 'GST', ratePct: 10, included: true }, pct: 25, currency: 'USD', buyer: 'Nina Kowalski',
    product: { name: 'Ceramic Brake Pads, Truck & SUV', image: '/storefront/torqline/brake-pads-car-1.jpg', price: '64.99' },
  },
  render: (args) => ({
    components: { TaxInPrices },
    setup: () => ({ args, without: ref(args.modelValue) }),
    template: '<TaxInPrices v-bind="args" v-model="without" />',
  }),
} satisfies Meta<typeof TaxInPrices>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
/** Business buyers see what shoppers see. */
export const WithTax: Story = { args: { modelValue: false } }
/** No approved buyer yet, and no price list for them. */
export const NoBuyerYet: Story = { args: { buyer: undefined, pct: 0 } }
/** Nothing to choose: no price has the tax in it. */
export const AddedAtCheckout: Story = { args: { tax: { label: 'Sales tax', ratePct: 7.5 } } }
export const NoTax: Story = { args: { tax: undefined } }
