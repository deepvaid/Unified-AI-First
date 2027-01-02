import type { Meta, StoryObj } from '@storybook/vue3'
import { ref } from 'vue'
import { constrain, isolateStorage } from '@/stories/decorators'
import { NOBODY_CHOSEN, asCustomer, blankWhoFor } from '@/b2b/whoFor'
import type { WhoFor } from '@/b2b/whoFor'
import { contactFact } from '@/business/contacts'
import { usePlgStore } from '@/stores/usePlg'
import WhoForChooser from './WhoForChooser.vue'

const people = (count: number) => Array.from({ length: count }, (_, index) => asCustomer(contactFact(index * 7)))

const meta = {
  title: 'Product/B2B/WhoForChooser',
  component: WhoForChooser,
  tags: ['autodocs'],
  decorators: [isolateStorage, constrain('dialog')],
  parameters: {
    docs: {
      description: {
        component: `### Overview
Who something in a store is for: everyone, or the people chosen here, a contact list, tag or group and customers by name, together.

**Use when:** a price list, or anything else a store gives to some customers only. Say what they get in \`what\` ("these products").

**How it behaves:** everyone has to be picked, so an empty choice is never everyone: the page gets \`whoForProblem\` from \`src/b2b/whoFor.ts\` and passes it as \`error\`. Customers by name come with Professional; on a lower plan the choice is locked, and customers chosen before stay on the list. **Add customers** opens \`CustomerPickerDialog\`.`,
      },
    },
  },
} satisfies Meta<typeof WhoForChooser>
export default meta
type Story = StoryObj<typeof meta>

function example(start: Partial<WhoFor>, { error = '', essential = false } = {}): Story {
  return {
    args: { accountId: '2000290', modelValue: { ...blankWhoFor(), ...start }, error },
    render: (args) => ({
      components: { WhoForChooser },
      setup() {
        usePlgStore().applyDemoPreset(essential ? 'paid-essential' : 'paid-professional')
        const who = ref(args.modelValue)
        return { args, who }
      },
      template: '<WhoForChooser v-bind="args" v-model="who" />',
    }),
  }
}

/** A contact list, and three customers who are not on it. */
export const Default = example({ value: 'Business accounts', customers: people(3) })
/** A price agreed with a company: whoever buys for it, at every location. */
export const Companies = example({ companies: [{ id: 'co-ta-4004', name: 'Northside Tire & Brake' }] })
/** Somebody tried to save it with nobody chosen. */
export const NobodyChosen = example({}, { error: NOBODY_CHOSEN })
export const Everyone = example({ everyone: true })
/** Hundreds: the list has its own search, and comes ten to a page. */
export const ManyCustomers = example({ customers: people(240) })
/** One was deleted from Contacts after being chosen. */
export const CustomerDeleted = example({ customers: [{ id: 0, name: 'Robin Vale', email: 'robin.vale@example.com' }, ...people(2)] })
/** Free trial, Build and Essential: the choice is there to see. */
export const LowerPlan = example({ value: 'Business accounts' }, { essential: true })
/** After a move to a lower plan: the customers stay on the list, and nobody gets the price. */
export const AfterDowngrade = example({ customers: people(3) }, { essential: true })
