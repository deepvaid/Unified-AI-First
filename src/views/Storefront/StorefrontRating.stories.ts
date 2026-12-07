import type { Meta, StoryObj } from '@storybook/vue3'
import StorefrontRating from './StorefrontRating.vue'
import { vitahealFrame, vitahealProduct } from './product/productStoryFixtures'

const unwind = vitahealProduct('Unwind')
const nasalStrips = vitahealProduct('Nasal Strips')

const meta = {
  title: 'Product/Storefront/StorefrontRating',
  component: StorefrontRating,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: `
### Overview
A product's star rating on a storefront: under the title on a product page, under the name on a
product card, and on each review. Shown here with Vitaheal's seeded ratings and theme. Seeded and
display-only: there is no way to write a review yet.

### Behaviour
- Five Lucide stars (\`star\`, \`star-half\`) filled to the **nearest half**: 4.7 is four and a half,
  4.8 is five. Filled stars take the theme's accent; an empty one is its text colour, faded.
- To a screen reader the stars are **one image** named in words, "4.7 out of 5 stars, 312
  reviews" (\`ratingLabel\` in src/storefront/productContent.ts). The figures beside them are hidden
  from it, so the rating is heard once.
- \`size="md"\` (the product page) reads "4.7 · 312 reviews"; \`size="sm"\` (a card) reads
  "4.7 (312)". Without \`count\` (one review's own stars) no figures show.

Out of system on purpose (P4-8): it draws with the store's theme variables, not Marobase tokens.
        `,
      },
    },
  },
  decorators: [vitahealFrame('360px')],
  args: { average: unwind.rating!.average, count: unwind.rating!.count },
} satisfies Meta<typeof StorefrontRating>

export default meta
type Story = StoryObj<typeof meta>

/** Unwind under its title on the product page: 4.7 from 312 reviews, four and a half stars. */
export const Default: Story = {}

/** Nasal Strips on a product card: 4.4 from 143 reviews, the card's smaller stars. */
export const OnACard: Story = {
  args: { average: nasalStrips.rating!.average, count: nasalStrips.rating!.count, size: 'sm' },
}

/** One of Unwind's reviews: its own five stars, without a count. */
export const OnAReview: Story = {
  args: { average: unwind.reviews![0]!.rating, size: 'sm' },
  render: (args) => ({
    components: { StorefrontRating },
    setup: () => ({ args }),
    template: '<StorefrontRating :average="args.average" :size="args.size" />',
  }),
}
