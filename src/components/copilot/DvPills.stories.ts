import type { Meta, StoryObj } from '@storybook/vue3-vite'
import DvPills from './DvPills.vue'
import { constrain } from '@/stories/decorators'

const pills = (...texts: string[]) => texts.map((text) => ({ label: text, value: text }))

const meta = {
  title: 'Product/Da Vinci/DvPills',
  component: DvPills,
  tags: ['autodocs'],
  decorators: [constrain('compact')],
  args: { pills: pills('Run a campaign', 'Draft a product description', 'How’s revenue this week?', 'Build a VIP segment') },
  argTypes: { pills: { control: 'object', description: '`label` is shown, `value` is asked.' } },
  parameters: {
    docs: {
      description: {
        component: `
What to ask Da Vinci next: at the start of a conversation and under an answer, in the one look, side by side.
Which ones are offered is \`src/davinci/followUps.ts\`; each is checked against the router.`,
      },
    },
  },
} satisfies Meta<typeof DvPills>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** One longer than the line wraps inside its pill. */
export const LongQuestion: Story = {
  args: { pills: pills('Create a segment of customers who bought twice in the last 60 days and live in Canada', 'Run a campaign') },
}
