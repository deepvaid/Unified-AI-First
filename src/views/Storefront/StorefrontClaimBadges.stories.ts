import type { Meta, StoryObj } from '@storybook/vue3'
import { cardClaimBadges, claimBadgesFor } from '@/storefront/productContent'
import StorefrontClaimBadges from './StorefrontClaimBadges.vue'
import { provideVitaheal, vitaheal, vitahealFrame, vitahealProduct } from './product/productStoryFixtures'

const store = vitaheal.chrome.claimBadges
const unwind = vitahealProduct('Unwind')
const collagen = vitahealProduct('Collagen+')

const meta = {
  title: 'Product/Storefront/StorefrontClaimBadges',
  component: StorefrontClaimBadges,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: `
### Overview
A product's claim badges on a health and supplements store: under the title on its product page
(all of them) and under its product card (the first two). Shown here with Vitaheal's badges and
theme. The store lists its badges once (\`StorefrontChrome.claimBadges\`) and a product names the
ones it carries (\`ProductDetail.claimBadges\`); \`claimBadgesFor\` and \`cardClaimBadges\` in
src/storefront/productContent.ts pick them, in the store's order.

### Behaviour
- Generic claims only (Vegan, Third-party tested, Made in Sweden, No added sugar): never a real
  certifier's name or mark.
- Each chip is a **link** to its section of the store's Quality and testing page
  (\`/page/quality#vegan\`), which says what the claim means.
- A list named for the product ("Unwind badges"), so a screen reader hears how many there are.
- Chips take the theme's custom badge colour (\`--sf-badge-custom\`) with the ink picked for it
  (\`--sf-on-badge-custom\`), and are at least 24px tall.

Out of system on purpose (P4-8): it draws with the store's theme variables, not Marobase tokens.
        `,
      },
    },
  },
  decorators: [vitahealFrame('360px'), provideVitaheal],
  args: { badges: claimBadgesFor(store, unwind.detail?.claimBadges), label: 'Unwind badges' },
} satisfies Meta<typeof StorefrontClaimBadges>

export default meta
type Story = StoryObj<typeof meta>

/** Unwind's product page: all four of its badges. */
export const Default: Story = {}

/** Unwind's product card: its first two. */
export const OnACard: Story = {
  args: { badges: cardClaimBadges(store, unwind.detail?.claimBadges) },
}

/** Collagen+ is bovine collagen, so it does not carry Vegan. */
export const WithoutVegan: Story = {
  args: { badges: claimBadgesFor(store, collagen.detail?.claimBadges), label: 'Collagen+ badges' },
}
