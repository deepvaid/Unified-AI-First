import type { Meta, StoryObj } from '@storybook/vue3'
import DvPromptCard from './DvPromptCard.vue'
import { constrain } from '@/stories/decorators'

const meta = {
  title: 'Product/Da Vinci/DvPromptCard',
  component: DvPromptCard,
  tags: ['autodocs'],
  parameters: {
    docs: { description: { component: 'Things to hand Da Vinci from the page you are on (Marketing, Content). A row asks that question: the drawer opens with the answer on its way. Word each one as the question itself, and show the card only when the account has Da Vinci.' } },
  },
  args: { prompts: ['Draft a flash sale campaign for my VIP customers', 'Win back customers who haven’t bought in 90 days', 'Which campaign earned the most this month?'] },
  decorators: [constrain('compact')],
} satisfies Meta<typeof DvPromptCard>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
