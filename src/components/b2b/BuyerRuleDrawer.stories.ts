import type { Meta, StoryObj } from '@storybook/vue3'
import { ref } from 'vue'
import { isolateStorage, overlayDocs } from '@/stories/decorators'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import BuyerRuleDrawer from './BuyerRuleDrawer.vue'

const meta = {
  title: 'Product/B2B/BuyerRuleDrawer',
  component: BuyerRuleDrawer,
  tags: ['autodocs'],
  decorators: [isolateStorage],
  parameters: {
    ...overlayDocs(),
    docs: {
      ...overlayDocs().docs,
      description: {
        component: `### Overview
What one buyer of a company may do by themselves: how much they can order without asking, and which pages are theirs. The store's team opens it on a company's page, the company's admin in the store.

**How it behaves:** the two amounts show for "Asks above an amount"; one of them is enough. The rules are in \`src/b2b/buyerRules.ts\`, and the drawer saves by itself.`,
      },
    },
  },
  args: { modelValue: undefined, currency: 'USD' },
} satisfies Meta<typeof BuyerRuleDrawer>
export default meta
type Story = StoryObj<typeof meta>

const forBuyer = (email: string): Story => ({
  render: (args) => ({
    components: { BuyerRuleDrawer },
    setup: () => ({ args, buyer: ref(useTradeAccountsStore().buyers.find((one) => one.email === email)) }),
    template: '<BuyerRuleDrawer v-bind="args" v-model="buyer" />',
  }),
})
/** Asks above $1,000 an order or $4,000 a month. */
export const Default = forBuyer('luis.salgado@example.com')
/** Nobody made a rule for them: as free as before. */
export const NoLimits = forBuyer('eden.rowe@example.com')
