import type { Meta, StoryObj } from '@storybook/vue3'
import { TIER_BENEFITS, benefitsFor } from '@/partners/tiers'
import { ALL_PARTNERS } from '@/partners/seeds'
import { constrain } from '@/stories/decorators'
import PartnerTierTable from './PartnerTierTable.vue'

const meta = {
  title: 'Product/Partners/PartnerTierTable',
  component: PartnerTierTable,
  tags: ['autodocs'],
  decorators: [constrain('wide')],
  args: { groups: TIER_BENEFITS, tier: 'Premier' },
  parameters: {
    docs: {
      description: {
        component: `
## Overview
What each tier gives a partner, side by side, with the partner's own column marked. Below 960px it shows one tier at a
time, starting at the partner's own, as five columns do not fit a phone.

The benefits come from \`src/partners/tiers.ts\` and are a **proposal**: a page that shows them says so.
`,
      },
    },
  },
} satisfies Meta<typeof PartnerTierTable>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** Only what concerns the partner's kind: a Trusted Advisor has no app to be reviewed. */
export const OneKindOfPartner: Story = { args: { groups: benefitsFor(ALL_PARTNERS.find((one) => one.id === 'pennant-rye')!), tier: 'Select' } }
