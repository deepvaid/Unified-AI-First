import type { Meta, StoryObj } from '@storybook/vue3'
import { ALL_PARTNERS } from '@/partners/seeds'
import { termsNow, termsOffered } from '@/partners/terms'
import { constrain } from '@/stories/decorators'
import PartnerTermRows from './PartnerTermRows.vue'

const partner = (id: string) => ALL_PARTNERS.find((one) => one.id === id)!

const meta = {
  title: 'Product/Partners/PartnerTermRows',
  component: PartnerTermRows,
  tags: ['autodocs'],
  decorators: [constrain('wide')],
  args: { rows: termsNow(partner('quillmark'), null, '') },
  parameters: {
    docs: {
      description: {
        component: `
## Overview
What a partner earns, a row for each way it earns: in its agreement, in a version it has to sign, and on the form of a
company that wants to join. The muted line under a figure says what it is measured against.

The rows come from \`src/partners/terms.ts\`.
`,
      },
    },
  },
} satisfies Meta<typeof PartnerTermRows>

export default meta
type Story = StoryObj<typeof meta>

/** The standard terms of an agency that also makes apps. */
export const Default: Story = {}

/** Terms of its own, beside what its tier gives. */
export const OwnTerms: Story = { args: { rows: termsNow(partner('hearthside'), { commission: 0.15, months: null }, '2026-10-06') } }

/** New terms to sign say what counts now. */
export const ToSign: Story = { args: { rows: termsOffered(partner('hollowmere'), { share: 0.05 }, null, '2027-01-02', false).rows } }
