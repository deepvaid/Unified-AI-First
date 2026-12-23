// Whether a store's shoppers can search it: one rule for the storefront and for the
// admin's previews of it (the store page and the Themes page). Pure, so
// `npm run test:storefront` runs it in Node.
import type { SalesChannel } from '../stores/useSalesChannels.ts'
import { merchandisingStatus } from '../utils/merchandisingChannels.ts'
import { storesWithOwnCatalogue, type CatalogProduct } from './catalog.ts'
import { canApplyTheme } from './demoStores/index.ts'

/**
 * Search is Merchandise Cloud's: a store has it once it is connected. It runs on the
 * products the store sells: its own, or the shared catalogue. A store that sells only its
 * own (one that can take a theme) and has none yet has nothing to search.
 */
export function canSearch(channel: SalesChannel | undefined, products: Pick<CatalogProduct, 'channelIds'>[]): boolean {
  return !!channel
    && merchandisingStatus(channel) === 'connected'
    && (!canApplyTheme(channel) || storesWithOwnCatalogue(products).includes(channel.id))
}
