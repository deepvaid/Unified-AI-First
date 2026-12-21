import type { Meta, StoryObj } from '@storybook/vue3'
import { ref } from 'vue'
import { isolateStorage, overlayDocs } from '@/stories/decorators'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import TradePaymentDrawer from './TradePaymentDrawer.vue'

const meta = {
  title: 'Product/B2B/TradePaymentDrawer',
  component: TradePaymentDrawer,
  tags: ['autodocs'],
  decorators: [isolateStorage],
  parameters: { docs: { ...overlayDocs().docs, description: { component: '### Overview\nRecord a full payment against an overdue sample invoice. A paid invoice shows its receipt.' } } },
} satisfies Meta<typeof TradePaymentDrawer>
export default meta
type Story = StoryObj<typeof meta>

function example(alternate: boolean): Story {
  return {
    render: () => ({
      components: { TradePaymentDrawer },
      setup() {
        const trade = useTradeAccountsStore()
        const sample = () => alternate ? trade.invoiceFor('torqline-demo', 64001) : trade.invoiceFor('torqline-demo', 64002)
        const selected = ref(sample())
        return { sample, selected }
      },
      template: '<v-btn @click="selected = sample()">Open example</v-btn><TradePaymentDrawer v-model="selected" />',
    }),
  }
}

export const Default = example(false)
export const Paid = example(true)
