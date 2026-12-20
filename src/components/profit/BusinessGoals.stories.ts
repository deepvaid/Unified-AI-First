import type { Meta, StoryObj } from '@storybook/vue3'
import { onUnmounted } from 'vue'
import BusinessGoals from './BusinessGoals.vue'
import type { GoalTargets } from '@/profit/goals'
import { useProfitStore } from '@/stores/useProfit'

const meta = {
  title: 'Product/Analytics/BusinessGoals',
  component: BusinessGoals,
  tags: ['autodocs'],
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component: `
### Overview
The year's two goals, net revenue and contribution profit, against what the orders have brought so far
(\`src/profit/goals.ts\`): the share reached, a marker for where today should be, a forecast at the
period's own pace, and what is still needed per day. It leads the dashboard's Overview and
Analytics › Profit.

**Year / Quarter / Month** cuts the same annual targets down by the days of the period. **Edit goals**
opens the drawer; targets are kept per account and year in the browser.
        `,
      },
    },
  },
} satisfies Meta<typeof BusinessGoals>

export default meta
type Story = StoryObj<typeof meta>

/** The story's targets for as long as it is on screen; the store's own are put back after. */
const withTargets = (targets: GoalTargets): Story => ({
  render: () => ({
    components: { BusinessGoals },
    setup() {
      const profit = useProfitStore()
      const before = { ...profit.targets }
      profit.targets = targets
      onUnmounted(() => { profit.targets = before })
    },
    template: '<BusinessGoals />',
  }),
})

/** The demo targets: both goals on pace. */
export const Default: Story = {}

/** Targets the year has not kept up with: both goals read Behind, with more needed per day. */
export const Behind: Story = withTargets({ revenue: 9_000_000, contribution: 3_000_000 })

/** Targets already passed: Reached, and the last figure turns to how far above the goal. */
export const Reached: Story = withTargets({ revenue: 4_000_000, contribution: 1_000_000 })
