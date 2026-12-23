import type { Meta, StoryObj } from '@storybook/vue3'
import { fn } from 'storybook/test'
import RefundReasonsDrawer from './RefundReasonsDrawer.vue'
import { DEFAULT_REFUND_REASONS } from '@/commerce/refunds'
import { overlayDocs } from '@/stories/decorators'

const meta = {
  title: 'Product/Analytics/RefundReasonsDrawer',
  component: RefundReasonsDrawer,
  tags: ['autodocs'],
  parameters: {
    ...overlayDocs(),
    docs: {
      ...overlayDocs().docs,
      description: {
        component: `
### Overview
The reasons a shop's team picks from when it gives a refund. It opens from **Analytics › Refunds**, and the
register, the order page and a ticket's order panel offer what is saved here (\`useRefundsStore().reasons\`).

**Back in stock** says whether an item brought back for that reason can usually be sold again. The register
sets its own switch from it, and the cashier can still change it for one refund. A refund already given keeps
the reason it was given for.
        `,
      },
    },
  },
  args: { modelValue: true, reasons: DEFAULT_REFUND_REASONS, onSave: fn() },
} satisfies Meta<typeof RefundReasonsDrawer>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** The last reason cannot be removed: every refund needs one. */
export const OneReason: Story = { args: { reasons: [{ label: 'Other', restock: true }] } }
