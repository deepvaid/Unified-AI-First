import type { Meta, StoryObj } from '@storybook/vue3'
import EmailContentBlock from './EmailContentBlock.vue'
import { EMAIL_BLOCK_TYPES, newBlock } from '@/marketing/emailBlocks'

const meta = {
  title: 'Product/Marketing/Email content/EmailContentBlock',
  component: EmailContentBlock,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: 'One block of an email content as its reader sees it. The email content editor, its preview and the preview page all draw with it, so they show the same email.',
      },
    },
  },
  args: { block: newBlock('title', []) },
} satisfies Meta<typeof EmailContentBlock>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const EveryBlock: Story = {
  render: () => ({
    components: { EmailContentBlock },
    setup: () => ({ blocks: EMAIL_BLOCK_TYPES.map((type) => ({ ...newBlock(type, []), id: type })) }),
    template: '<div class="d-flex flex-column ga-4"><EmailContentBlock v-for="block in blocks" :key="block.id" :block="block" /></div>',
  }),
}
