import type { Meta, StoryObj } from '@storybook/vue3'
import { constrain } from '@/stories/decorators'
import PartnerTierSteps from './PartnerTierSteps.vue'

const meta = {
  title: 'Product/Partners/PartnerTierSteps',
  component: PartnerTierSteps,
  tags: ['autodocs'],
  decorators: [constrain('compact')],
  args: { tier: 'Premier' },
  parameters: {
    docs: {
      description: {
        component: `
## Overview
The four partner tiers as one line, filled up to the partner's own: on the portal's Home, and at the top of Your tier.
Maropost's partner team sets a tier by hand (\`src/partners/model.ts\`).
`,
      },
    },
  },
} satisfies Meta<typeof PartnerTierSteps>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const FirstTier: Story = { args: { tier: 'Select' } }
