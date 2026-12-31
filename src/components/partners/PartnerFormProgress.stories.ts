import type { Meta, StoryObj } from '@storybook/vue3'
import { constrain } from '@/stories/decorators'
import PartnerFormProgress from './PartnerFormProgress.vue'

const meta = {
  title: 'Product/Partners/PartnerFormProgress',
  component: PartnerFormProgress,
  tags: ['autodocs'],
  decorators: [constrain('compact')],
  args: { total: 10, gaps: [{ id: 'pictures', label: 'Add a picture of the app' }, { id: 'plans', label: 'Add a price plan' }], readyText: 'You can send it for review.' },
  parameters: {
    docs: {
      description: {
        component: `
## Overview
How far a form is that must be complete before it can be sent to Maropost: an app's listing, an agency's
profile. Each missing part is a button that opens its field (\`go\`, with the gap's id). What counts as missing is
decided by \`listingGaps\` and \`profileGaps\` (\`src/partners/\`).
`,
      },
    },
  },
} satisfies Meta<typeof PartnerFormProgress>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const Ready: Story = { args: { gaps: [] } }
