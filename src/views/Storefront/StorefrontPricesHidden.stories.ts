import type { Decorator, Meta, StoryObj } from '@storybook/vue3'
import { onUnmounted } from 'vue'
import { constrain } from '@/stories/decorators'
import { useStorefrontShopperStore } from '@/stores/useStorefrontShopper'
import StorefrontPricesHidden from './StorefrontPricesHidden.vue'
import { withStorefront } from './sections/storyContext'

/** A shopper signed in on the store with no approved business account; signed out again when the story closes. */
function signedIn(channelId: string, email: string): Decorator {
  return (story) => ({
    components: { story },
    setup() {
      const shopper = useStorefrontShopperStore()
      shopper.signIn(channelId, email)
      onUnmounted(() => shopper.signOut(channelId))
      return {}
    },
    template: '<story />',
  })
}

const meta = {
  title: 'Product/Storefront/StorefrontPricesHidden',
  component: StorefrontPricesHidden,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: `
### Overview
What a store that shows its prices to **approved trade buyers only** shows everyone else, where a
price and Add to cart would be. The merchant chooses this on the store's Business accounts page
("Who can see prices and order"), for a store that sells wholesale only. Hallonvik Candy (demo)
sells this way; every other demo store shows its prices to everyone. Shown here on Vitaheal (demo)
unless a story names another store.

| Where | What it replaces |
|---|---|
| The product page's buy box (both drawings) | The price, plans, quantity, Add to cart, Buy now, express buttons and payment marks |
| The cart and the checkout | The whole cart or checkout, under the page's title (\`centered\`) |

### Behaviour
- One line on who can order, then **Sign in to see prices** (the account page) and, while the
  store takes applications, **Apply for a business account** (the apply page).
- A shopper who is signed in without an approved business account is told so, and the first link
  reads **Go to your account**, where their application stands.
- It shows nothing on its own: pages draw it while \`storefront.trade.pricesShown\` is false
  (\`pricesShownTo\` in \`src/b2b/settings.ts\`). The moment an approved buyer signs in, or is
  approved in the admin's tab, the price and Add to cart come back in its place.

Out of system on purpose (P4-8): it draws with the store's theme variables, not Marobase tokens.
        `,
      },
    },
  },
  // The page's gutter around it, inside the store's painted frame, as the buy box or the cart page gives it.
  render: (args) => ({
    components: { StorefrontPricesHidden },
    setup: () => ({ args }),
    template: '<div style="padding: var(--sf-gutter)"><StorefrontPricesHidden v-bind="args" /></div>',
  }),
  decorators: [constrain('drawer'), withStorefront({ channelId: 'vitaheal-demo' })],
} satisfies Meta<typeof StorefrontPricesHidden>

export default meta
type Story = StoryObj<typeof meta>

/** In a product page's buy box: nobody signed in, on a store that takes business account applications. */
export const Default: Story = {}

/**
 * Signed in on Hallonvik Candy (demo), but without an approved business account: it says so, and
 * leads to the account page. The sign-in is kept for the browser tab, so it happens on a store
 * no other story here shows: one left behind by a reload cannot reach them.
 */
export const SignedInWithoutTradeAccount: Story = {
  decorators: [signedIn('hallonvik-demo', 'ava.brown@example.com'), withStorefront({ channelId: 'hallonvik-demo' })],
}

/** In place of the cart or the checkout, centred under the page's title. */
export const InPlaceOfTheCart: Story = {
  args: { centered: true },
}

/** On a theme with the sections drawing (Northfold), a store that takes no applications: only Sign in to see prices. */
export const NotTakingApplications: Story = {
  decorators: [withStorefront()],
}
