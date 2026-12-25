import type { Meta, StoryObj } from '@storybook/vue3-vite'
import DvProductPicture from './DvProductPicture.vue'
import { stack } from '@/stories/storyTemplate'

const meta: Meta<typeof DvProductPicture> = {
  title: 'Product/Da Vinci/DvProductPicture',
  component: DvProductPicture,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'A product\'s own picture at the head of a row in the conversation, looked up by product or SKU when it is drawn, so a kept conversation holds no picture. Decorative: the name stands beside it.',
      },
    },
  },
}
export default meta
type Story = StoryObj<typeof DvProductPicture>

export const Default: Story = { args: { sku: 'SKU-10004' } }

export const States: Story = {
  render: stack({ DvProductPicture }, [
    { label: 'By product', args: { productId: 1001 } },
    { label: 'By SKU', args: { sku: 'SKU-10035' } },
    { label: 'No picture', args: { sku: 'NO-SUCH-SKU' } },
  ]),
}
