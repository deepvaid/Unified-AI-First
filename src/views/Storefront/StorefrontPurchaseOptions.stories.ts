import { ref } from 'vue'
import type { Meta, StoryObj } from '@storybook/vue3'
import { fromDecimal } from '@/maropay/money'
import type { Money } from '@/maropay/money'
import { formatStorePrice } from '@/storefront/price'
import { ONE_TIME, defaultOptionId, plansForProduct, purchaseOptions } from '@/subscriptions/plans'
import StorefrontPurchaseOptions from './StorefrontPurchaseOptions.vue'
import { vitaheal, vitahealFrame, vitahealProduct } from './product/productStoryFixtures'

const electrolytes = vitahealProduct('Vitaheal Electrolytes')
const variants = electrolytes.detail!.variantsList
const plans = plansForProduct(vitaheal.plans, electrolytes.channelIds![0]!, electrolytes.id)
const usd = (decimal: string) => fromDecimal(decimal, 'USD')
const unitOf = (id: number) => {
  const variant = variants.find((v) => v.id === id)
  return variant ? usd(variant.price) : null
}
/** Electrolytes' options with the given flavour chosen on the page. */
const optionsFor = (title: string) => purchaseOptions(usd(variants.find((v) => v.title === title)!.price), plans, unitOf)
const formatMoney = (amount: Money) => formatStorePrice(amount)

const meta = {
  title: 'Product/Storefront/StorefrontPurchaseOptions',
  component: StorefrontPurchaseOptions,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: `
### Overview
The ways to buy a product on its page, on a store that sells on subscription plans (Vitaheal, on
the classic drawing): one card per plan, the preselected one first, then buying once. Shown here
with Vitaheal Electrolytes and the store's two plans.

### Behaviour
- **Real radio buttons** in a \`fieldset\` named "Purchase options": arrow keys move between cards.
- Each plan card has its saving ("Save 30%"), Free shipping when the plan ships free, what a
  delivery holds ("3 units every 3 months"), its price per delivery with the full price struck
  through, and, once chosen, its benefits.
- **Every price follows the variant chosen on the page** (\`purchaseOptions\` in
  src/subscriptions/plans.ts): Lemon & Ginger at $27.99 makes the 3-month supply $58.77; the
  Starter Pack at $49.99 makes it $104.97. A plan tied to one variant is priced from that one.
- An approved trade buyer is offered no plans, so the page shows no options for them.

Out of system on purpose (P4-8): it draws with the store's theme variables, not Marobase tokens.
        `,
      },
    },
  },
  decorators: [vitahealFrame('480px')],
  args: { options: optionsFor('Lemon & Ginger'), modelValue: defaultOptionId(optionsFor('Lemon & Ginger')), formatMoney },
  render: (args) => ({
    components: { StorefrontPurchaseOptions },
    setup: () => ({ args, chosen: ref(args.modelValue) }),
    template: '<StorefrontPurchaseOptions v-model="chosen" :options="args.options" :format-money="args.formatMoney" />',
  }),
} satisfies Meta<typeof StorefrontPurchaseOptions>

export default meta
type Story = StoryObj<typeof meta>

/** Electrolytes in Lemon & Ginger ($27.99), the 3-month supply preselected. */
export const Default: Story = {}

/** The Starter Pack chosen on the page: every plan is priced from its $49.99. */
export const StarterPack: Story = {
  args: { options: optionsFor('Starter Pack (both flavours)'), modelValue: defaultOptionId(optionsFor('Starter Pack (both flavours)')) },
}

/** Buying once chosen: no plan's benefits show. */
export const OneTime: Story = {
  args: { modelValue: ONE_TIME },
}
