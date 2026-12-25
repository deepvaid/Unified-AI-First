// Where a sales channel's Merchandising screens are and which channel they show: one place that
// says so, so the same screens can sit in another frame. This app links by route name and reads the
// channel from the address. The replica of the current live app (`/current`) shows these screens
// too and provides its own addresses and its store's channel (src/current/shell/MerchShell.vue), so
// a link there stays inside the replica.
import { computed, inject, provide, type ComputedRef, type InjectionKey } from 'vue'
import { useRoute, type LocationQueryRaw } from 'vue-router'

/** A link as the router and a page header's back link both take it: a named route, or a path with a query. */
export type MerchLink =
  | { name: string; params: Record<string, string>; query?: LocationQueryRaw }
  | { path: string; query?: LocationQueryRaw }

export interface MerchFrame {
  /** The account and the sales channel whose Merchandising is on screen. */
  accountId: ComputedRef<string>
  channelId: ComputedRef<string>
  /**
   * A Merchandising page of this channel, named as this app's router names it
   * (`MerchandisingChannelCampaignEdit`), with that route's own params (`{ campaignId }`).
   */
  to(name: string, params?: Record<string, string>, query?: LocationQueryRaw): MerchLink
  /** In the replica of the current live app: a screen shows nothing the live one does not have. */
  liveOnly?: boolean
}

const MERCH_FRAME: InjectionKey<MerchFrame> = Symbol('merch-frame')

/** The Merchandising screens' channel and links: this app's own unless a frame above provides others. */
export function useMerchLinks(): MerchFrame {
  const provided = inject(MERCH_FRAME, null)
  if (provided) return provided
  const route = useRoute()
  const accountId = computed(() => String(route.params.accountId ?? '2000290'))
  const channelId = computed(() => String(route.params.channelId ?? ''))
  return {
    accountId,
    channelId,
    to: (name, params = {}, query) => ({ name, params: { accountId: accountId.value, channelId: channelId.value, ...params }, query }),
  }
}

/** Give every Merchandising screen below this component another channel and other addresses. */
export const provideMerchLinks = (frame: MerchFrame): void => provide(MERCH_FRAME, frame)
