import type { Meta, StoryObj } from '@storybook/vue3'
import BillingPlanRow from './BillingPlanRow.vue'

const meta = {
  title: 'Product/Billing/BillingPlanRow',
  component: BillingPlanRow,
  tags: ['autodocs'],
  parameters: {
    docs: { description: { component: 'One line of “In your plan” on Account & Billing: a cloud or an add-on, what it did this month, and its price. The bar only repeats what the words say. A chip shows when the row is anything but active and paid.' } },
  },
  args: { name: 'Marketing Cloud', icon: 'send', cloud: 'marketing', detail: 'Professional · 640K of 10M emails sent this month', price: '$899.00', per: '/mo', percent: 6.4 },
} satisfies Meta<typeof BillingPlanRow>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const APlan: Story = {
  render: () => ({
    components: { BillingPlanRow },
    template: `
      <div>
        <BillingPlanRow name="Marketing Cloud" icon="send" cloud="marketing" detail="Professional · 640K of 10M emails sent this month" price="$899.00" per="/mo" :percent="6.4" />
        <BillingPlanRow name="Commerce Cloud" icon="shopping-cart" cloud="commerce" detail="Professional · 3.1K orders in the last 30 days" price="$789.00" per="/mo" />
        <BillingPlanRow name="Retail Cloud" icon="store" cloud="retail" detail="Professional · 3 of 10 registers in use" price="$799.00" per="/mo" :percent="30" chip-text="Payment failed" chip-color="error" />
        <BillingPlanRow name="Service Cloud" icon="headphones" cloud="service" detail="Free Trial · 1 of 1 chatbot live" :percent="100" chip-text="11 days left" chip-color="primary" />
        <BillingPlanRow name="Dedicated IP" icon="globe" detail="Improve deliverability with a dedicated IP address." price="$79.00" per="/mo" />
      </div>`,
  }),
}
