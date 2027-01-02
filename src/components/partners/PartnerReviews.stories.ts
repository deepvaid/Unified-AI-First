import type { Meta, StoryObj } from '@storybook/vue3'
import { seedRecord } from '@/partners/seeds'
import PartnerReviews from './PartnerReviews.vue'

const app = seedRecord('quillmark', new Date()).apps[0]!

const meta = {
  title: 'Product/Partners/PartnerReviews',
  component: PartnerReviews,
  tags: ['autodocs'],
  args: { reviews: app.reviews, subject: app.name },
  parameters: {
    docs: {
      description: {
        component: `
## Overview
The reviews customers left on an app or an agency: the average, from five reviews up how many gave each number of stars,
then each review with a picture of the shop that wrote it and the partner's reply. The ones that wait for an answer (three stars or fewer, no reply) come first.
\`readonly\` shows them as a customer sees them, newest first and with nothing to press.
`,
      },
    },
  },
} satisfies Meta<typeof PartnerReviews>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** On the agency's page in the partner directory. */
export const Readonly: Story = { args: { readonly: true } }

/** Fewer than five: one line, without bars. */
export const AFew: Story = { args: { reviews: app.reviews.slice(0, 3), readonly: true } }

export const NoReviews: Story = { args: { reviews: [] } }

/** To a customer it is one line. */
export const NoReviewsReadonly: Story = { args: { reviews: [], readonly: true } }
