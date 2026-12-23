// The stores Merchandising lists: the replica's own web stores (kit/stores.ts), or, for an account
// someone signed up for, that account's (kit/trialAccount.ts). `id` is the store in the address.
import { computed } from 'vue'
import { MERCHANDISING_HEALTH_LABELS, MERCHANDISING_STATUS_LABELS, channelDomain, merchandisingHealth, merchandisingStatus } from '@/utils/merchandisingChannels'
import { useTrialAccount } from './trialAccount'
import { WEB_STORES, storeDomain } from './stores'

export interface MerchStore {
  id: string
  title: string
  domain: string
  /** Its sales channel in the target app. */
  channelId: string
  /** Its connection to Merchandising and how its sync is doing, as the list words them. */
  merchandise: string
  health: string
}

const host = (url: string) => url.replace(/^https?:\/\//, '')
const OWN_STORES: MerchStore[] = WEB_STORES.map((store) => ({ id: String(store.number), title: store.title, domain: host(storeDomain(store)), channelId: store.channelId, merchandise: 'Connected', health: 'Healthy' }))

export function useMerchStores() {
  const { account, stores } = useTrialAccount()
  return computed<MerchStore[]>(() => (account.value
    ? stores.value.map((channel) => ({ id: channel.id, title: channel.name, domain: host(channelDomain(channel)), channelId: channel.id, merchandise: MERCHANDISING_STATUS_LABELS[merchandisingStatus(channel)], health: MERCHANDISING_HEALTH_LABELS[merchandisingHealth(channel)] }))
    : OWN_STORES))
}
