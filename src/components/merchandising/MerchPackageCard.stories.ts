import { computed, defineComponent, h, onBeforeUnmount, type Component } from 'vue'
import type { Meta, StoryObj } from '@storybook/vue3'
import MerchAddButton from './MerchAddButton.vue'
import MerchLimitNote from './MerchLimitNote.vue'
import MerchLocked from './MerchLocked.vue'
import MerchPackageCard from './MerchPackageCard.vue'
import MerchSessionBanner from './MerchSessionBanner.vue'
import { provideMerchLinks } from '@/composables/useMerchLinks'
import { isolateStorage, overlayDocs } from '@/stories/decorators'
import { useAccountsStore } from '@/stores/useAccounts'
import { useDemoStores } from '@/stores/useDemoStores'
import { useMerchandisingStore } from '@/stores/useMerchandising'
import { usePlgStore, type PlgAccountState } from '@/stores/usePlg'

/** A store of an account somebody signed up for, in the state a story shows, around the part it is about. */
function inStore(show: () => ReturnType<typeof h>[], state: { sessions?: number; synonyms?: number; plan?: Partial<PlgAccountState> } = {}): Component {
  return defineComponent({
    setup() {
      const accounts = useAccountsStore()
      const plg = usePlgStore()
      const merch = useMerchandisingStore()
      const demo = useDemoStores()
      const before = accounts.activeId
      const accountId = plg.createTrialAccount({ firstName: '', lastName: '', email: 'sam@birchsupply.example', companyName: 'Birch Supply', ownerName: null })
      accounts.switchTo(accountId)
      const channelId = demo.createTrialStore(accountId, 'Birch Supply').id
      merch.setActiveChannel(channelId)
      for (let i = 0; i < (state.synonyms ?? 0); i++) merch.createSynonym({ type: 'two_way', queries: [`word ${i}`, `other ${i}`], leadsTo: [] })
      merch.setSessions(channelId, state.sessions ?? 0)
      Object.assign(plg.states[accountId]!, state.plan)
      provideMerchLinks({
        accountId: computed(() => accountId),
        channelId: computed(() => channelId),
        to: (name, params = {}) => ({ name, params: { accountId, channelId, ...params } }),
      })
      onBeforeUnmount(() => {
        merch.setActiveChannel('')
        demo.remove(channelId)
        accounts.switchTo(before)
        accounts.removeAccount(accountId)
        plg.resetAccount(accountId)
      })
      return () => h('div', { class: 'd-flex flex-column gap-5' }, show())
    },
  })
}
const story = (component: Component) => ({ render: () => ({ components: { Shown: component }, template: '<Shown />' }) })

const ON_BASIC: Partial<PlgAccountState> = { mode: 'paid', status: 'active', tiers: { commerce: 'build' } }

const meta = {
  title: 'Product/Merchandising/Packages',
  component: MerchPackageCard,
  tags: ['autodocs'],
  // Each story signs up for an account of its own and takes it away again.
  decorators: [isolateStorage],
  parameters: {
    docs: {
      ...overlayDocs('320px').docs,
      description: {
        component: `
### Overview
What a store's Merchandising package looks like on its pages. The rules are in
\`src/plg/merchandising.ts\` (what each package includes, what a free trial may make, sessions) and
the pages ask \`useMerchPackage()\`, so no page reads a package's name.

- **\`MerchPackageCard\`**: the package and its sessions, on the store's Overview.
- **\`MerchLimitNote\`**: how many of a thing a trial has used; an alert once it has them all. Nothing on a package.
- **\`MerchAddButton\`**: a page's "New …" button, off with the reason at the limit.
- **\`MerchLocked\`**: stands in for a page, or a part of one, that the package leaves out.
- **\`MerchSessionBanner\`**: above every page from 80% of the sessions.

The accounts that come with the prototype have every feature, so none of this shows on them.
        `,
      },
    },
  },
} satisfies Meta<typeof MerchPackageCard>

export default meta
type Story = StoryObj<typeof meta>

/** A store on its free trial. */
export const Default: Story = story(inStore(() => [h(MerchPackageCard)], { sessions: 12 }))

/** A Commerce store with no package bought: Basic comes with it. */
export const IncludedWithTheStore: Story = story(inStore(() => [h(MerchPackageCard)], { plan: ON_BASIC }))

/** Some of the trial's synonyms used: the count, and a button that works. */
export const RoomLeft: Story = story(inStore(() => [h('div', [h(MerchAddButton, { limit: 'synonyms', label: 'Add new' })]), h(MerchLimitNote, { limit: 'synonyms' })], { synonyms: 4 }))

/** All ten used: the alert says how to go on, and the button why it is off. */
export const LimitReached: Story = story(inStore(() => [h('div', [h(MerchAddButton, { limit: 'synonyms', label: 'Add new' })]), h(MerchLimitNote, { limit: 'synonyms' })], { synonyms: 10 }))

/** A page the package leaves out, on a store that had made something there. */
export const LockedPage: Story = {
  ...story(inStore(() => [h(MerchLocked, { feature: 'synonyms', kept: '10 synonyms' })], { plan: ON_BASIC })),
  parameters: overlayDocs('420px'),
}

/** 80% used: the banner warns, and nothing changes for shoppers. */
export const SessionsRunningOut: Story = story(inStore(() => [h(MerchSessionBanner), h(MerchPackageCard)], { sessions: 41_200 }))

/** A trial whose sessions are used up: shoppers still search and buy, on the store's own order. */
export const SessionsUsedUp: Story = story(inStore(() => [h(MerchSessionBanner), h(MerchPackageCard)], { sessions: 50_000 }))
