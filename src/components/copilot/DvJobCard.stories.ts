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

The rules are in \`src/davinci/jobs/\`; looking up and doing is \`src/composables/useDaVinciJobs.ts\`, with
\`useDaVinciGoods.ts\` (prices, the store, stock), \`useDaVinciDrafts.ts\` (draft orders), \`useDaVinciCampaigns.ts\`
(journeys, campaigns, text messages) and \`useDaVinciContacts.ts\` (tags, exports).`,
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
      args: { ...shipThree, state: 'done', items: shipThree.items!.map((item) => ({ ...item, statuses: [{ status: 'Shipped', type: 'fulfillment' as const }] })), result: '3 orders are marked as shipped.', undo: { kind: 'ship-orders', day: '2026-12-24', orders: [] } },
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

/** Under "Which one is it?": a row pressed is the answer, and nothing is opened. */
export const WhichOne: Story = {
  args: {
    title: 'Products',
    state: 'open',
    items: [
      { id: '1010', title: 'Halocap Urban Helmet - Matte Black', subtitle: '', figure: '$64.99', picture: { productId: 1010 }, statuses: [], act: { kind: 'answer', request: 'Put “Halocap Urban Helmet - Matte Black” at $59', productId: 1010 } },
      { id: '1011', title: 'Halocap Urban Helmet - Sand', subtitle: '', figure: '$64.99', picture: { productId: 1011 }, statuses: [], act: { kind: 'answer', request: 'Put “Halocap Urban Helmet - Sand” at $59', productId: 1011 } },
    ],
  },
}

const glide = { name: 'Boltline Glide 350 Electric Scooter', productId: 1003, variant: 'SKU-10003' }
const openGlide = { label: 'Open product', act: { kind: 'open-page' as const, routeName: 'ProductEdit' as const, params: { productId: '1003' } } }
const editGlide = { kind: 'edit-product' as const, productId: 1003, name: glide.name, from: {}, to: {} }
const newPrice: JobCardProps = {
  title: 'New price',
  products: [glide],
  figure: { value: '$429', was: '$449', note: '4% less' },
  rows: [{ label: 'Sold on', value: 'Online Store, Amazon, eBay' }],
  button: { label: 'Change price', does: 'confirm', act: { ...editGlide, what: 'price' } },
  state: 'open',
}

/** One product: what it costs, how many are in stock and where. */
export const FoundProduct: Story = {
  args: {
    title: glide.name,
    subtitle: 'SKU-10003',
    statuses: [{ status: 'In Stock', type: 'stock' }],
    rows: [{ label: 'Price', value: '$449' }, { label: 'In stock', value: '262' }, { label: 'Main Warehouse - FL', value: '154' }, { label: 'Bondi Junction', value: '39' }, { label: 'SoHo Flagship', value: '31' }],
    button: { label: 'Open product', does: 'open', act: openGlide.act },
    state: 'open',
  },
}

/** The new price beside the old one; for sizes with prices of their own, a line each. */
export const NewPrice: Story = {
  render: stack({ DvJobCard }, [
    { label: 'Before', args: newPrice },
    { label: 'Done', args: { ...newPrice, state: 'done', result: 'Boltline Glide 350 Electric Scooter now costs $429.', link: openGlide, undo: { kind: 'edit-product', day: '2026-12-26' } } },
    { label: 'Taken back: the price before it counts again', args: { ...newPrice, state: 'undone', result: 'Taken back: Boltline Glide 350 Electric Scooter costs $449.' } },
    {
      label: 'Two sizes',
      args: {
        ...newPrice, title: 'New prices', figure: undefined, products: [{ name: 'Weave Wool Rug', productId: 5006, variant: '2 versions' }],
        rows: [{ label: '5 × 8 ft', was: '$349', value: '$383.90' }, { label: '8 × 10 ft', was: '$549', value: '$603.90' }, { label: 'Sold on', value: 'Lumos Home (demo)' }],
        button: { ...newPrice.button!, label: 'Change prices' },
      },
    },
  ]),
}

/** Out of the store, or back in it. */
export const HideFromTheStore: Story = {
  args: {
    title: 'Hide from the store',
    products: [glide],
    rows: [{ label: 'In the store', was: 'Shown', value: 'Hidden' }, { label: 'Sold on', value: 'Online Store, Amazon, eBay' }],
    button: { label: 'Hide product', does: 'confirm', act: { ...editGlide, what: 'store' } },
    state: 'open',
  },
}

/** Stock before and after, at each place. Taking it off is a request for a person who may not approve it. */
export const Stock: Story = {
  render: stack({ DvJobCard }, [
    {
      label: 'From one place to another',
      args: {
        title: 'Move stock', products: [{ ...glide, qty: 10 }], rows: [{ label: 'Main Warehouse - FL', was: '154', value: '144' }, { label: 'Retail Hub - TX', was: '0', value: '10' }],
        button: { label: 'Move 10 units', does: 'confirm', act: { kind: 'move-stock', item: '', name: glide.name, units: 10, from: '', to: '', was: { from: 154, to: 0 } } }, state: 'open',
      },
    },
    {
      label: 'Sent for approval',
      args: {
        title: 'Take stock off, after approval', products: [glide], rows: [{ label: 'Bondi Junction', was: '39', value: '36' }, { label: 'Reason', value: 'Damaged' }],
        state: 'done', result: 'Sent for approval. Stock stays at 39 until then.', link: { label: 'Open request', act: { kind: 'open-page', routeName: 'Inventory' } }, undo: { kind: 'change-stock', day: '2026-12-26' },
      },
    },
  ]),
}

/** Who it is for, what is in it at the price they pay, and how it goes out. Nothing is sent. */
export const DraftOrder: Story = {
  args: {
    title: 'Draft order for Northside Tire & Brake',
    subtitle: 'Nina Kowalski · nina.kowalski@example.com',
    total: '$93.19',
    products: [{ name: 'Cabin Air Filter', variant: '$16.49 each', qty: 4, productId: 4009 }, { name: 'Cartridge Oil Filter', variant: '$8.62 each', qty: 2, productId: 4007 }],
    rows: [{ label: 'Prices', value: 'Wholesale, 25% less' }, { label: 'Shipping', value: 'Standard, $9.99' }, { label: 'Sold by', value: 'Torqline Auto Parts (demo)' }],
    button: { label: 'Save as draft', does: 'confirm', act: { kind: 'new-draft', input: {} as never } },
    state: 'open',
  },
}

const pauseJourney: JobCardProps = {
  title: 'Welcome Series — 5-Step Onboarding',
  subtitle: 'Journey',
  statuses: [{ status: 'Active', type: 'campaign' }],
  rows: [{ label: 'Starts with', value: 'List Join' }, { label: 'Entered', value: '18,432' }, { label: 'Finished', value: '14,231' }, { label: 'Still in it', value: '4,201' }],
  button: { label: 'Pause journey', does: 'confirm', act: { kind: 'pause-campaigns', of: [] } },
  state: 'open',
}

/** Who is in it when it stops. Switching it on again happens on its own page, or with Undo. */
export const PauseJourney: Story = {
  render: stack({ DvJobCard }, [
    { label: 'Before', args: pauseJourney },
    { label: 'Done', args: { ...pauseJourney, state: 'done', statuses: [{ status: 'Paused', type: 'campaign' }], result: 'The journey is paused.', link: { label: 'Open journey', act: { kind: 'open-page', routeName: 'Journeys' } }, undo: { kind: 'pause-campaigns', day: '2026-12-28' } } },
  ]),
}

const report = (id: string) => ({ kind: 'open-page' as const, routeName: 'CampaignReport' as const, params: { id } })
/** Two campaigns with their report's own figures. The better one is bold, where one is better; each name opens its report. */
export const SideBySide: Story = {
  args: {
    title: 'Side by side',
    compare: {
      columns: [
        { title: 'Last Order Dates for Holiday Delivery', subtitle: 'Dec 16', act: report('106') },
        { title: 'VIP Thank-You — First Look at the New Year', subtitle: 'Dec 10', act: report('105') },
      ],
      rows: [
        { label: 'Sent', values: ['45,231', '312'] },
        { label: 'Delivered', values: ['98.6%', '98.7%'] },
        { label: 'Opened', values: ['45.4%', '91.2%'], best: 1 },
        { label: 'Clicked', values: ['15.4%', '39.3%'], best: 1 },
        { label: 'Unsubscribed', values: ['0.3%', '0.3%'] },
        { label: 'Revenue', values: ['$58,121', '$9,840'], best: 0 },
        { label: 'Per email', values: ['$1.30', '$31.95'], best: 1 },
      ],
    },
    button: { label: 'Open campaign reports', does: 'open', act: { kind: 'open-page', routeName: 'EmailCampaigns' } },
    state: 'open',
  },
}

/** A text as it arrives on a phone. It is saved as a draft; sending stays on its own page. */
export const TextMessage: Story = {
  args: {
    title: 'Winter Sale — VIP Members',
    message: 'Scooter Village: Our Winter Sale is on. Take a look: 0.mpt1.co/x7Fh2 Text STOP to opt-out',
    rows: [{ label: 'To', value: 'VIP Members, 312 contacts' }, { label: 'Length', value: '1 SMS, 89 of 160 characters' }],
    button: { label: 'Save as draft', does: 'confirm', act: { kind: 'new-text', input: {} as never } },
    state: 'open',
  },
}

const vips = { of: 'segment' as const, id: 1, name: 'VIP Members' }
/** How many contacts get the tag, or are in the file. The button says how many it changes. */
export const Contacts: Story = {
  render: stack({ DvJobCard }, [
    {
      label: 'A tag',
      args: {
        title: 'Tag contacts', subtitle: 'High-value customers · over $2,000', rows: [{ label: 'Tag', value: 'VIP' }, { label: 'Contacts', value: '460' }, { label: 'Have it already', value: '41' }],
        button: { label: 'Tag 419 contacts', does: 'confirm', act: { kind: 'tag-contacts', who: vips, tag: 'VIP', on: true, count: 419 } }, state: 'open',
      },
    },
    {
      label: 'A file',
      args: {
        title: 'Export contacts', subtitle: 'Lapsed 90 Days', figure: { value: '4,201', note: 'contacts' },
        rows: [{ label: 'File', value: 'lapsed-90-days-contacts.csv' }, { label: 'In it', value: 'Name, email, phone, status, tags, orders and what they spent' }],
        button: { label: 'Download file', does: 'confirm', act: { kind: 'export-contacts', who: vips, count: 4201 } }, state: 'open',
      },
    },
  ]),
}

const ticketPage = (id: string) => ({ kind: 'open-page' as const, routeName: 'TicketDetail' as const, params: { id } })
/** Where a ticket stands: what the customer wrote last, what the team answered, the order, and the note the team left. */
export const Ticket: Story = {
  args: {
    title: 'Where is my refund?',
    subtitle: '#1523 · Rohan Bhatia · Email',
    statuses: [{ status: 'Open', type: 'ticket' }],
    bubbles: [
      { author: 'Rohan Bhatia', time: '1 day ago', body: 'You refunded my order before it shipped, but I still don’t see the money on my card.' },
      { author: 'Chris Parker', time: '23 hours ago', body: 'Hi Rohan — your order was refunded in full to the card you paid with. I’m asking our payment provider where the money is now.' },
    ],
    rows: [{ label: 'Order', value: '#127440 · Refunded' }, { label: 'With', value: 'Chris Parker' }, { label: 'Pinned note', value: 'Finance confirms the full refund went out. (Deepak)' }],
    button: { label: 'Open ticket', does: 'open', act: ticketPage('1523') },
    state: 'open',
  },
}

const reply: JobCardProps = {
  title: 'Reply to Rohan Bhatia',
  subtitle: '#1523 · Where is my refund?',
  isReply: true,
  message: 'Hi Rohan,\n\nOrder #127440 was refunded in full on Dec 13: $1,040.00 went back the way you paid. If you don’t see it yet, your bank can tell you when it arrives.',
  rows: [{ label: 'To', value: 'rohan.bhatia@example.com' }, { label: 'Order', value: '#127440 · Refunded' }],
  button: { label: 'Put in reply box', does: 'confirm', act: { kind: 'ticket-reply', ticketId: 1523, number: '#1523', text: '', since: 0 } },
  state: 'open',
}
/** The words go into the ticket’s reply box. A person reads them there and presses Send. */
export const TicketReply: Story = {
  render: stack({ DvJobCard }, [
    { label: 'Before', args: reply },
    { label: 'Done', args: { ...reply, state: 'done', result: 'It is in the ticket’s reply box. Nothing was sent.', link: { label: 'Open ticket', act: ticketPage('1523') }, undo: { kind: 'ticket-reply', day: '2026-12-28', before: null, made: '' } } },
  ]),
}

const was = { assignee: 'Chris Parker', status: 'Open' as const, priority: 'Medium' as const }
/** One ticket with what changes on it, and several, each opened by its row. */
export const Tickets: Story = {
  render: stack({ DvJobCard }, [
    {
      label: 'One',
      args: {
        title: 'Give me an offer', subtitle: '#1519 · Abhinav Marla', rows: [{ label: 'With', value: 'Priya Shah', was: 'Unassigned' }, { label: 'Priority', value: 'High', was: 'Low' }],
        button: { label: 'Change ticket', does: 'confirm', act: { kind: 'change-tickets', to: { agent: 'Priya Shah', priority: 'High' }, of: [{ id: 1519, number: '#1519', was }] } }, state: 'open',
      },
    },
    {
      label: 'Several',
      args: {
        title: '2 tickets', rows: [{ label: 'Status', value: 'Closed' }],
        items: [
          { id: 'ticket:1523', title: 'Where is my refund?', subtitle: '#1523 · Rohan Bhatia · 23 hours ago · Chris Parker', statuses: [{ status: 'Open', type: 'ticket' }], act: ticketPage('1523') },
          { id: 'ticket:1514', title: 'Ticket count is wrong on dashboard', subtitle: '#1514 · Abhinav Marla · 77 days ago · Sushant Rana', statuses: [{ status: 'High', type: 'priority' }, { status: 'Pending', type: 'ticket' }], act: ticketPage('1514') },
        ],
        button: { label: 'Close 2 tickets', does: 'confirm', act: { kind: 'change-tickets', to: { status: 'Closed' }, of: [{ id: 1523, number: '#1523', was }, { id: 1514, number: '#1514', was }] } }, state: 'open',
      },
    },
  ]),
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

const subscriptionPage = (id: string) => ({ kind: 'open-page' as const, routeName: 'SubscriptionDetail' as const, params: { subscriptionId: id } })
const skipped: JobCardProps = {
  title: 'Emma Collins',
  subtitle: 'S-1001 · Unwind',
  statuses: [{ status: 'Active', type: 'subscription' }],
  rows: [{ label: 'Next charge', was: '11 Mar 2027', value: '11 Jun 2027' }, { label: 'Sends', value: '3 × Unwind' }, { label: 'Per delivery', value: '$83.97' }],
  button: { label: 'Skip delivery', does: 'confirm', act: { kind: 'change-subscription', what: 'skip', id: 'sub-1001', number: 'S-1001', was: '' } },
  state: 'open',
}
/** A delivery skipped on the button, what is opened on its page, and some that were found. */
export const Subscriptions: Story = {
  render: stack({ DvJobCard }, [
    { label: 'Before', args: skipped },
    { label: 'Done', args: { ...skipped, state: 'done', result: 'Skipped. The next charge is on 11 Jun 2027.', link: { label: 'Open subscription', act: subscriptionPage('sub-1001') }, undo: { kind: 'change-subscription', day: '2026-12-28', made: '' } } },
    {
      label: 'Some of them',
      args: {
        title: 'Subscriptions', state: 'open',
        items: [
          { id: 'subscription:sub-1009', title: 'Maya Reyes', subtitle: 'S-1009 · Clear Focus', statuses: [{ status: 'On hold', type: 'subscription' }], act: subscriptionPage('sub-1009') },
          { id: 'subscription:sub-1006', title: 'Noah Patel', subtitle: 'S-1006 · Vitaheal Electrolytes', statuses: [{ status: 'Payment failed', type: 'subscription' }], act: subscriptionPage('sub-1006') },
        ],
        button: { label: 'Open Subscribers', does: 'open', act: { kind: 'open-page', routeName: 'Subscribers' } },
      },
    },
  ]),
}

/** What a company owes, an application to decide on, and an invitation: each is finished on its own page. */
export const BusinessAccounts: Story = {
  render: stack({ DvJobCard }, [
    {
      label: 'Invoices',
      args: {
        title: 'Trade invoices', state: 'open',
        items: [
          { id: 'invoice:1', title: 'Northside Tire & Brake', subtitle: 'INV-1002 · #64002 · due Dec 24, 2026', statuses: [{ status: 'Overdue', type: 'invoice' }], figure: '$731.10', act: { kind: 'open-page', routeName: 'TradeInvoices' } },
          { id: 'invoice:2', title: 'Northside Westerville', subtitle: 'INV-1003 · #64003 · due Jan 23, 2027', statuses: [{ status: 'Open', type: 'invoice' }], figure: '$487.40', act: { kind: 'open-page', routeName: 'TradeInvoices' } },
        ],
        button: { label: 'Open invoices', does: 'open', act: { kind: 'open-page', routeName: 'TradeInvoices' } },
      },
    },
    {
      label: 'An application',
      args: {
        title: 'Riverbend Strength', subtitle: 'TA-1001 · Vitaheal (demo)', statuses: [{ status: 'Pending', type: 'application' }], state: 'open',
        rows: [{ label: 'Applicant', value: 'Marcus Reed' }, { label: 'Industry', value: 'Gym or fitness studio' }, { label: 'Monthly spend', value: 'About $1,500' }, { label: 'Documents', value: '1' }],
        button: { label: 'Review the application', does: 'open', act: { kind: 'open-page', routeName: 'WholesaleApplicationDetail', params: { id: 'ta-1' } } },
      },
    },
    {
      label: 'An invitation',
      args: {
        title: 'Invite tom@example.com', subtitle: 'Nothing is sent until you press Send there', state: 'open',
        rows: [{ label: 'Role', value: 'Stock Counter' }, { label: 'Allows', value: 'Counts and adds stock. Counts, and any stock taken off, go to someone who can approve them.' }],
        button: { label: 'Open the invitation', does: 'open', act: { kind: 'open-invite', emails: ['tom@example.com'], roleIds: ['role-mcc-stock-counter'] } },
      },
    },
  ]),
}
