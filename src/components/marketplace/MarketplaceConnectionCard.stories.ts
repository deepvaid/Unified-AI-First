import type { Meta, StoryObj } from '@storybook/vue3'
import MarketplaceConnectionCard from './MarketplaceConnectionCard.vue'
import { constrain } from '@/stories/decorators'
import { marketplaceFor } from '@/marketplace/catalog'
import { seededMarketplaceChannels } from '@/marketplace/seeds'

const NOW = Date.now()
const [amazon, ebay] = seededMarketplaceChannels(NOW)

const meta = {
  title: 'Product/Marketplace/MarketplaceConnectionCard',
  component: MarketplaceConnectionCard,
  tags: ['autodocs'],
  decorators: [constrain('drawer')],
  parameters: {
    docs: {
      description: {
        component: `
### Overview
The **Connection** card on a marketplace sales channel's Overview (PRD *Integration – Cresco
(Marketplace Maximizer)*, "Viewing a Marketplace"): the marketplace, the seller account connected in
Cresco, the connection status, the last successful sync, the sync health and the price rule.

The status is worked out, never stored (\`src/marketplace/connection.ts\`): *Syncing* for the first
seconds after connecting, *Sync issue* while the marketplace rejects any listing, else *Connected*.
It uses \`MpStatusChip type="connection"\` and the inline \`mp-label-value\` list.
        `,
      },
    },
  },
  args: {
    marketplace: marketplaceFor('amazon-us')!,
    connection: amazon!.marketplace!,
    state: 'connected',
    health: 'Healthy',
    now: NOW,
  },
} satisfies Meta<typeof MarketplaceConnectionCard>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

/** eBay with three listings the marketplace rejected. */
export const SyncIssue: Story = {
  args: {
    marketplace: marketplaceFor('ebay-us')!,
    connection: ebay!.marketplace!,
    state: 'sync_issue',
    health: '3 listings need attention',
  },
}

/** Seconds after returning from Cresco: the first sync is still running. */
export const JustConnected: Story = {
  args: {
    marketplace: marketplaceFor('walmart-us')!,
    connection: {
      ...amazon!.marketplace!,
      marketplaceId: 'walmart-us',
      sellerId: '10296738',
      connectedAt: new Date(NOW).toISOString(),
      lastSyncAt: new Date(NOW).toISOString(),
      productIndexes: [3, 4, 5],
    },
    state: 'syncing',
    health: '3 listings syncing',
  },
}
