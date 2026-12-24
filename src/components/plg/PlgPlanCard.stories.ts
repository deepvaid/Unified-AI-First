import type { Meta, StoryObj } from '@storybook/vue3'
import PlgPlanCard from './PlgPlanCard.vue'
import { MERCH_PLANS } from '@/plg/merchPlans'

const meta = {
  title: 'Product/PLG/PlgPlanCard',
  component: PlgPlanCard,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: `
### Overview
One tier on the plans page: its price, what is in it, and the button that puts it in the order. A
cloud's plans and a store's Merchandising packages are the same card, so the two cannot drift.

**Use when:** a page lists tiers side by side. Prices arrive formatted; the page owns the currency,
the offer and the cart.

**Don't use when:** choosing between things that have no price — that is \`MpOptionCard\`.

- **\`featured\`** puts the one accent on the card worth pointing at: "Most popular", or the package suggested for the store. One per row.
- **\`current\`** says it is the plan the account has.
- **\`#price\`** takes an offer's old and new price, **\`#note\`** what the tier would mean for this store, **\`#action\`** the button.

A line the tier leaves out has a dash, and says "Not included" to a screen reader.
        `,
      },
    },
  },
} satisfies Meta<typeof PlgPlanCard>

export default meta
type Story = StoryObj<typeof meta>

const row = (template: string): Story => ({
  args: { name: '', badge: '', price: '', features: [] },
  render: () => ({
    components: { PlgPlanCard },
    setup: () => ({ plans: MERCH_PLANS }),
    template: `<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(215px,1fr));gap:var(--mp-space-12)">${template}</div>`,
  }),
})

/** The four Merchandising packages, by the month. */
export const Default: Story = row(`
  <PlgPlanCard v-for="plan in plans" :key="plan.tier" :name="plan.name" :badge="plan.badge" :price="'$' + plan.monthly.toLocaleString('en-US')" :features="plan.features" :featured="plan.tier === 'professional'">
    <template #action><v-btn block color="primary" variant="flat" class="text-none">Select package</v-btn></template>
  </PlgPlanCard>`)

/** A store that has set things up: the cheaper card says what would pause, the suggested one why it is suggested. */
export const Suggested: Story = row(`
  <PlgPlanCard :name="plans[1].name" :badge="plans[1].badge" price="$240" caption="billed annually" :features="plans[1].features">
    <template #note><p class="text-caption text-medium-emphasis mt-2">Would pause your 1 collection campaign.</p></template>
    <template #action><v-btn block color="primary" variant="flat" class="text-none">Select package</v-btn></template>
  </PlgPlanCard>
  <PlgPlanCard :name="plans[2].name" badge="Suggested for this store" price="$640" caption="billed annually" :features="plans[2].features" featured>
    <template #note><p class="text-caption text-medium-emphasis mt-2">The lowest package that keeps your 1 collection campaign.</p></template>
    <template #action><v-btn block color="primary" variant="flat" class="text-none">Select package</v-btn></template>
  </PlgPlanCard>`)

/** The plan the account has now. */
export const Current: Story = row(`
  <PlgPlanCard :name="plans[0].name" :badge="plans[0].badge" price="$49" :features="plans[0].features" current>
    <template #action><v-btn block color="primary" variant="tonal" disabled class="text-none">Current plan</v-btn></template>
  </PlgPlanCard>`)
