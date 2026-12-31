import type { Meta, StoryObj } from '@storybook/vue3'
import { constrain } from '@/stories/decorators'
import PartnerSaveBar from './PartnerSaveBar.vue'

const meta = {
  title: 'Product/Partners/PartnerSaveBar',
  component: PartnerSaveBar,
  tags: ['autodocs'],
  decorators: [constrain('section')],
  args: { note: 'Changes not saved' },
  parameters: {
    docs: {
      description: {
        component: `
## Overview
Save and Discard for a long form (an app's listing, an agency's profile). Shown while something is not saved, as the
last part of the page: it stays at the foot of the window while the form scrolls. \`note\` says what saving does.
`,
      },
    },
  },
} satisfies Meta<typeof PartnerSaveBar>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const LiveApp: Story = { args: { note: 'Stores see this as soon as you save' } }
