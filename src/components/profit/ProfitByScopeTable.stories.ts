import type { Meta, StoryObj } from '@storybook/vue3'
import ProfitByScopeTable from './ProfitByScopeTable.vue'
import { constrain } from '@/stories/decorators'
import { STORY_PERIOD, groupStatements } from './profitFixtures'

const meta = {
  title: 'Product/Analytics/ProfitByScopeTable',
  component: ProfitByScopeTable,
  tags: ['autodocs'],
  decorators: [constrain('wide')],
  parameters: {
    docs: {
      description: {
        component: `
### Overview
Every sales channel, or every store, side by side on **Analytics › Profit**: what each sold, what
selling it cost, and what was left. The rows add up to the whole business's statement
(\`splitSales\` and \`buildStatement\` in \`src/profit/statement.ts\`).

The name is a button that emits \`select\`; the page then shows that row's own statement under the
table. The costs in the middle drop out as the table narrows; the name, net revenue and contribution
profit always show.
        `,
      },
    },
  },
  args: {
    groups: groupStatements('channel'),
    by: 'channel',
    selected: 'Online Store',
    period: STORY_PERIOD,
  },
} satisfies Meta<typeof ProfitByScopeTable>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** By store: an order with no store behind it is filed under Online orders. */
export const ByLocation: Story = {
  args: { groups: groupStatements('location'), by: 'location', selected: 'Online orders' },
}

/** A period with no sales. */
export const Empty: Story = {
  args: { groups: [], selected: null },
}
