import type { Meta, StoryObj } from '@storybook/vue3'
import { ref } from 'vue'
import { isolateStorage, overlayDocs } from '@/stories/decorators'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import TradeUserRemoval from './TradeUserRemoval.vue'

const meta = {
  title: 'Product/B2B/TradeUserRemoval',
  component: TradeUserRemoval,
  tags: ['autodocs'],
  decorators: [isolateStorage],
  parameters: { docs: { ...overlayDocs().docs, description: { component: '### Overview\nRevoke a Northside admin with a replacement or leave the appointment vacant. A buyer only needs confirmation.' } } },
} satisfies Meta<typeof TradeUserRemoval>
export default meta
type Story = StoryObj<typeof meta>

function example(alternate: boolean): Story {
  return {
    render: () => ({
      components: { TradeUserRemoval },
      setup() {
        const trade = useTradeAccountsStore()
        const sample = () => alternate ? trade.buyerFor('torqline-demo', 'avery.keene@example.com') : trade.buyers.find(b => b.company.channelId === 'torqline-demo' && b.isCompanyAdmin)
        const selected = ref(sample())
        return { sample, selected }
      },
      template: '<v-btn @click="selected = sample()">Open example</v-btn><TradeUserRemoval v-model="selected" />',
    }),
  }
}

export const Default = example(false)
export const Buyer = example(true)
