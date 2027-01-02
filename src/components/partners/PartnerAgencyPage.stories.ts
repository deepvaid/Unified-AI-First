import type { Meta, StoryObj } from '@storybook/vue3'
import { PARTNER_COMPANIES, seedRecord } from '@/partners/seeds'
import { blankFields } from '@/partners/profile'
import PartnerAgencyPage from './PartnerAgencyPage.vue'

const record = seedRecord('quillmark', new Date())

const meta = {
  title: 'Product/Partners/PartnerAgencyPage',
  component: PartnerAgencyPage,
  tags: ['autodocs'],
  args: { company: PARTNER_COMPANIES[0]!, fields: record.profile!.fields, reviews: record.profile!.reviews },
  parameters: {
    docs: {
      description: {
        component: `
## Overview
An agency's page in the partner directory, as a merchant sees it: the stores it built first, then what it does and what
its customers say, beside one card with its price and how to reach it. With \`headingLevel\` 1 it is the page itself; as a
preview (2) it stands in a card. The agency's own Preview tab draws it from the form, with changes that are not saved yet.
`,
      },
    },
  },
} satisfies Meta<typeof PartnerAgencyPage>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** A new agency that has written nothing yet: what will show where. */
export const Empty: Story = { args: { company: PARTNER_COMPANIES[1]!, fields: blankFields(), reviews: [] } }
