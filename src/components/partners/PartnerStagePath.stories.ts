import type { Meta, StoryObj } from '@storybook/vue3'
import type { Referral, ReferralStage } from '@/partners/referrals'
import { constrain } from '@/stories/decorators'
import { grid } from '@/stories/storyTemplate'
import PartnerStagePath from './PartnerStagePath.vue'

const referral = (stage: ReferralStage): Referral => ({
  id: 'R-1020', company: 'Juniper Row Florist', website: 'juniperrow.example', contact: 'Hannah Weiss', email: 'hannah@juniperrow.example',
  products: ['Marketing Cloud'], note: '', via: '', stage, dates: { [stage]: '2026-12-14' }, monthly: 0,
})

const meta = {
  title: 'Product/Partners/PartnerStagePath',
  component: PartnerStagePath,
  tags: ['autodocs'],
  decorators: [constrain('narrow')],
  args: { referral: referral('In talks') },
  parameters: {
    docs: {
      description: {
        component: `
## Overview
How far a customer a partner sent to Maropost has got: a part for each of the four stages, the day it reached the last
one, and what happens now.
`,
      },
    },
  },
} satisfies Meta<typeof PartnerStagePath>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** From sent to live, and one that did not go ahead. */
export const Stages: Story = {
  render: grid({ PartnerStagePath }, (['Submitted', 'In talks', 'Won', 'Live', 'Not won'] as const).map((stage) => ({ label: stage, args: { referral: referral(stage) } }))),
}
