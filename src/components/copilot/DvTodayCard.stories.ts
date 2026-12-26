import type { Meta, StoryObj } from '@storybook/vue3-vite'
import DvTodayCard from './DvTodayCard.vue'
import { todayRows } from '@/davinci/today'
import { constrain } from '@/stories/decorators'

const meta = {
  title: 'Product/Da Vinci/DvTodayCard',
  component: DvTodayCard,
  tags: ['autodocs'],
  decorators: [constrain('compact')],
  args: { rows: todayRows({ toSend: 168, returns: 8, paymentDue: 5, toAnswer: 9, low: 19 }) },
  argTypes: { rows: { control: 'object', description: 'The rows of `useDaVinciToday`: only what has something in it.' } },
  parameters: {
    docs: {
      description: {
        component: `
What the shop needs from its people today, how many of each. As the answer to "What needs my attention today?" a
row opens the page that lists it (\`open\`); at the start of a conversation a row asks about it (\`select\`).
The landing page draws the same rows (\`DvTodayRows\`) in a widget card.`,
      },
    },
  },
} satisfies Meta<typeof DvTodayCard>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** One thing left. */
export const OneRow: Story = { args: { rows: todayRows({ toSend: 0, returns: 1, paymentDue: 0, toAnswer: 0, low: 0 }) } }
