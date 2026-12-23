import { ref } from 'vue'
import type { Meta, StoryObj } from '@storybook/vue3'
import MaropayRefundDrawer from './MaropayRefundDrawer.vue'
import { money } from '@/maropay/money'
import { fail, ok } from '@/maropay/model'
import type { Money } from '@/maropay/money'
import type { Payment } from '@/maropay/model'
import { storyPayment } from './storyFixtures'
import { overlayDocs } from '@/stories/decorators'

const ours = storyPayment('m10', (p) => p.status === 'captured' && p.provider === 'maropay')
const paypal = storyPayment('m06', (p) => p.status === 'captured' && p.provider === 'paypal')
const byHand: Payment = { ...ours, provider: 'bank_deposit', methodId: 'bank_deposit', methodLabel: 'Direct bank transfer' }

/** A stand-in for the store action: refunds succeed in the story without touching real state. */
function fakeRefund(payment: Payment) {
  return (amount: Money, reason: string, key: string) => ok({
    payment,
    refund: { id: 're_story', amount, reason, status: 'succeeded' as const, at: new Date().toISOString(), idempotencyKey: key, provider: payment.provider, failureReason: null },
  })
}

const meta = {
  title: 'Product/Maropay/MaropayRefundDrawer',
  component: MaropayRefundDrawer,
  tags: ['autodocs'],
  parameters: {
    docs: {
      ...overlayDocs().docs,
      description: {
        component: `
### Overview
Refund a payment from its Maropay page or from the order. Composes \`MpDrawerWrapper\` at \`sm\`. The
amount defaults to what's left to refund and can't exceed it; the note says where the money comes
from (the Maropay balance, fees not returned) — or, for a payment an **earlier provider** took,
that the refund goes back through that provider and never touches the Maropay balance. Money that
arrived **outside the store** (bank deposit, cheque, cash on delivery) is only recorded: the drawer
tells the merchant to send it themselves.

The page passes the store action as \`refund\`. The drawer keeps one idempotency key per attempt:
pressing Refund twice, or retrying after a timeout, can't refund twice. A refund the shopper's bank
rejects keeps the drawer open with the reason.

**Use when:** refunding a Maropay-tracked payment.

**Don't use when:** the order has no tracked payment — the order page keeps its own drawer.

### A11y
- **Provides:** a labelled amount field whose error says the limit; outcomes are \`MpAlert\`s with
  live regions.
        `,
      },
    },
  },
  args: {
    modelValue: true,
    payment: ours,
    remaining: ours.amount,
    storeName: 'Atlas Outfitters',
    refund: fakeRefund(ours),
  },
  // Storybook does not write `update:modelValue` back into args, so the story holds the open state.
  render: (args) => ({
    components: { MaropayRefundDrawer },
    setup() {
      const open = ref(args.modelValue)
      return { args, open }
    },
    template: `
      <div>
        <v-btn variant="outlined" @click="open = true">Reopen</v-btn>
        <MaropayRefundDrawer v-bind="args" v-model="open" />
      </div>
    `,
  }),
} satisfies Meta<typeof MaropayRefundDrawer>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** A payment PayPal took before the store switched: the refund goes back through PayPal. */
export const OriginalProvider: Story = {
  args: { payment: paypal, remaining: paypal.amount, refund: fakeRefund(paypal) },
}

/** Paid by bank transfer: nothing is sent from here, so the merchant is told to send the money. */
export const SentByHand: Story = {
  args: { payment: byHand, remaining: byHand.amount, refund: fakeRefund(byHand) },
}

/** The store can't cover the refund right now (the reviewer's "Balance too low" switch): a reason chosen and Refund pressed, what stopped it shown. */
export const Refused: Story = {
  args: {
    remaining: money(ours.amount.amount - 2500, 'USD'),
    refund: () => fail('insufficient_balance', 'Your Maropay balance can’t cover this refund right now. It can be issued once new payments settle.'),
  },
  // The refusal only shows once Refund is pressed; the drawer and the select's menu teleport, so they are found in `document`.
  play: async () => {
    await new Promise((resolve) => setTimeout(resolve, 400))
    document.querySelector('.mp-drawer-wrapper .v-select .v-field')?.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    await new Promise((resolve) => setTimeout(resolve, 400))
    document.querySelector<HTMLElement>('.v-overlay-container .v-list-item')?.click()
    await new Promise((resolve) => setTimeout(resolve, 300))
    const refund = [...document.querySelectorAll<HTMLButtonElement>('.mp-drawer-wrapper button')].find((b) => b.textContent?.trim().startsWith('Refund'))
    refund?.click()
    await new Promise((resolve) => setTimeout(resolve, 700))
  },
}
