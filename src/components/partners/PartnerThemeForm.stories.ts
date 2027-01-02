import type { Meta, StoryObj } from '@storybook/vue3'
import { overlayDocs } from '@/stories/decorators'
import { seedRecord } from '@/partners/seeds'
import PartnerThemeForm from './PartnerThemeForm.vue'

const meta = {
  title: 'Product/Partners/PartnerThemeForm',
  component: PartnerThemeForm,
  tags: ['autodocs'],
  args: { modelValue: true, themes: seedRecord('quillmark', new Date()).themes },
  parameters: {
    docs: {
      ...overlayDocs().docs,
      description: {
        component: `
## Overview
Sending a theme to Maropost: a new one, or a new version of one that is there. The file's name and size are kept, never the
file.
`,
      },
    },
  },
} satisfies Meta<typeof PartnerThemeForm>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** The next number is proposed, and what is new has to be said. */
export const NewVersion: Story = { args: { theme: seedRecord('quillmark', new Date()).themes[0]! } }

/** Open when the partner was suspended: it says why it cannot be sent, and keeps what was typed. */
export const CannotBeSent: Story = { args: { blocked: 'You can send it once you are active again.' } }
