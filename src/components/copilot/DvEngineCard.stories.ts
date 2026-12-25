import type { Meta, StoryObj } from '@storybook/vue3-vite'
import DvEngineCard from './DvEngineCard.vue'
import { constrain } from '@/stories/decorators'
import { grid } from '@/stories/storyTemplate'

const meta: Meta<typeof DvEngineCard> = {
  title: 'Product/Da Vinci/DvEngineCard',
  component: DvEngineCard,
  tags: ['autodocs'],
  decorators: [constrain('compact')],
  parameters: {
    docs: {
      description: {
        component: `
The recommendation engine Da Vinci advises, with the shop's own products it would show: worked out from the last 30
days of orders and the catalogue (\`src/davinci/engineProducts.ts\`). An engine that follows each shopper shows what a
first-time visitor gets, the best sellers. It names the engine of that kind the store already runs. A shop with nothing
to show gets no card: the advice is in the message.`,
      },
    },
  },
  argTypes: {
    engine: { control: 'select', options: ['popular', 'newest', 'trending', 'personalized', 'fbt', 'recent'], description: 'Which engine.' },
    label: { control: 'text', description: 'Its name, as the engine wizard has it.' },
  },
  args: { engine: 'personalized', label: 'Personalized' },
}
export default meta
type Story = StoryObj<typeof DvEngineCard>

export const Default: Story = {}

export const Variants: Story = {
  decorators: [constrain('dialog')],
  render: grid({ DvEngineCard }, [
    { label: 'Popular', args: { engine: 'popular', label: 'Popular Products' } },
    { label: 'Newest', args: { engine: 'newest', label: 'Newest Products' } },
    { label: 'Trending', args: { engine: 'trending', label: 'Trending Products' } },
    { label: 'Bought together', args: { engine: 'fbt', label: 'Frequently Purchased Together' } },
  ], { columns: 'repeat(auto-fit, minmax(300px, 1fr))' }),
}
