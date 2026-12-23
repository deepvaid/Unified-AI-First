import type { Meta, StoryObj } from '@storybook/vue3'
import { ref } from 'vue'
import AdjustStockDrawer from './AdjustStockDrawer.vue'
import { freshStock, isolateStorage, overlayDocs } from '@/stories/decorators'
import { useCommerceStore } from '@/stores/useCommerce'

const LOCATIONS = [{ id: 'loc-bondi', name: 'Bondi Junction' }, { id: 'loc-chadstone', name: 'Chadstone' }]
const CAP = 'pos-CAP-001-NVY'
const OWNER = { actor: 'Sarah Connor', mayApprove: true, approvers: ['Sarah Connor'] }
const COUNTER = { actor: 'Jake Thompson', mayApprove: false, approvers: ['Sarah Connor'] }

/** Types into a field of the open panel, as its label names it. */
async function type(label: string, text: string) {
  await new Promise((resolve) => setTimeout(resolve, 400))
  const field = [...document.querySelectorAll<HTMLElement>('.mp-drawer-wrapper .v-input')].find((el) => el.querySelector('label')?.textContent?.startsWith(label))
  const input = field?.querySelector<HTMLInputElement>('input')
  if (!input) throw new Error(`No "${label}" field in the panel`)
  input.value = text
  input.dispatchEvent(new Event('input', { bubbles: true }))
}

const meta = {
  title: 'Product/Products/AdjustStockDrawer',
  component: AdjustStockDrawer,
  tags: ['autodocs'],
  decorators: [freshStock, isolateStorage],
  parameters: {
    ...overlayDocs('760px'),
    docs: {
      ...overlayDocs('760px').docs,
      description: {
        component: `
### Overview
Changes one item's stock at one location by hand, from Products › Inventory (the row menu, or a figure
on By location). An \`MpDrawerWrapper\` with the location, a new count or a change, and a reason.

### Behaviour
- **Whoever can approve** ("Approve stocktakes and stock adjustments") changes stock at once. Nothing is
  added to their steps.
- **Anyone else** adds stock at once. When their figure is lower, the panel says who approves it, asks
  for a reason and an optional note, and the button reads **Submit for approval**. Stock does not change
  until it is approved: see StockAdjustmentRequest.
- **Reasons fit the change:** a delivery never takes stock off, damage never adds any.
- **While a count or a request has the item**, someone who cannot approve can only book in what arrives.
  Whoever can approve is told about a waiting request, so the same units don't come off twice.
- **A kit made from its parts** has no stock of its own to adjust.
        `,
      },
    },
  },
  args: { modelValue: true, itemId: CAP, location: 'loc-bondi', locations: LOCATIONS, ...OWNER },
  render: (args) => ({
    components: { AdjustStockDrawer },
    setup: () => ({ args, open: ref(args.modelValue) }),
    template: `
      <v-btn color="primary" variant="flat" @click="open = true">Adjust stock</v-btn>
      <AdjustStockDrawer v-bind="args" v-model="open" />
    `,
  }),
} satisfies Meta<typeof AdjustStockDrawer>

export default meta
type Story = StoryObj<typeof meta>

/** The owner's panel: saved at once. */
export const Default: Story = {}

/** A Stock Counter typed a lower count: it goes to someone who can approve it. */
export const NeedsApproval: Story = {
  args: COUNTER,
  play: () => type('New count', '1'),
}

/** The item is already waiting for approval, so only what arrives can be booked in. */
export const AlreadyWaiting: Story = {
  args: COUNTER,
  decorators: [(story) => ({
    components: { story },
    setup() {
      const store = useCommerceStore()
      const now = store.inventoryById.get(CAP)?.stockByLocation['loc-bondi'] ?? 0
      store.requestAdjustment(CAP, now - 2, 'loc-bondi', 'Jake Thompson', 'Damaged')
    },
    template: '<story />',
  })],
}
