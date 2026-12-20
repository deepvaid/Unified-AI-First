import type { Meta, StoryObj } from '@storybook/vue3'
import BusinessGoals from './BusinessGoals.vue'

const meta = {
  title: 'Commerce/Profit/Business goals',
  component: BusinessGoals,
  parameters: { layout: 'padded' },
} satisfies Meta<typeof BusinessGoals>

export default meta
export const Overview: StoryObj<typeof meta> = {}
