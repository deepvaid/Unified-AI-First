import type { Meta, StoryObj } from '@storybook/vue3'
import StoreDay from './StoreDay.vue'

const meta = {
  title: 'Product/Retail/StoreDay',
  component: StoreDay,
  tags: ['autodocs'],
  parameters: {
    docs: { description: { component: 'The day at the registers of some stores: sales by the hour against yesterday, registers that need someone, what each store took, what is selling and the latest sales. Retail’s overview shows it for the stores in scope, and an offline store’s page for that channel’s. Pass one store and the takings are per person. Its figures come from the register sales (`src/commerce/storeDay.ts`).' } },
  },
  args: { locationIds: ['loc-bondi', 'loc-chadstone', 'loc-auckland', 'loc-robson', 'loc-soho'] },
} satisfies Meta<typeof StoreDay>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** Inside one store: who sold what. */
export const OneStore: Story = { args: { locationIds: ['loc-soho'] } }
