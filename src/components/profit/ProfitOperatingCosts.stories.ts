import type { Meta, StoryObj } from '@storybook/vue3'
import ProfitOperatingCosts from './ProfitOperatingCosts.vue'
import { constrain } from '@/stories/decorators'
import { SAMPLE_OPERATING } from '@/profit/inputs'

const meta = {
  title: 'Product/Analytics/ProfitOperatingCosts',
  component: ProfitOperatingCosts,
  tags: ['autodocs'],
  decorators: [constrain('compact')],
  parameters: {
    docs: {
      description: {
        component: `
### Overview
The running costs no order can tell the Profit report: one figure a month for each of six buckets
(\`OPERATING_BUCKETS\` in \`src/profit/inputs.ts\`), saved once and repeated every month. It sits beside
the whole business's statement, and the statement's **Add** on Operating costs puts the cursor in its
first field.

A blank bucket is nothing spent. "4,000" and "$4000" are both amounts; anything else is said under the
field and Save stays off. *Fill sample figures* is for a demo; *Clear* empties these costs and
nothing else. What is typed and not saved is \`v-model:draft\`: the page keeps it, so it is still there
when the card comes back.
        `,
      },
    },
  },
  args: { operating: null },
} satisfies Meta<typeof ProfitOperatingCosts>

export default meta
type Story = StoryObj<typeof meta>

/** Nothing saved yet. */
export const Default: Story = {}

/** Saved figures, typed in. */
export const Saved: Story = {
  args: { operating: SAMPLE_OPERATING },
}

/** Figures that came from connected accounting software. */
export const FromAccounting: Story = {
  args: { operating: SAMPLE_OPERATING, accounting: 'Xero' },
}
