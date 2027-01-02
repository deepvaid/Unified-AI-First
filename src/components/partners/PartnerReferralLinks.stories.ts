import type { Meta, StoryObj } from '@storybook/vue3'
import { constrain, surfaceFrame } from '@/stories/decorators'
import PartnerReferralLinks from './PartnerReferralLinks.vue'

const meta = {
  title: 'Product/Partners/PartnerReferralLinks',
  component: PartnerReferralLinks,
  tags: ['autodocs'],
  decorators: [() => ({ template: '<div style="display: grid; gap: var(--mp-space-28); padding: var(--mp-space-28) var(--mp-space-32);"><story /></div>' }), surfaceFrame(), constrain('wide')],
  args: {
    code: 'quillmark-labs',
    campaigns: [{ name: 'autumn-webinar', created: '2026-10-18', referrals: 2 }, { name: 'delivery-guide', created: '2026-06-13', referrals: 0 }],
  },
  parameters: {
    docs: {
      description: {
        component: `
## Overview
The link a partner shares: whoever fills in the form behind it counts as the partner's referral. A link of its own for each
campaign shows which of them brings referrals. Its two parts stand in the grid of the card around them.
`,
      },
    },
  },
} satisfies Meta<typeof PartnerReferralLinks>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** Before the first campaign. */
export const NoCampaigns: Story = { args: { campaigns: [] } }
