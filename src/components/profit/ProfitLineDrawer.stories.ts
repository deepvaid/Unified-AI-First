import type { Meta, StoryObj } from '@storybook/vue3'
import ProfitLineDrawer from './ProfitLineDrawer.vue'
import { overlayDocs } from '@/stories/decorators'
import { NOTHING_GIVEN, wholeStatement } from './profitFixtures'

const meta = {
  title: 'Product/Analytics/ProfitLineDrawer',
  component: ProfitLineDrawer,
  tags: ['autodocs'],
  parameters: {
    ...overlayDocs(),
    docs: {
      ...overlayDocs().docs,
      description: {
        component: `
### Overview
One line of the Profit statement, opened from its button: how the figure was worked out, and for the
two lines a merchant can improve here (the shipping estimate and the tax rate) the one input that does
it. It composes \`MpDrawerWrapper\`; \`line\` says which line shows, and null closes it.

Operating costs are not in this drawer: they have their own card (\`ProfitOperatingCosts\`).
        `,
      },
    },
  },
  args: {
    line: 'cogs',
    statement: wholeStatement(),
    inputs: NOTHING_GIVEN,
    scope: 'Whole business',
    salesSummaryTo: { name: 'SalesSummary', params: { accountId: '2000290' } },
    productsTo: { name: 'Products', params: { accountId: '2000290' } },
  },
} satisfies Meta<typeof ProfitLineDrawer>

export default meta
type Story = StoryObj<typeof meta>

/** Cost of goods: cost prices, the estimate, and the products without a cost price. */
export const Default: Story = {}

/** Net revenue: from the sales on Sales Summary to what was kept. */
export const NetRevenue: Story = { args: { line: 'revenue' } }

/** Payment fees by how each sale was paid. */
export const PaymentFees: Story = { args: { line: 'paymentFees' } }

/** Shipping and packaging: the estimate, and the field for the merchant's own cost per order. */
export const Shipping: Story = { args: { line: 'shipping' } }

/** Tax: a rate on what is left after operating costs. */
export const Tax: Story = { args: { line: 'tax' } }
