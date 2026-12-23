// The store selection's rows (docs/current-app/specs/merchandising-unified.md): the account's web
// stores as the Figma's list shows them. A store's own pages are the target app's Merchandising
// screens ([storeId]/), which hold their own data.
import { dateAgo } from '../../accounts/dashboard/data'
import { isoDate } from '../../../kit/seed'
import type { MerchStore } from '../../../kit/merchStores'

/** The store as the selection lists it. */
export const storeRow = (store: MerchStore) => ({
  id: store.id,
  name: store.title,
  platform: 'Maropost Web Store',
  domain: store.domain,
  merchandise: store.merchandise,
  health: store.health,
  lastActivity: isoDate(dateAgo((Number(store.id) || 0) % 3)),
})
