import type { Meta, StoryObj } from '@storybook/vue3'
import ProfitStatement from './ProfitStatement.vue'
import { constrain } from '@/stories/decorators'
import { ALL_GIVEN, FROM_ACCOUNTING, STORY_PERIOD, groupStatements, wholeStatement } from './profitFixtures'

const meta = {
  title: 'Product/Analytics/ProfitStatement',
  component: ProfitStatement,
  tags: ['autodocs'],
  decorators: [constrain('wide')],
  parameters: {
    docs: {
      description: {
        component: `
### Overview
The statement on **Analytics › Profit**: from revenue to net income, one line at a time, for the whole
business or for one sales channel or store. The rules are pure, in \`src/profit/statement.ts\`.

Every line says where its figure comes from, and its bar and chip take that tone:

- **From your data** (green): counted from the account's orders, the payment gateway's rates, the
  marketplaces' fees and the connected ad accounts.
- **Estimated** (hatched amber): cost of goods where a product has no cost price, and shipping until the
  merchant gives their own cost per order.
- **Entered by you** (blue): what the merchant typed in.
- **Needed** (dashed): operating costs and a tax rate, until given. Net income waits for both.

A line's button emits \`act\` with the line's key: *View* shows the working, *Refine* improves an
estimate, *Add* gives what is missing. One sales channel or store stops at contribution profit:
overheads and tax belong to the whole business.
        `,
      },
    },
  },
  args: {
    statement: wholeStatement(),
    title: 'Whole business',
    period: STORY_PERIOD,
  },
} satisfies Meta<typeof ProfitStatement>

export default meta
type Story = StoryObj<typeof meta>

/** Nothing given yet: two lines are needed, and net income says so. */
export const Default: Story = {}

/** Operating costs and a tax rate typed in: net income shows. */
export const AllGiven: Story = {
  args: { statement: wholeStatement(ALL_GIVEN) },
}

/** The same figures from connected accounting software count as data. */
export const FromAccounting: Story = {
  args: { statement: wholeStatement(FROM_ACCOUNTING) },
}

/** A marketplace: its selling fee instead of a payment fee, and no overheads. */
export const OneSalesChannel: Story = {
  args: { statement: groupStatements('channel').find((group) => group.label === 'Amazon')!.statement, title: 'Amazon' },
}

/** A store: no shipping and no ads, and every product has a cost price. */
export const OneStore: Story = {
  args: { statement: groupStatements('location').find((group) => group.label === 'SoHo Flagship')!.statement, title: 'SoHo Flagship' },
}
