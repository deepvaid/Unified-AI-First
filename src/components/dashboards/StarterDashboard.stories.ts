import { onBeforeUnmount } from 'vue'
import type { Meta, StoryObj } from '@storybook/vue3'
import StarterDashboard from './StarterDashboard.vue'
import { isolateStorage } from '@/stories/decorators'
import { useAccountsStore } from '@/stores/useAccounts'
import { useOnboardingStore } from '@/stores/useOnboarding'
import { usePlgStore } from '@/stores/usePlg'

const meta = {
  title: 'Product/Dashboards/StarterDashboard',
  component: StarterDashboard,
  tags: ['autodocs'],
  decorators: [isolateStorage],
  parameters: {
    docs: {
      description: {
        component: `
### Overview
The dashboard of an account someone signed up for: how far its setup is, and its own products, orders,
sales and contacts. The charts of the other dashboards draw the demo company's sales, so a new account
does not have them; it takes no widgets.

**Use when:** the account in the address has an owner (\`usePlgStore().signedUp(accountId)\`).
\`DashboardView\` does this, and the replica's dashboard at \`/current\`.

**Don't use when:** the account came with the prototype: it has the full dashboards.
        `,
      },
    },
  },
} satisfies Meta<typeof StarterDashboard>

export default meta
type Story = StoryObj<typeof meta>

/** A new account, with nothing in it yet. */
export const Default: Story = {
  args: { accountId: '' },
  render: () => ({
    components: { StarterDashboard },
    setup() {
      const accounts = useAccountsStore()
      const plg = usePlgStore()
      const before = accounts.activeId
      const id = plg.createTrialAccount({ firstName: '', lastName: '', email: 'sam@birchsupply.example', companyName: 'Birch Supply', ownerName: null })
      accounts.switchTo(id)
      useOnboardingStore().reset()
      onBeforeUnmount(() => {
        accounts.switchTo(before)
        accounts.removeAccount(id)
        plg.resetAccount(id)
      })
      return { id }
    },
    template: '<StarterDashboard :account-id="id" />',
  }),
}
