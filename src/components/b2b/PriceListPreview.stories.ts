import type { Meta, StoryObj } from '@storybook/vue3'
import { constrain, isolateStorage } from '@/stories/decorators'
import { catalogFor } from '@/storefront/catalog'
import { useCommerceStore } from '@/stores/useCommerce'
import { useProductExtrasStore } from '@/stores/useProductExtras'
import PriceListPreview from './PriceListPreview.vue'

const meta = {
  title: 'Product/B2B/PriceListPreview',
  component: PriceListPreview,
  tags: ['autodocs'],
  decorators: [isolateStorage, constrain('compact')],
  parameters: {
    docs: {
      description: {
        component: `### Overview
What a price list does, as one sentence and the store's own products at its prices. It stands beside the form and follows it.

**Use when:** somebody sets prices for others and has to see what those will pay. What was chosen is in ink, the words between are muted.`,
      },
    },
  },
  args: { deal: '25% off', store: 'Torqline Auto Parts (demo)', people: 'group Wholesale, or 3 customers', when: 'from Jan 1, 2026', waiting: '', products: [], items: [], pct: 25, currency: 'USD' },
  render: (args) => ({
    components: { PriceListPreview },
    setup() {
      const products = args.store ? catalogFor(useCommerceStore().products, 'torqline-demo', true) : []
      const items = args.pct ? useProductExtrasStore().pricingConfigurations.find(({ channelId }) => channelId === 'torqline-demo')?.items ?? [] : []
      return { args, products, items }
    },
    template: '<PriceListPreview v-bind="args" :products="products" :items="items" />',
  }),
} satisfies Meta<typeof PriceListPreview>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
/** A new price list. */
export const NothingYet: Story = { args: { deal: '', store: '', people: '', when: '', pct: 0 } }
/** The plan went down, and the list names customers only. */
export const WaitingOnPlan: Story = { args: { people: '24 customers', waiting: 'Nobody gets it on Essential.' } }
