import type { Meta, StoryObj } from '@storybook/vue3-vite'
import DvJobCard from './DvJobCard.vue'
import type { JobCardProps } from '@/davinci/jobs/card'
import { constrain } from '@/stories/decorators'
import { stack } from '@/stories/storyTemplate'

const meta: Meta<typeof DvJobCard> = {
  title: 'Product/Da Vinci/DvJobCard',
  component: DvJobCard,
  tags: ['autodocs'],
  decorators: [constrain('compact')],
  parameters: {
    docs: {
      description: {
        component: `
A job Da Vinci does in the account ("Where is order 128785?", "Create a coupon, 20% off until Sunday",
"Refund order 128785"): what it found, or exactly what will change, and one button.

- **Confirm** jobs happen when the button is pressed, and can be undone on the card where the app can undo.
- Refunds, cancellations and anything that reaches a customer **open the page** that finishes them, filled in.
- Nothing happens before the press, and a card in a conversation that is opened again cannot be confirmed.

The rules are in \`src/davinci/jobs/\`; looking up and doing is \`src/composables/useDaVinciJobs.ts\`.`,
      },
    },
  },
}
export default meta
type Story = StoryObj<typeof DvJobCard>

const coupon: JobCardProps = {
  icon: 'badge-percent',
  title: '20% off until Dec 27',
  subtitle: 'Code SAVE20',
  rows: [
    { label: 'Discount', value: '20% off the order' },
    { label: 'Runs', value: 'Dec 24, 2026 to Dec 27, 2026' },
    { label: 'Works on', value: 'Online Store' },
    { label: 'Uses', value: 'No limit' },
  ],
  button: { label: 'Create coupon', does: 'confirm', act: { kind: 'new-coupon', input: {} as never } },
  state: 'open',
}

const order: JobCardProps = {
  icon: 'package',
  title: 'Order #128785',
  subtitle: 'Rohan Bhatia · Dec 24, 2026',
  statuses: [
    { status: 'Processing', type: 'order' },
    { status: 'Paid', type: 'payment' },
    { status: 'Picked', type: 'fulfillment' },
  ],
  rows: [
    { label: 'Total', value: '$1,180' },
    { label: 'Items', value: 'Boltline Commuter Max Electric Scooter and 1 more' },
    { label: 'Sold on', value: 'Online Store' },
  ],
  button: { label: 'Open order', does: 'open', act: { kind: 'open-order', orderId: 1 } },
  state: 'open',
}

export const Default: Story = { args: coupon }

/** Looked up: nothing to confirm, a button to the page. */
export const FoundOrder: Story = { args: order }

/** Several fit: each opens on its own. */
export const SeveralOrders: Story = {
  args: {
    icon: 'package',
    title: 'Orders from Olivia Murphy',
    state: 'open',
    items: [
      { id: '1', title: '#128874', subtitle: '$54.99 · Dec 24, 2026 · 1 item', statuses: [{ status: 'Processing', type: 'order' }], act: { kind: 'open-order', orderId: 1 } },
      { id: '2', title: '#127310', subtitle: '$1,240 · Nov 30, 2026 · 2 items', statuses: [{ status: 'Completed', type: 'order' }], act: { kind: 'open-order', orderId: 2 } },
    ],
  },
}

/** Before the press, after it, taken back, and in a conversation opened again. */
export const States: Story = {
  render: stack({ DvJobCard }, [
    { label: 'Waiting for Confirm', args: coupon },
    { label: 'Done', args: { ...coupon, state: 'done', result: 'SAVE20 is active until Dec 27, 2026.', undo: { kind: 'new-coupon', promotionId: 1 } } },
    { label: 'Undone', args: { ...coupon, state: 'undone', result: 'The coupon was removed.' } },
    { label: 'Opened again', args: { ...coupon, state: 'closed' } },
  ]),
}
