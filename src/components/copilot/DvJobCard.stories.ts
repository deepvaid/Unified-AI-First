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
  title: '20% off until Dec 27',
  coupon: { off: '20% off', of: 'the whole order', code: 'SAVE20', runs: 'Dec 24, 2026 to Dec 27, 2026', where: 'Online Store', uses: 'No limit on uses' },
  button: { label: 'Create coupon', does: 'confirm', act: { kind: 'new-coupon', input: {} as never } },
  state: 'open',
}

const order: JobCardProps = {
  title: 'Order #128785',
  subtitle: 'Rohan Bhatia · Dec 24, 2026',
  total: '$1,180',
  statuses: [
    { status: 'Paid', type: 'payment', label: 'Payment' },
    { status: 'Picked', type: 'fulfillment', label: 'Fulfillment' },
  ],
  products: [
    { name: 'Boltline Commuter Max Electric Scooter', qty: 1, productId: 1004 },
    { name: 'Boltline City Lite Folding Scooter', qty: 1, productId: 1005 },
    { name: 'Village Waterproof Pannier', qty: 2, productId: 1035 },
  ],
  more: 1,
  rows: [{ label: 'Sold on', value: 'Online Store' }],
  button: { label: 'Open order', does: 'open', act: { kind: 'open-order', orderId: 1 } },
  state: 'open',
}

export const Default: Story = { args: coupon }

/** Looked up: nothing to confirm, a button to the page. */
export const FoundOrder: Story = { args: order }

/** The amount to give back is the card's figure. The order's own page finishes it. */
export const Refund: Story = {
  args: {
    ...order,
    total: undefined,
    rows: undefined,
    figure: { value: '$1,180', note: 'to give back' },
    button: { label: 'Review the refund', does: 'open', act: { kind: 'open-order', orderId: 1, start: 'refund' } },
  },
}

/** Several fit: each row opens its own order. The customer they all share is said once. */
export const SeveralOrders: Story = {
  args: {
    title: 'Olivia Murphy',
    subtitle: 'olivia.murphy@example.com',
    state: 'open',
    items: [
      { id: '1', title: '#128874', subtitle: 'Dec 24 · 1 item', figure: '$54.99', picture: { productId: 1039 }, statuses: [{ status: 'Processing', type: 'order' }], act: { kind: 'open-order', orderId: 1 } },
      { id: '2', title: '#127310', subtitle: 'Nov 30 · 2 items', figure: '$1,240', picture: { productId: 1004 }, statuses: [{ status: 'Completed', type: 'order' }], act: { kind: 'open-order', orderId: 2 } },
    ],
  },
}

const parcel = (trackingNumber: string) => ({ carrier: 'UPS', service: 'Standard', trackingNumber })
const shipOne: JobCardProps = {
  title: 'Order #128874',
  subtitle: 'Olivia Murphy · Dec 24, 2026',
  total: '$54.99',
  statuses: [
    { status: 'Paid', type: 'payment', label: 'Payment' },
    { status: 'Ready For Fulfillment', type: 'fulfillment', label: 'Fulfillment' },
  ],
  products: [{ name: 'Scooter Village Gift Card $50', qty: 1, productId: 1039 }],
  rows: [{ label: 'Carrier', value: 'UPS' }, { label: 'Tracking', value: '1Z001284660 (sample)' }],
  button: { label: 'Mark as shipped', does: 'confirm', act: { kind: 'ship-orders', orders: [{ orderId: 149, number: '#128874', parcel: parcel('1Z001284660') }] } },
  state: 'open',
}
const shipThree: JobCardProps = {
  title: '3 orders to mark as shipped',
  items: [
    { id: '149', title: '#128874 · Olivia Murphy', subtitle: 'UPS · 1Z001284660', picture: { productId: 1039 }, statuses: [], act: { kind: 'open-order', orderId: 149 } },
    { id: '148', title: '#128873 · Willa Evans', subtitle: 'UPS · 1Z001276741', picture: { productId: 1004 }, statuses: [], act: { kind: 'open-order', orderId: 148 } },
    { id: '147', title: '#128872 · Bianca Campbell', subtitle: 'UPS · 1Z001268822', picture: { productId: 1035 }, statuses: [{ status: 'On Hold', type: 'order' }], act: { kind: 'open-order', orderId: 147 } },
  ],
  button: { label: 'Mark 3 as shipped', does: 'confirm', act: { kind: 'ship-orders', orders: [] } },
  state: 'open',
}

/** The carrier and the tracking number it goes with. A made-up number says that it is a sample. */
export const MarkAsShipped: Story = { args: shipOne }

/** Several at once: each row opens its order, and a reason to look again (on hold, not paid) stands beside it. */
export const MarkSeveralAsShipped: Story = {
  render: stack({ DvJobCard }, [
    { label: 'Before', args: shipThree },
    {
      label: 'Done',
      args: { ...shipThree, state: 'done', items: shipThree.items!.map((item) => ({ ...item, statuses: [{ status: 'Shipped', type: 'fulfillment' as const }] })), result: '3 orders are marked as shipped.', undo: { kind: 'ship-orders', orders: [] } },
    },
    { label: 'Taken back', args: { ...shipThree, state: 'undone', items: shipThree.items!.map((item) => ({ ...item, statuses: [] })), result: 'Taken back: 3 orders are waiting to ship again.' } },
  ]),
}

/** Running low, and the best sellers: products, each opening its own page. */
export const Products: Story = {
  args: {
    title: 'The lowest 2',
    subtitle: 'Low means under 20 units',
    state: 'open',
    items: [
      { id: '1', title: 'Village Tyre Sealant 250ml', subtitle: '', figure: '8 left', picture: { productId: 1037 }, statuses: [], act: { kind: 'open-page', routeName: 'ProductEdit', params: { productId: '1037' } } },
      { id: '2', title: 'Boltline Glide 350 Electric Scooter', subtitle: '', figure: '12 left', picture: { productId: 1003 }, statuses: [], act: { kind: 'open-page', routeName: 'ProductEdit', params: { productId: '1003' } } },
    ],
    button: { label: 'Open Inventory', does: 'open', act: { kind: 'open-page', routeName: 'Inventory' } },
  },
}

/** Before the press, after it, taken back, and in a conversation opened again. */
export const States: Story = {
  render: stack({ DvJobCard }, [
    { label: 'Waiting for Confirm', args: coupon },
    { label: 'Done', args: { ...coupon, state: 'done', statuses: [{ status: 'Active', type: 'coupon' }], result: 'Shoppers can use it until Dec 27, 2026.', undo: { kind: 'new-coupon', promotionId: 1 } } },
    { label: 'Undone', args: { ...coupon, state: 'undone', result: 'The coupon was removed.' } },
    { label: 'Opened again', args: { ...coupon, state: 'closed' } },
    {
      label: 'From a conversation of before',
      args: { icon: 'badge-percent', title: '20% off until Dec 27', subtitle: 'Code SAVE20', rows: [{ label: 'Discount', value: '20% off the order' }, { label: 'Works on', value: 'Online Store' }], state: 'closed' },
    },
  ]),
}
