import type { Meta, StoryObj } from '@storybook/vue3'
import CheckoutBuilderInspector from './CheckoutBuilderInspector.vue'
import { constrain, isolateStorage } from '@/stories/decorators'

const EXPRESS = [
  { id: 'apple_pay', label: 'Apple Pay' },
  { id: 'google_pay', label: 'Google Pay' },
]
const PAYMENT = [
  { id: 'card', label: 'Credit or debit card', provider: 'Stripe' },
  { id: 'apple_pay', label: 'Apple Pay', provider: 'Stripe' },
  { id: 'google_pay', label: 'Google Pay', provider: 'Stripe' },
  { id: 'afterpay', label: 'Afterpay', provider: 'Maropay' },
]

const meta = {
  title: 'Product/Sales Channels/CheckoutBuilderInspector',
  component: CheckoutBuilderInspector,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: `
### Overview
The **checkout builder's** settings panel (Store › Payments › Checkout builder): the fields for the
layer picked in Layers, from UAT's checkout builder, plus the saved-address settings MCB-12397 asked for
under **Addresses**. Every change goes to the store's draft at once (\`useCheckoutSettingsStore\`), so the
builder's preview follows it; shoppers get it after a Publish.

### Behaviour
- **Background**: the checkout's own colours, pictures and fonts. Empty is the store theme's. Text
  hard to read says so under the colour the merchant set, as advice, the theme's colours counting for
  every field left empty.
- **Express checkout** and **Payment methods**: the store's own methods, in an order the merchant sets,
  each shown or hidden. With none offered, the panel says where to set payments up; with every payment
  method hidden, a warning says shoppers can't pay by filling in the checkout.
- A section with blocks (Customer details, Delivery methods) lists its blocks to open.

### A11y
- Every field has its own label: "Primary fill", not "Fill" twice.
- A method's row names its buttons: "Move Apple Pay up", "Show Apple Pay".
        `,
      },
    },
  },
  decorators: [constrain('compact'), isolateStorage],
  args: {
    channelId: 'story-store',
    part: 'background',
    label: 'Background',
    express: EXPRESS,
    payment: PAYMENT,
    ownPaymentOrder: PAYMENT.map((m) => m.id),
    paymentsTo: '/',
    threeSteps: false,
    pricedDelivery: true,
  },
} satisfies Meta<typeof CheckoutBuilderInspector>

export default meta
type Story = StoryObj<typeof meta>

/** Background: the checkout's colours, pictures and fonts, each the theme's until set. */
export const Default: Story = {}

/** Addresses: a company field, and how a signed-in buyer's saved addresses show. */
export const Addresses: Story = {
  args: { part: 'addresses', label: 'Addresses' },
}

/** Payment methods: terms, and the store's methods in the merchant's order. */
export const PaymentMethods: Story = {
  args: { part: 'payment', label: 'Payment methods' },
}

/** Express checkout on a store that offers no express methods yet. */
export const NoExpressMethods: Story = {
  args: { part: 'express', label: 'Express checkout', express: [] },
}

/** Delivery methods on a store whose every method is free, as a demo store's pages say. */
export const FreeDeliveryOnly: Story = {
  args: { part: 'delivery-list', label: 'Delivery methods', pricedDelivery: false },
}
