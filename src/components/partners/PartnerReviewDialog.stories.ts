import type { Meta, StoryObj } from '@storybook/vue3'
import { overlayDocs } from '@/stories/decorators'
import PartnerReviewDialog from './PartnerReviewDialog.vue'

const meta = {
  title: 'Product/Partners/PartnerReviewDialog',
  component: PartnerReviewDialog,
  tags: ['autodocs'],
  args: { modelValue: true, subject: 'Slotwise Delivery' },
  parameters: {
    docs: {
      ...overlayDocs().docs,
      description: {
        component: `
## Overview
A merchant's review of an app or an agency: one to five stars and a few words. Opened again it holds the review it already
wrote, to change it.
`,
      },
    },
  },
} satisfies Meta<typeof PartnerReviewDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const ChangeOwn: Story = {
  args: { own: { id: 'review-own', store: 'Scooter Village', rating: 4, date: '2026-12-12', text: 'Our couriers finally know when to come, thank you.' } },
}
