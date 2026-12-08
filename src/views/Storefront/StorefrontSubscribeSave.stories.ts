import type { Meta, StoryObj } from '@storybook/vue3'
import StorefrontSubscribeSave from './StorefrontSubscribeSave.vue'
import { provideVitaheal, vitaheal, vitahealFrame } from './product/productStoryFixtures'

/** Vitaheal's active plans, the preselected one first, as its Subscription collection reads them. */
const plans = vitaheal.plans.filter((p) => p.status === 'Active').sort((a, b) => Number(b.isDefault) - Number(a.isDefault))

const meta = {
  title: 'Product/Storefront/StorefrontSubscribeSave',
  component: StorefrontSubscribeSave,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: `
### Overview
How subscribing works, above the grid of a store's Subscription collection
(\`/collections/subscription\`) on the classic drawing. Shown here with Vitaheal's plans and theme.
It answers what a shopper wants to know before subscribing: what it saves, how it works, and
whether they are tied in.

### Anatomy
- **One card per active plan**, the preselected one first: its saving ("Save 30%"), its name and
  what a delivery holds ("3 units every 3 months"). Drawn from the store's plans, so it follows
  them as the merchant edits or pauses them.
- **Three steps**: choose a plan, get it delivered, change or cancel from your account (a link to
  the account page).
- **The cancel terms**, from \`cancelTermsText\` in src/subscriptions/plans.ts: the one place that
  sentence lives, so a rule such as a minimum number of orders before cancelling changes it once.

### Behaviour
- Nothing is drawn without an active plan, and an approved trade buyer, who is offered no plans,
  sees the grid alone.
- The saving takes the theme's custom badge colour with the ink picked for it, as the claim badges
  do. The steps are a numbered list; on a window 900px wide or less they stack.

Out of system on purpose (P4-8): it draws with the store's theme variables, not Marobase tokens.
        `,
      },
    },
  },
  decorators: [vitahealFrame('1200px'), provideVitaheal],
  args: { plans },
} satisfies Meta<typeof StorefrontSubscribeSave>

export default meta
type Story = StoryObj<typeof meta>

/** Vitaheal's two plans: the 3-month supply (save 30%) and the monthly subscription (save 20%). */
export const Default: Story = {}

/** The merchant paused the 3-month supply: only the monthly plan is explained. */
export const OnePlan: Story = {
  args: { plans: plans.filter((p) => p.id !== 'plan-3-month') },
}
