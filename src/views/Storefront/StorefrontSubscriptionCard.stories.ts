import { computed, onUnmounted, ref } from 'vue'
import type { Decorator, Meta, StoryObj } from '@storybook/vue3'
import { localDateKey } from '@/maropay/model'
import { constrain, isolateStorage } from '@/stories/decorators'
import { useSubscriptionsStore } from '@/stores/useSubscriptions'
import { vitahealSubscriptions } from '@/storefront/vitahealDemo'
import { upcomingCharges } from '@/subscriptions/contracts'
import type { SubscriptionContract } from '@/subscriptions/contracts'
import { DEFAULT_SELF_SERVICE, copySelfService } from '@/subscriptions/settings'
import type { SelfServiceSettings } from '@/subscriptions/settings'
import StorefrontSubscriptionCard from './StorefrontSubscriptionCard.vue'
import type { SubscriptionQuestion } from './StorefrontSubscriptionCard.vue'
import { withStorefront } from './sections/storyContext'

// Vitaheal (demo)'s own seeded subscribers, as the store seeds them today. The card
// reads each one live from the subscriptions store, so an action taken in a story
// shows on the card; isolateStorage puts the browser's saved data back afterwards.
const VH = 'vitaheal-demo'
const seeded = vitahealSubscriptions(localDateKey(Date.now()))
const subscriber = (email: string): SubscriptionContract => seeded.find((c) => c.customer.email === email)!
const henry = subscriber('henry.walsh@example.com')
const emma = subscriber('emma.collins@example.com')
const jacob = subscriber('jacob.turner@example.com')

/** Vitaheal's self-service settings changed for the story, and put back when it unmounts. */
function withSettings(changes: Partial<SelfServiceSettings>): Decorator {
  return (story) => ({
    components: { story },
    setup() {
      const subscriptions = useSubscriptionsStore()
      const before = copySelfService(subscriptions.selfServiceFor(VH))
      subscriptions.saveSelfService(VH, { ...copySelfService(DEFAULT_SELF_SERVICE), ...changes })
      onUnmounted(() => subscriptions.saveSelfService(VH, before))
      return {}
    },
    template: '<story />',
  })
}

const meta = {
  title: 'Product/Storefront/StorefrontSubscriptionCard',
  component: StorefrontSubscriptionCard,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component: `
### Overview
One of a shopper's subscriptions on their account page (\`/account\`), under "Subscriptions". Shown
on Vitaheal (demo) with the store's own seeded subscribers. The same subscriptions, and the same
rules, are behind the admin's Commerce › Subscriptions › Subscribers.

### Anatomy
- **What they get:** the product (a link only when the store's shoppers can see it; a refill that
  only renewals send is plain text), the variant, the plan and what a delivery holds, and the status.
- **Facts:** the next delivery, the price per delivery (a starter kit's subscription is charged the
  refills' price), **Renews as** when later deliveries send another product ("3 × Unwind Refill"),
  the card it is paid with and its number.
- **Next deliveries:** the next three charge dates, each with its own **Skip**.
- **Actions:** Order now, Pause or Resume, Change plan, Change quantity, Change address, Cancel
  subscription, and Try the payment again after a declined card.

### Behaviour
- **The store decides what shoppers may do** (Commerce › Subscriptions › Settings): an action it
  switched off is not shown, and within its cutoff before a charge the changes to that delivery are
  gone, with a line saying why (\`shopperActions\`, \`changesClosed\` in src/subscriptions/settings.ts).
  A store that limits a pause asks for how many deliveries, and the subscription starts again by itself.
- **A plan's minimum orders** hold cancelling back: no Cancel, and a line says when it opens.
- **A renewal held because the store cannot send the product** (out of stock, no longer sold) reads
  "On hold", says why, and offers Cancel, never a payment to retry.
- Every action asks first, under the card. Emits \`update:asking\` (the page keeps one question open
  across its cards and closes it on sign-out) and \`done\` with what to tell the shopper.

Out of system on purpose (P4-8): it draws with the store's theme variables, not Marobase tokens.
        `,
      },
    },
  },
  decorators: [constrain('wide'), withStorefront({ channelId: VH }), isolateStorage],
  args: { contract: henry, asking: null },
  render: (args) => ({
    components: { StorefrontSubscriptionCard },
    setup() {
      const subscriptions = useSubscriptionsStore()
      const contract = computed(() => subscriptions.contractById(args.contract.id) ?? args.contract)
      const asking = ref<SubscriptionQuestion | null>(args.asking)
      const said = ref('')
      const done = (text: string) => {
        asking.value = null
        said.value = text
      }
      return { contract, asking, said, done }
    },
    template: `
      <div>
        <StorefrontSubscriptionCard v-model:asking="asking" :contract="contract" @done="done" />
        <p v-if="said" role="status">{{ said }}</p>
      </div>
    `,
  }),
} satisfies Meta<typeof StorefrontSubscriptionCard>

export default meta
type Story = StoryObj<typeof meta>

/** The Unwind Starter Kit after its first order: each later delivery is three refill bags at their price, and cancelling opens with the third. */
export const Default: Story = {}

/** Past the 3-month supply's third order: Cancel is offered. */
export const MinimumMet: Story = {
  args: { contract: emma },
}

/** The card was declined: the renewal waits, and the shopper can try the payment again. */
export const CardDeclined: Story = {
  args: { contract: subscriber('noah.patel@example.com') },
}

/** The refill the renewal sends is out of stock: on hold, nothing charged, and the shopper may cancel before the minimum. */
export const OutOfStock: Story = {
  args: { contract: subscriber('maya.reyes@example.com') },
}

/** Paused: Resume and Cancel only. */
export const Paused: Story = {
  args: { contract: subscriber('sophie.hayes@example.com') },
}

/** Cancelled: the day it ended, and nothing to do. */
export const Cancelled: Story = {
  args: { contract: subscriber('lily.carter@example.com') },
}

/** Skip pressed on the second of the next three deliveries: the others stay where they are. */
export const SkipAsked: Story = {
  args: { asking: { action: 'skip', date: upcomingCharges(henry, 3)[1]! } },
}

/** Order now pressed: what is charged today, what is sent, and when the delivery after it is. */
export const OrderNowAsked: Story = {
  args: { asking: { action: 'orderNow' } },
}

/** Change quantity: what each delivery then sends and costs. */
export const QuantityAsked: Story = {
  args: { asking: { action: 'quantity' } },
}

/** Change address, filled in with where deliveries go now. */
export const AddressAsked: Story = {
  args: { asking: { action: 'address' } },
}

/** A store that limits a pause to three deliveries: the shopper chooses how many, and deliveries start again by themselves. */
export const PauseLimited: Story = {
  args: { contract: emma, asking: { action: 'pause' } },
  decorators: [withSettings({ maxPauseDeliveries: 3 })],
}

/** Inside the store's 30-day cutoff before the next charge, with skipping switched off: only Order now and Cancel are left, and a line says why. */
export const ChangesClosed: Story = {
  args: { contract: jacob },
  decorators: [withSettings({ skip: false, cutoffDays: 30 })],
}
