import type { Meta, StoryObj } from '@storybook/vue3-vite'
import DvFigureCard from './DvFigureCard.vue'
import { constrain } from '@/stories/decorators'

const meta: Meta<typeof DvFigureCard> = {
  title: 'Product/Da Vinci/DvFigureCard',
  component: DvFigureCard,
  tags: ['autodocs'],
  decorators: [constrain('compact')],
  parameters: {
    docs: {
      description: {
        component: `
An answer that is a figure with no chart ("How much did we spend on ads this month?"): the figure and the one
button to the page that breaks it down. In a conversation the figures and the page are two descriptors;
\`DvIntentCardList\` draws them as this one card.`,
      },
    },
  },
}
export default meta
type Story = StoryObj<typeof DvFigureCard>

export const Default: Story = {
  args: {
    kpis: [{ label: 'Ad spend', value: '$25,200', trend: '+8.7%' }],
    place: { id: 'analytics/profit', label: 'Profit', trail: 'Analytics › Profit', about: '', locked: false },
  },
}

/** One day's revenue: one day is no line, so there is no chart. */
export const OneDay: Story = {
  args: {
    kpis: [
      { label: 'Revenue (gross)', value: '$17,304', trend: '-8.9%', trendUp: false },
      { label: 'Orders', value: '104', trend: '+2.0%', trendUp: true },
      { label: 'Avg order value', value: '$166', trend: '-10.7%', trendUp: false },
    ],
  },
}
