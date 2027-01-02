import type { Meta, StoryObj } from '@storybook/vue3'
import { constrain } from '@/stories/decorators'
import { appFunnel, referralFunnel } from '@/partners/maropost'
import { seedRecord } from '@/partners/seeds'
import PartnerFunnel from './PartnerFunnel.vue'

const meta = {
  title: 'Product/Partners/PartnerFunnel',
  component: PartnerFunnel,
  tags: ['autodocs'],
  decorators: [constrain('compact')],
  args: { steps: referralFunnel(seedRecord('quillmark', new Date()).referrals) },
  parameters: {
    docs: {
      description: {
        component: `
## Overview
How many customers or apps got at least as far as each stage, a row each, and which share of the stage before that is. The
bars are drawn against the first stage. Narrow enough for three side by side.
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
export const Apps: Story = { args: { steps: appFunnel(seedRecord('quillmark', new Date()).apps) } }

/** Nothing was sent yet. */
export const Nothing: Story = { args: { steps: referralFunnel([]) } }
