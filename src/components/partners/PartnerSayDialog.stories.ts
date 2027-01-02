import type { Meta, StoryObj } from '@storybook/vue3'
import { overlayDocs } from '@/stories/decorators'
import PartnerSayDialog from './PartnerSayDialog.vue'

const meta = {
  title: 'Product/Partners/PartnerSayDialog',
  component: PartnerSayDialog,
  tags: ['autodocs'],
  args: {
    modelValue: true,
    title: 'Tell Maropost it is fixed',
    subtitle: 'We check it before you are active again',
    label: 'What did you change?',
    example: 'Both merchants have the owner’s login since today',
    send: 'Send to Maropost',
  },
  parameters: {
    docs: {
      ...overlayDocs().docs,
      description: {
        component: `
## Overview
One thing to say, for whoever decides or has to act next: what was fixed, why something should come back, what still has to
change. Both sides of the partner portal use it. The button waits for words, and a click beside the dialog does not lose
what is typed.

A form with more than one question is a \`PartnerFormDrawer\`.
`,
      },
    },
  },
} satisfies Meta<typeof PartnerSayDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** From Maropost: the hint says who reads it, and who does not. */
export const WhoReadsIt: Story = {
  args: {
    title: 'Ask to reactivate Stonecrop Studio', subtitle: 'A second person has to approve it', label: 'Why?',
    example: 'Both stores are gone from its page', hint: 'Stonecrop Studio does not read this', send: 'Ask for approval',
  },
}

/** Room for more, with a limit that is counted. */
export const LongerAnswer: Story = {
  args: {
    title: 'Ask for other terms', subtitle: 'Your terms stay as they are until you sign new ones', label: 'What would you like to change, and why?',
    example: '15% for as long as they stay. Our customers stay for years.', rows: 4, most: 500,
  },
}
