import type { Meta, StoryObj } from '@storybook/vue3'
import { ref } from 'vue'
import { blankItem } from '@/b2b/quantity'
import type { ItemTerms } from '@/b2b/quantity'
import { formatMoney } from '@/maropay/money'
import { storefrontFrame } from '../storefrontStoryFixtures'
import StorefrontQuantityPrices from './StorefrontQuantityPrices.vue'

const terms = (steps: [from: number, price: string][], rule = {}): ItemTerms => ({
  usual: '8.99', currency: 'USD', offers: [{ title: 'Wholesale pricing', pct: 25, item: { ...blankItem(1), steps: steps.map(([from, price]) => ({ from, price })), ...rule } }],
})

const meta = {
  title: 'Product/Storefront/StorefrontQuantityPrices',
  component: StorefrontQuantityPrices,
  tags: ['autodocs'],
  decorators: [storefrontFrame()],
  parameters: {
    docs: {
      description: {
        component: `
### Overview
What one costs by how many are bought, on a product page: a tile for each price, with the one the shopper is at marked,
and how the product is sold ("Packs of 12"). Only where a price list has prices by quantity or pack sizes for this shopper.

### Behaviour
- A tile sets the quantity to the first one at its price.
- The prices start at quantities that can be ordered: a step at 25 in packs of 12 reads 36.
- A product sold in packs at one price shows the line under the tiles alone.
`,
      },
    },
  },
  args: { terms: terms([[12, '6.20'], [48, '5.40']]), qty: 12, formatMoney: (amount) => formatMoney(amount) },
  render: (args) => ({
    components: { StorefrontQuantityPrices },
    setup() {
      const qty = ref(args.qty)
      return { args, qty }
    },
    template: '<StorefrontQuantityPrices v-bind="args" :qty="qty" @pick="(from) => { qty = from }" />',
  }),
} satisfies Meta<typeof StorefrontQuantityPrices>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
/** Steps and packs together. */
export const InPacks: Story = { args: { terms: terms([[25, '5.90']], { min: 12, pack: 12 }), qty: 12 } }
/** One price, sold by the pack. */
export const PacksOnly: Story = { args: { terms: terms([], { min: 6, pack: 6 }), qty: 6 } }
