import { computed, ref, type ComputedRef } from 'vue'
import { useMerchandisingStore } from '@/stores/useMerchandising'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { merchandisingStatus, providerLabel } from '@/utils/merchandisingChannels'
import { useToast } from './useToast'

const products = (count: number, more = ''): string => `${count} ${more}${count === 1 ? 'product' : 'products'}`

/** Sync now, and Reconnect on a store whose syncs fail: the same press on Product sync and Connection & sync. */
export function useMerchSync(channelId: ComputedRef<string>) {
  const store = useMerchandisingStore()
  const toast = useToast()
  const channel = computed(() => useSalesChannelsStore().channels.find((c) => c.id === channelId.value))
  /** Where the store's products are managed, by name: "Shopify", or Maropost for a store of its own. */
  const platform = computed(() => (!channel.value || channel.value.provider === 'maropost_store_builder' ? 'Maropost' : providerLabel(channel.value)))
  const state = computed(() => store.syncStateFor(channelId.value))
  const syncing = ref(false)

  async function sync(): Promise<void> {
    if (syncing.value) return
    const id = channelId.value
    const again = state.value === 'failed'
    // The merchant may be on another store by the time it is done.
    const place = platform.value
    const name = channel.value?.name ?? 'The store'
    syncing.value = true
    await new Promise((resolve) => setTimeout(resolve, 1600))
    syncing.value = false
    // Disconnected meanwhile: a sync must not connect it again.
    const now = useSalesChannelsStore().channels.find((c) => c.id === id)
    if (!now || merchandisingStatus(now) === 'setup_required') return
    const { back, left, leftOut } = store.syncNow(id)
    const work = left ? ` ${products(left)} still ${left === 1 ? 'needs' : 'need'} work in ${place}.` : ''
    if (again) toast.success(`Syncs run by themselves again.${work}`, { title: `${name} is connected to ${place} again` })
    else if (back) toast.success(`${products(back)} ${back === 1 ? 'is' : 'are'} back in search.${work}`, { title: `${name} synced` })
    else toast.success(work ? work.trim() : leftOut ? `Every product is in search but the ${leftOut} you left out.` : 'Every product is in search.', { title: `${name} synced` })
  }

  return { platform, state, syncing, sync }
}
