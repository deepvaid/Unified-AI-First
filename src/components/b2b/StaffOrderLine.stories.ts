import type { Meta, StoryObj } from '@storybook/vue3'
import { computed, ref } from 'vue'
import { constrain } from '@/stories/decorators'
import { staffPrice } from '@/b2b/staffOrder'
import type { ItemTerms } from '@/b2b/quantity'
import { formatMoney } from '@/maropay/money'
import StaffOrderLine from './StaffOrderLine.vue'

const steps: ItemTerms = { usual: '8.99', currency: 'USD', offers: [{ title: 'Wholesale pricing', pct: 25, item: { productId: 5, steps: [{ from: 12, price: '6.20' }, { from: 48, price: '5.40' }], min: 1, pack: 1 } }] }
const packs: ItemTerms = { usual: '8.99', currency: 'USD', offers: [{ title: 'Wholesale pricing', pct: 25, item: { productId: 5, steps: [], min: 12, pack: 12 } }] }

const meta = {
  title: 'Product/B2B/StaffOrderLine',
  component: StaffOrderLine,
  tags: ['autodocs'],
  decorators: [constrain('wide')],
  parameters: {
    docs: {
      description: {
        component: `### Overview
One product on an order staff take for a company: how many, at the company's own price.

**How it behaves:** the price follows the quantity (\`src/b2b/staffOrder.ts\`). The pencil sets another price for this order; Enter keeps it, Escape does not, and "Use their price" goes back. The line says which price list its price is from, the next quantity that is cheaper, and why it cannot be ordered as it is.`,
      },
    },
  },
} satisfies Meta<typeof StaffOrderLine>
export default meta
type Story = StoryObj<typeof meta>

function example(qty: number | string, terms: ItemTerms | null, { set = undefined as string | undefined, problem = '' } = {}): Story {
  const price = staffPrice({ qty, priceSet: set }, '8.99', 'USD', terms)
  return {
    args: { name: 'Extended-Life Oil Filter', option: 'Compact', sku: 'TQ-FLT-2105', qty, priceSet: set, price, terms, currency: 'USD', prefix: '$', problem, format: (amount) => formatMoney(amount) },
    render: (args) => ({
      components: { StaffOrderLine },
      setup() {
        const count = ref(args.qty)
        const own = ref(args.priceSet)
        const now = computed(() => staffPrice({ qty: count.value, priceSet: own.value }, '8.99', 'USD', terms))
        return { args, count, own, now }
      },
      // The line measures the list it is in.
      template: '<div style="container-type: inline-size"><StaffOrderLine v-bind="args" v-model:qty="count" v-model:price-set="own" :price="now" /></div>',
    }),
  }
}

export const Default = example(12, steps)
export const PriceSetByHand = example(12, steps, { set: '5.90' })
/** Sold in packs, and 13 is not. */
export const WrongQuantity = example(13, packs)
export const NotEnoughInStock = example(120, steps, { problem: 'Only 86 in stock. You asked for 120.' })
/** No price list has the product: the company pays what everyone pays. */
export const StorePrice = example(2, null)
