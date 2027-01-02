import type { Meta, StoryObj } from '@storybook/vue3'
import { computed, ref } from 'vue'
import { constrain, isolateStorage } from '@/stories/decorators'
import type { ItemPricing } from '@/b2b/quantity'
import { catalogFor } from '@/storefront/catalog'
import { useCommerceStore } from '@/stores/useCommerce'
import { useProductExtrasStore } from '@/stores/useProductExtras'
import ItemPrices from './ItemPrices.vue'

const meta = {
  title: 'Product/B2B/ItemPrices',
  component: ItemPrices,
  tags: ['autodocs'],
  decorators: [isolateStorage, constrain('wide')],
  parameters: {
    docs: {
      description: {
        component: `### Overview
The products of a price list that have prices of their own: what one costs from 12, from 48, and the packs it is sold in.

**How it behaves:** each row draws its prices (\`PriceSteps\`) and says them. A row opens \`ItemPricesDrawer\`, where the drawing follows what is typed and the three pack numbers are said as the quantities they make. Everything else in the store keeps the list's percentage (\`pct\`). The rules are in \`src/b2b/quantity.ts\`.`,
      },
    },
  },
} satisfies Meta<typeof ItemPrices>
export default meta
type Story = StoryObj<typeof meta>

function example(change: (items: ItemPricing[]) => ItemPricing[], store = 'Torqline Auto Parts (demo)'): Story {
  return {
    args: { modelValue: [], products: [], store, pct: 25, currency: 'USD' },
    render: (args) => ({
      components: { ItemPrices },
      setup() {
        const products = computed(() => catalogFor(useCommerceStore().products, 'torqline-demo', true))
        const kept = useProductExtrasStore().pricingConfigurations.find(({ channelId }) => channelId === 'torqline-demo')?.items ?? []
        const items = ref(change([...kept]))
        return { args, products, items }
      },
      template: '<ItemPrices v-bind="args" :products="products" v-model="items" />',
    }),
  }
}

export const Default = example((items) => items)
/** Nothing has a price of its own yet. */
export const Empty = example(() => [])
/** The price list has no store yet, so there is nothing to choose from. */
export const NoStore = example(() => [], '')
/** The store was changed, and the new one does not sell the product. */
export const NotSoldHere = example((items) => [...items.slice(0, 1), { productId: 1, steps: [], min: 6, pack: 6 }])
