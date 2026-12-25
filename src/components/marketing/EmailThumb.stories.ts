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
    docs: { description: { component: 'An email drawn small from its own blocks: beside its name in a list (`sm`), its top on a card in Content and the template library and on the step that sends it in a journey (`md`), and all of it on a campaign’s report (`lg`). With no blocks it is a plain tile. Light in either theme, as the email is. It is a picture, hidden from assistive tech: write the email’s name beside it.' } },
  },
  args: { blocks: libraryEmailBlocks('Spring arrivals') },
  decorators: [constrain('narrow')],
} satisfies Meta<typeof EmailThumb>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** An email nobody has written in yet. */
export const NewEmail: Story = { args: { blocks: startingBlocks() } }

/** Beside a name in a table. */
export const Small: Story = { args: { size: 'sm' } }

/** The whole email, on a campaign's report. */
export const Whole: Story = { args: { size: 'lg' } }

/** A draft with no email chosen yet. */
export const NoEmail: Story = { args: { blocks: undefined, size: 'sm' } }
