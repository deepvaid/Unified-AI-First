import type { Meta, StoryObj } from '@storybook/vue3'
import { computed, ref } from 'vue'
import { overlayDocs } from '@/stories/decorators'
import PartnerFormDrawer from './PartnerFormDrawer.vue'

const meta = {
  title: 'Product/Partners/PartnerFormDrawer',
  component: PartnerFormDrawer,
  tags: ['autodocs'],
  args: { modelValue: true, title: 'Add app', subtitle: 'You can change all of this later', typed: false },
  parameters: {
    docs: {
      ...overlayDocs().docs,
      description: {
        component: `
## Overview
Every form of the partner portal that opens in a drawer (\`MpDrawerWrapper\`). The menu and the top bar stay in reach
beside it, so what is typed is never lost without a question: not by Escape, the X or a click beside it, and not by
going to another page or partner. The page says when something is typed. The footer's Cancel takes \`cancel\` from the slot.
`,
      },
    },
  },
} satisfies Meta<typeof PartnerFormDrawer>

export default meta
type Story = StoryObj<typeof meta>

const form = (first: string) => () => ({
  components: { PartnerFormDrawer },
  setup() {
    const open = ref(true)
    const name = ref(first)
    return { open, name, typed: computed(() => !!name.value) }
  },
  template: `
    <PartnerFormDrawer v-model="open" title="Add app" subtitle="You can change all of this later" :typed="typed">
      <v-text-field v-model="name" label="Name *" placeholder="Slotwise Delivery" />
      <template #footer="{ cancel }">
        <v-btn variant="text" class="text-none" @click="cancel">Cancel</v-btn>
        <v-btn color="primary" variant="flat" class="text-none" @click="open = false">Add app</v-btn>
      </template>
    </PartnerFormDrawer>`,
})

export const Default: Story = { render: form('') }

/** Closing it asks first. */
export const Typed: Story = { render: form('Till Roll') }
