import type { Meta, StoryObj } from '@storybook/vue3'
import { PARTNER_TIERS } from '@/partners/model'
import PartnerTierChip from './PartnerTierChip.vue'

const meta = {
  title: 'Product/Partners/PartnerTierChip',
  component: PartnerTierChip,
  tags: ['autodocs'],
  args: { tier: 'Premier' },
  parameters: {
    docs: {
      description: {
        component: `
## Overview
A company's tier by its name: in the portal's top bar, where it opens Your tier, and on an agency's card and page.
The benefits behind each tier are \`PartnerTierTable\`.
`,
      },
    },
  },
} satisfies Meta<typeof PartnerTierChip>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const AllTiers: Story = {
  render: () => ({
    components: { PartnerTierChip },
    setup: () => ({ tiers: PARTNER_TIERS }),
    template: '<div class="d-flex flex-wrap ga-2"><PartnerTierChip v-for="tier in tiers" :key="tier" :tier="tier" /></div>',
  }),
}
