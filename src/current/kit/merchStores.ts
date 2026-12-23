// The stores Merchandising lists: the replica's own web stores (kit/stores.ts), or, for an account
// someone signed up for, that account's (kit/trialAccount.ts). `id` is the store in the address.
import { computed } from 'vue'
import { channelDomain } from '@/utils/merchandisingChannels'
import { useTrialAccount } from './trialAccount'
import { WEB_STORES, storeDomain } from './stores'

export interface MerchStore {
  id: string
  title: string
  domain: string
  /** Its sales channel in the target app. */
  channelId: string
}

const host = (url: string) => url.replace(/^https?:\/\//, '')
const OWN_STORES: MerchStore[] = WEB_STORES.map((store) => ({ id: String(store.number), title: store.title, domain: host(storeDomain(store)), channelId: store.channelId }))

export function useMerchStores() {
  const { account, stores } = useTrialAccount()
  return computed<MerchStore[]>(() => (account.value
    ? stores.value.map((channel) => ({ id: channel.id, title: channel.name, domain: host(channelDomain(channel)), channelId: channel.id }))
    : OWN_STORES))
}
