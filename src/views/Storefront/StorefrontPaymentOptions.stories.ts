import type { Meta, StoryObj } from '@storybook/vue3'
import { companyCredit } from '@/b2b/invoices'
import { emptyState } from '@/maropay/model'
import { money } from '@/maropay/money'
import { storefrontOffer } from '@/maropay/storefront'
import { torqlineFrame } from './listingStoryFixtures'
import StorefrontPaymentOptions from './StorefrontPaymentOptions.vue'

function example(amount: number) {
  const total = money(amount, 'USD')
  const offer = storefrontOffer(emptyState('sample', 0), 'torqline-demo', total, {
    tradeBankTransfer: true,
    companyName: 'Northside Dublin',
    tradeCredit: companyCredit({ creditLimit: 8000, paymentTerms: 'net30' }, [], 'USD'),
  })
  return {
    options: offer.methods, payButton: offer.payButton, total, name: 'payment-' + amount,
    methodId: amount > 800000 ? 'bank_deposit' : 'on_account',
  }
}

const meta = {
  title: 'Product/B2B/StorefrontPaymentOptions',
  component: StorefrontPaymentOptions,
  tags: ['autodocs'],
  // Checkout is drawn on the store's own theme, always light: on the admin's dark surface it was unreadable.
  decorators: [torqlineFrame()],
  parameters: { docs: { description: { component: '### Overview\nCompany credit at checkout. The payment choices reflect the total and the purchasing location’s available balance.' } } },
  args: example(200000),
} satisfies Meta<typeof StorefrontPaymentOptions>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const ExactLimit: Story = { args: example(800000) }
export const OverLimit: Story = { args: example(850000) }
