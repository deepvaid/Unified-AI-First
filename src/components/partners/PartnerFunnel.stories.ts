import type { Meta, StoryObj } from '@storybook/vue3'
import { constrain } from '@/stories/decorators'
import { appFunnel, referralFunnel } from '@/partners/maropost'
import { seedRecord } from '@/partners/seeds'
import PartnerFunnel from './PartnerFunnel.vue'

const meta = {
  title: 'Product/Partners/PartnerFunnel',
  component: PartnerFunnel,
  tags: ['autodocs'],
  decorators: [constrain('wide')],
  args: { steps: referralFunnel(seedRecord('quillmark', new Date()).referrals), first: 'All you sent' },
  parameters: {
    docs: {
      description: {
        component: `
## Overview
How many customers or apps got at least as far as each stage, and which share of the stage before went on. The bars are
drawn against the first stage.
`,
      },
    },
  },
} satisfies Meta<typeof PartnerFunnel>

export default meta
type Story = StoryObj<typeof meta>

/** A partner's own referrals. */
export const Default: Story = {}

/** The apps of one partner, from sent to live. */
export const Apps: Story = { args: { steps: appFunnel(seedRecord('quillmark', new Date()).apps), first: 'All apps sent' } }

/** Nothing was sent yet. */
export const Nothing: Story = { args: { steps: referralFunnel([]) } }
