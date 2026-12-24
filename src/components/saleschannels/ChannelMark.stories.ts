import type { Meta, StoryObj } from '@storybook/vue3'
import ChannelMark from './ChannelMark.vue'
import type { SalesChannel } from '@/stores/useSalesChannels'
import { grid } from '@/stories/storyTemplate'

const channel = (own: Partial<SalesChannel>): SalesChannel => ({
  id: 'atlas', accountId: '2000290', name: 'Atlas Outfitters', type: 'web_store', provider: 'maropost_store_builder', status: 'connected', health: 'healthy',
  connectedClouds: ['commerce'], createdAt: '2026-05-01T09:00:00Z', updatedAt: '2026-05-01T09:00:00Z', lastActivityAt: '2026-05-01T09:00:00Z', ...own,
})
const marketplace = (name: string, marketplaceId: string) => channel({ id: marketplaceId, name, type: 'marketplace', provider: 'cresco', marketplace: { marketplaceId } as SalesChannel['marketplace'] })

const meta = {
  title: 'Product/Sales Channels/ChannelMark',
  component: ChannelMark,
  tags: ['autodocs'],
  parameters: {
    docs: { description: { component: 'A sales channel at a glance, in Sales Channels and Merchandising’s list of stores: the top of a web store’s home page, a marketplace’s own colours (`color.channelMark.<brand>`), or the store’s initials. Decorative: write the channel’s name beside it.' } },
  },
  args: { channel: channel({}) },
} satisfies Meta<typeof ChannelMark>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const EveryKind: Story = {
  render: grid({ ChannelMark }, [
    { label: 'Store with a theme', args: { channel: channel({ id: 'lumos-demo', webStore: { blueprint: { original: 'lumos', slot: 5 } } as SalesChannel['webStore'] }) } },
    { label: 'Store without one', args: {} },
    { label: 'Shopify', args: { channel: channel({ name: 'Fashion Boutique', provider: 'shopify' }) } },
    { label: 'Offline store', args: { channel: channel({ id: 'pos-store', name: 'POS Store', type: 'offline_store' }) } },
    { label: 'Amazon', args: { channel: marketplace('Amazon', 'amazon-us') } },
    { label: 'Walmart', args: { channel: marketplace('Walmart', 'walmart-us') } },
    { label: 'eBay', args: { channel: marketplace('eBay', 'ebay-us') } },
    { label: 'TikTok Shop', args: { channel: marketplace('TikTok Shop', 'tiktok-us') } },
    { label: 'Temu', args: { channel: marketplace('Temu', 'temu-au') } },
  ], { columns: 'repeat(auto-fit, minmax(140px, 1fr))' }),
}
