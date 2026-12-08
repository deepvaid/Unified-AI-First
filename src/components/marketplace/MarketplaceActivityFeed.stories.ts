import type { Meta, StoryObj } from '@storybook/vue3'
import MarketplaceActivityFeed from './MarketplaceActivityFeed.vue'
import { constrain } from '@/stories/decorators'
import { marketplaceFor } from '@/marketplace/catalog'
import { seededMarketplaceChannels } from '@/marketplace/seeds'
import { listingsFor } from '@/marketplace/listings'
import { activityFor, type ActivityEntry } from '@/marketplace/activity'

const NOW = Date.now()
const HOUR = 3_600_000
const ebay = seededMarketplaceChannels(NOW)[1]!
const marketplace = marketplaceFor('ebay-us')!

/** A few orders as the order store holds them: enough for imports to show between the syncs. */
const orders = [1, 3, 5].map((hours, i) => ({ id: 9000 + i, orderNumber: `#${13900 + i}`, at: NOW - hours * HOUR }))

const entries: ActivityEntry[] = activityFor({
  channelId: ebay.id,
  marketplace,
  connection: ebay.marketplace!,
  listings: listingsFor({ channelId: ebay.id, marketplace, connection: ebay.marketplace! }, NOW),
  orders,
  fulfilments: [],
  returns: [],
  cancellations: [],
  extra: [{ id: 'sync:now', at: new Date(NOW - 2 * 60_000).toISOString(), kind: 'sync', text: 'Synced with eBay US on request' }],
}, NOW)

const meta = {
  title: 'Product/Marketplace/MarketplaceActivityFeed',
  component: MarketplaceActivityFeed,
  tags: ['autodocs'],
  decorators: [constrain('dialog')],
  parameters: {
    docs: {
      description: {
        component: `
### Overview
A marketplace channel's **Recent activity** (PRD "Recent Activity"): the latest sync events, newest
first — products sent, stock updated, orders imported, tracking sent back, returns, cancellations and
failures. Each row is an \`MpListRow variant="divided"\` with an icon per kind
(\`ACTIVITY_ICONS\` in \`src/marketplace/activity.ts\`); a failure says what failed in words, the icon
colour only helps it stand out.

\`limit\` shows the newest few (the Overview card); without it the whole feed shows (the Activity tab).
        `,
      },
    },
  },
  args: {
    entries,
    now: NOW,
  },
} satisfies Meta<typeof MarketplaceActivityFeed>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** The Overview card: the newest six. */
export const Overview: Story = {
  args: { limit: 6 },
}

/** A channel with nothing synced yet. */
export const Empty: Story = {
  args: { entries: [] },
}
