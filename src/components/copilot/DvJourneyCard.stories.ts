import type { Meta, StoryObj } from '@storybook/vue3-vite'
import DvJourneyCard from './DvJourneyCard.vue'
import { constrain } from '@/stories/decorators'

const meta: Meta<typeof DvJourneyCard> = {
  title: 'Product/Da Vinci/DvJourneyCard',
  component: DvJourneyCard,
  tags: ['autodocs'],
  decorators: [constrain('compact')],
  parameters: {
    docs: {
      description: {
        component: `
The journey template that fits a request, drawn as its own steps, with the way into the wizard on it. The steps come
from the template (\`src/stores/journeyFlowData.ts\`), so they are the ones the wizard opens with. A template that
branches is drawn up to its first branch and says how many steps follow. A template that is gone draws nothing.`,
      },
    },
  },
  argTypes: {
    goal: { control: 'select', options: ['welcome', 'abandoned-cart', 'nurture', 'advocacy', 're-engagement', 'lapsed-buyer'], description: 'The template\'s id, which is also the wizard\'s goal.' },
    onOpen: { action: 'open', description: 'Open the journey wizard on this template.' },
  },
  args: { goal: 'abandoned-cart' },
}
export default meta
type Story = StoryObj<typeof DvJourneyCard>

export const Default: Story = {}

/** A template that branches: the steps up to the first branch. */
export const Branches: Story = { args: { goal: 'lapsed-buyer' } }
