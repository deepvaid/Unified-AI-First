import type { Meta, StoryObj } from '@storybook/vue3'
import { expect, fn, userEvent, within } from 'storybook/test'
import { constrain } from '@/stories/decorators'
import DvStoreComposer from './DvStoreComposer.vue'

const meta = {
  title: 'Product/Da Vinci/DvStoreComposer',
  component: DvStoreComposer,
  tags: ['autodocs'],
  decorators: [constrain('dialog')],
  args: { label: 'Message Da Vinci', placeholder: 'Reply to Da Vinci', onSend: fn() },
  parameters: {
    docs: {
      description: {
        component: `
## Overview
Where a merchant talks to Da Vinci while a store is made. Enter sends, Shift and Enter starts a new line.
Photos are shrunk and their colors read in the browser; they are not uploaded. The microphone writes what it
hears into the message, so it can be read and changed before it is sent; it is hidden in a browser that
cannot listen. While Da Vinci answers (\`busy\`) a message can be written, not sent.
`,
      },
    },
  },
} satisfies Meta<typeof DvStoreComposer>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** The page's opening question. */
export const Large: Story = { args: { size: 'lg', label: 'What you sell', placeholder: 'Soy candles in three scents, for quiet evenings' } }

/** Enter sends the message, trimmed, and empties the box. */
export const Sends: Story = {
  play: async ({ canvasElement, args }) => {
    const box = within(canvasElement).getByLabelText('Message Da Vinci')
    await userEvent.type(box, '  Make it bolder {enter}')
    await expect(args.onSend).toHaveBeenCalledWith('Make it bolder', [])
    await expect(box).toHaveValue('')
  },
}

/** Da Vinci is answering: the message stays, and Send is off. */
export const Busy: Story = {
  args: { busy: true, modelValue: 'And one more thing' },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole('button', { name: 'Send' })).toBeDisabled()
  },
}
