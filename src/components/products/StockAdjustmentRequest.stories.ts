import type { Meta, StoryObj } from '@storybook/vue3'
import { computed } from 'vue'
import StockAdjustmentRequest from './StockAdjustmentRequest.vue'
import { freshStock, isolateStorage } from '@/stories/decorators'
import { useCommerceStore } from '@/stores/useCommerce'

const CAP = 'pos-CAP-001-NVY'
const AT = 'loc-bondi'

const meta = {
  title: 'Product/Products/StockAdjustmentRequest',
  component: StockAdjustmentRequest,
  tags: ['autodocs'],
  decorators: [freshStock, isolateStorage],
  parameters: {
    docs: {
      description: {
        component: `
### Overview
Units somebody took off by hand and may not approve themselves (Products › Inventory › Stocktakes).
One card says what will happen, "Take 2 off: 12 → 10", with the reason, the note, the value at cost and
who sent it.

### Behaviour
- **Two answers:** Approve, or Decline with a message for the sender. Whoever sent it can withdraw it.
- **Sales while it waits stay sold:** the figures are stock as it is now.
- **It cannot be approved** once the item's stock was corrected some other way, or the item is gone. The
  page says so, and Decline is left.
- **Last change before this** shows stock added just before units are taken off. Only people who can
  approve see it, and the value.
        `,
      },
    },
  },
} satisfies Meta<typeof StockAdjustmentRequest>

export default meta
type Story = StoryObj<typeof meta>

/** A request in the store, drawn for `actor`; `then` is what happened to it since. */
function request(mayApprove: boolean, then: (store: ReturnType<typeof useCommerceStore>, id: string) => void = () => {}): Partial<Story> {
  return {
    render: () => ({
      components: { StockAdjustmentRequest },
      setup() {
        const store = useCommerceStore()
        const now = store.inventoryById.get(CAP)?.stockByLocation[AT] ?? 0
        const id = store.requestAdjustment(CAP, now - 2, AT, 'Jake Thompson', 'Damaged', 'Brims crushed. They are in the returns bin.')
        then(store, id)
        const take = computed(() => store.stocktakes.find((t) => t.id === id))
        return { take, person: { actor: mayApprove ? 'Sarah Connor' : 'Jake Thompson', mayApprove, approvers: ['Sarah Connor'] } }
      },
      template: '<div class="d-flex flex-column ga-4"><StockAdjustmentRequest v-if="take" :take="take" site="Bondi Junction" v-bind="person" /></div>',
    }),
  }
}
const args = {} as NonNullable<Story['args']>

/** As the approver sees it. */
export const Default = { args, ...request(true) } as Story

/** As whoever sent it sees it, with Withdraw. */
export const Sender = { args, ...request(false) } as Story

/** Its stock was corrected another way meanwhile: only Decline is left. */
export const CannotApprove = { args, ...request(true, (store) => store.adjustStock(CAP, 1, AT, 'Sarah Connor', 'Recount', undefined, true)) } as Story

export const Approved = { args, ...request(true, (store, id) => store.postStocktake(id, 'Sarah Connor')) } as Story

export const Declined = { args, ...request(false, (store, id) => store.cancelStocktake(id, 'Sarah Connor', 'Check the back room first.')) } as Story
