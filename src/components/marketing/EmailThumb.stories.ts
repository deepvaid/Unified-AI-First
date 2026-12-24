import type { Meta, StoryObj } from '@storybook/vue3'
import EmailThumb from './EmailThumb.vue'
import { startingBlocks } from '@/marketing/emailBlocks'
import { libraryEmailBlocks } from '@/marketing/sampleEmails'
import { constrain } from '@/stories/decorators'

const meta = {
  title: 'Product/Marketing/EmailThumb',
  component: EmailThumb,
  tags: ['autodocs'],
  parameters: {
    docs: { description: { component: 'The top of an email drawn small from its own blocks: Content’s latest emails, the template library, and the step that sends it in a journey. Light in either theme, as the email is. It is a picture, hidden from assistive tech: write the email’s name beside it.' } },
  },
  args: { blocks: libraryEmailBlocks('Spring arrivals') },
  decorators: [constrain('narrow')],
} satisfies Meta<typeof EmailThumb>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** An email nobody has written in yet. */
export const NewEmail: Story = { args: { blocks: startingBlocks() } }
