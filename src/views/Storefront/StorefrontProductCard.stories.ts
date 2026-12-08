import type { Meta, StoryObj } from '@storybook/vue3'
import { isolateStorage } from '@/stories/decorators'
import StorefrontProductCard from './StorefrontProductCard.vue'
import { provideVitaheal, vitaheal, vitahealFrame, vitahealProduct } from './product/productStoryFixtures'

const unwind = vitahealProduct('Unwind')
/** One card, about as wide as it is in the classic four-column grid. */
const card = vitahealFrame('300px')

const meta = {
  title: 'Product/Storefront/StorefrontProductCard',
  component: StorefrontProductCard,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: `
### Overview
A product in a grid on a store with the classic theme drawing (Vitaheal, Neelam): the home page,
collections, search and "You may also like". Shown here with Vitaheal's own products and theme.
The richer drawing has its own card, \`StorefrontListingCard\`.

### Anatomy
- **Photo**, square; the second photo shows while the card is hovered or focused. **Sold out**
  over it when nothing can be bought.
- **Subtitle** ("Sleep and calm"), **name**, then the **stars** with the average and count
  ("4.7 (312)") when the product has a rating, then the **price** ("From" when its variants differ;
  "Trade price" over an approved trade buyer's price, the usual price struck through).
- **Kit**: a product with components says what it includes under its name ("Includes Unwind and
  Clear Focus") and, when its parts cost more one by one, what it saves under the price.
- **Claim badges**: the product's first two, under the card. They link to the store's Quality
  and testing page, so they sit beside the card's link, not inside it.

### Behaviour
- The whole card is one link to the product; the stars are part of its name, said in words
  ("4.7 out of 5 stars, 312 reviews").
- Data-led: a product without a rating or badges looks as cards always did.

Out of system on purpose (P4-8): it draws with the store's theme variables, not Marobase tokens.
        `,
      },
    },
  },
  decorators: [provideVitaheal, isolateStorage],
  args: { product: unwind },
} satisfies Meta<typeof StorefrontProductCard>

export default meta
type Story = StoryObj<typeof meta>

/** Unwind: two photos, 4.7 stars from 312 reviews, "From $39.99" for its can and bag, and two of its four badges. */
export const Default: Story = { decorators: [card] }

/** Nasal Strips: not a supplement, one badge (Made in Sweden). */
export const OneBadge: Story = {
  decorators: [card],
  args: { product: vitahealProduct('Nasal Strips') },
}

/** A product without a rating or badges, as other stores' products are: the card as it always was. */
export const WithoutRatingOrBadges: Story = {
  decorators: [card],
  args: { product: { ...unwind, rating: undefined, detail: { ...unwind.detail!, claimBadges: [] } } },
}

/**
 * A kit: its components named under it ("Includes Unwind and Clear Focus") and what it saves against
 * buying them one by one ($41.99 + $40.99 less $69.99). No Vitaheal product is a kit yet, so this one
 * is made up from two of its products.
 */
export const Kit: Story = {
  decorators: [card],
  args: {
    product: {
      ...unwind,
      id: 9001,
      name: 'Evening and morning kit',
      price: '69.99',
      rating: undefined,
      detail: { ...unwind.detail!, subtitle: 'Starter kit', hasVariants: false, variantsList: [], options: [] },
      components: [
        { productId: 2001, name: 'Unwind', sku: 'VTH-UNW-CAN', qty: 1, price: '41.99', inStock: 140 },
        { productId: 2002, name: 'Clear Focus', sku: 'VTH-FOC-ORG', qty: 1, price: '40.99', inStock: 120 },
      ],
    },
  },
}

/** Vitaheal's eight products in the classic grid, as its All collection lists them. */
export const Grid: Story = {
  decorators: [vitahealFrame('1200px')],
  render: () => ({
    components: { StorefrontProductCard },
    setup: () => ({ products: vitaheal.products.map((p) => vitahealProduct(p.name)) }),
    template: `
      <div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 32px 24px;">
        <StorefrontProductCard v-for="product in products" :key="product.id" :product="product" />
      </div>
    `,
  }),
}
