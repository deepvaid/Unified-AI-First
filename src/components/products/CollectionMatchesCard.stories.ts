import type { Meta, StoryObj } from '@storybook/vue3'
import CollectionMatchesCard from './CollectionMatchesCard.vue'
import { constrain } from '@/stories/decorators'
import { CATALOGUE } from '@/business/catalogue'
import type { Product } from '@/stores/useCommerce'

// The shop's own products, as the commerce store numbers them.
const inCategory = (category?: string): Product[] => CATALOGUE.flatMap((item, index) => (!category || item.category === category
  ? [{ id: 1000 + index, name: item.name, sku: `SKU-${10000 + index}`, price: item.price.toFixed(2), category: item.category, vendor: item.vendor } as Product]
  : []))

const meta = {
  title: 'Product/Products/CollectionMatchesCard',
  component: CollectionMatchesCard,
  tags: ['autodocs'],
  parameters: {
    docs: { description: { component: 'The **Matching now** card beside an automated collection’s conditions: the products the conditions let in, as they are typed. The rule is `src/commerce/collectionRules.ts`, which also gives the Collections list its counts and pictures. A long list scrolls inside the card.' } },
  },
  decorators: [constrain('compact')],
  args: { products: inCategory('Helmets'), waiting: false, accountId: '2000290' },
} satisfies Meta<typeof CollectionMatchesCard>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** Every product of the shop: the list scrolls. */
export const ManyProducts: Story = { args: { products: inCategory() } }

export const NoMatch: Story = { args: { products: [] } }

/** A new collection: its condition has no value yet. */
export const Waiting: Story = { args: { products: [], waiting: true } }
