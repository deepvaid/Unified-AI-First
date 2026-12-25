import { usePlgStore } from '@/stores/usePlg'
import type { SalesChannel } from '@/stores/useSalesChannels'
import { canApplyTheme } from '@/storefront/demoStores'

/**
 * A store that sells and merchandises only what is its own: one that can take a theme, and any store of
 * an account someone signed up for. The others stand in with the demo company's shared catalogue and rules.
 */
export const sellsOnlyItsOwn = (channel: SalesChannel | undefined): boolean =>
  canApplyTheme(channel) || (!!channel && usePlgStore().signedUp(channel.accountId))
