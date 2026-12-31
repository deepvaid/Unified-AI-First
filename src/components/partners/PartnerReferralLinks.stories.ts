import type { Meta, StoryObj } from '@storybook/vue3'
import { constrain } from '@/stories/decorators'
import PartnerReferralLinks from './PartnerReferralLinks.vue'

const meta = {
  title: 'Product/Partners/PartnerReferralLinks',
  component: PartnerReferralLinks,
  tags: ['autodocs'],
  decorators: [constrain('wide')],
  args: {
    code: 'quillmark-labs',
    campaigns: [{ name: 'autumn-webinar', created: '2026-10-18', referrals: 2 }, { name: 'delivery-guide', created: '2026-06-13', referrals: 0 }],
    earns: 'When they sign, you earn 20% of what they pay, every month.',
  },
  parameters: {
    docs: {
      description: {
        component: `
## Overview
The link a partner shares: whoever fills in the form behind it counts as the partner's referral. A link of its own for each
campaign shows which of them brings customers.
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
