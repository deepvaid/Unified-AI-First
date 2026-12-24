import { computed } from 'vue'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'

/**
 * An order's sales channel in words. The web stores that sell the shared catalogue are one channel,
 * "Online Store", in every report; on an order the store it was placed on is named beside it.
 */
export function useChannelLabel() {
  const salesChannels = useSalesChannelsStore()
  const names = computed(() => new Map(salesChannels.channels.map((channel) => [channel.id, channel.name])))

  return (order: { salesChannel: string; channelId?: string | null }): string => {
    const store = order.salesChannel === 'Online Store' && order.channelId ? names.value.get(order.channelId) : undefined
    return store ? `${order.salesChannel} · ${store}` : order.salesChannel
  }
}
