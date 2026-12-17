// The store selection's rows (docs/current-app/specs/merchandising-unified.md): the account's web
// stores as the Figma's list shows them. A store's own pages are the target app's Merchandising
// screens ([storeId]/), which hold their own data.
import { dateAgo } from '../../accounts/dashboard/data'
import { isoDate } from '../../../kit/seed'
import { storeDomain, type WebStore } from '../../../kit/stores'

export const host = (store: WebStore) => storeDomain(store).replace(/^https?:\/\//, '')

/** The store as the selection lists it. Every web store here is connected and in sync. */
export const storeRow = (store: WebStore) => ({
  number: store.number,
  name: store.title,
  platform: 'Maropost Web Store',
  domain: host(store),
  merchandise: 'Connected',
  health: 'Healthy',
  lastActivity: isoDate(dateAgo(store.number % 3)),
})
