import { onBeforeUnmount } from 'vue'
import type { Meta, StoryObj } from '@storybook/vue3'
import PlgTwoStepGate from './PlgTwoStepGate.vue'
import { isolateStorage, overlayDocs } from '@/stories/decorators'
import { useAccountsStore } from '@/stores/useAccounts'
import { usePlgStore } from '@/stores/usePlg'

const meta = {
  title: 'Product/PLG/PlgTwoStepGate',
  component: PlgTwoStepGate,
  tags: ['autodocs'],
  decorators: [isolateStorage],
  parameters: {
    docs: {
      ...overlayDocs('480px').docs,
      description: {
        component: `
### Overview
"Two-step sign-in is required": over the first page of the app a paid account opens, until it is set
up. Three steps: why, connect an authenticator app, save the recovery codes. Nothing is enrolled, and
any six digits confirm.

It takes no props. \`usePlgStore().needsTwoStep\` decides: an account someone signed up for, once it has
paid here. A trial does without it, and the accounts that came with the prototype are never asked.

**Use when:** mounted once in the app shell (\`App.vue\`), beside the page and not over a full page.

### A11y
- \`MpDialog\` with \`:dismissible="false"\`: no close button, and Escape and the scrim do nothing, because it has to be done.
- Each step moves the keyboard to its own start.
        `,
      },
    },
  },
} satisfies Meta<typeof PlgTwoStepGate>

export default meta
type Story = StoryObj<typeof meta>

/** Someone who has just paid. */
export const Default: Story = {
  render: () => ({
    components: { PlgTwoStepGate },
    setup() {
      const accounts = useAccountsStore()
      const plg = usePlgStore()
      const before = accounts.activeId
      const id = plg.createTrialAccount({ firstName: '', lastName: '', email: 'sam@birchsupply.example', companyName: 'Birch Supply', ownerName: null })
      accounts.switchTo(id)
      plg.activatePaidPlan({ selections: { commerce: 'build' }, cycle: 'monthly', payment: { description: 'Commerce Cloud — Build', amount: 29 } })
      onBeforeUnmount(() => {
        accounts.switchTo(before)
        accounts.removeAccount(id)
        plg.resetAccount(id)
      })
    },
    template: '<PlgTwoStepGate />',
  }),
}
