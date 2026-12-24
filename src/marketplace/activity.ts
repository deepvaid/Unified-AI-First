// A marketplace channel's recent activity (PRD "Recent Activity"): the latest sync events, newest
// first — products sent, stock updated, orders imported, tracking sent back, returns and
// cancellations received, and anything that failed. Pure: node:test loads it.

import type { Marketplace } from './catalog.ts'
import type { MarketplaceConnection } from './connection.ts'
import type { FulfilmentUpdate, MarketplaceCancellation, MarketplaceReturn } from './afterSale.ts'
import { RETRY_SETTLE_MS, type Listing } from './listings.ts'
import { hashOf } from './random.ts'

export type ActivityKind = 'connected' | 'products' | 'inventory' | 'order' | 'fulfilment' | 'return' | 'cancellation' | 'failure' | 'sync'

export interface ActivityEntry {
  id: string
  at: string
  kind: ActivityKind
  text: string
}

export const ACTIVITY_ICONS: Record<ActivityKind, string> = {
  connected: 'plug',
  products: 'package',
  inventory: 'boxes',
  order: 'shopping-bag',
  fulfilment: 'truck',
  return: 'undo-2',
  cancellation: 'circle-x',
  failure: 'triangle-alert',
  sync: 'refresh-cw',
}

/** The order fields the feed names. */
export interface ActivityOrder {
  id: number
  orderNumber: string
  /** When the marketplace sent it in. */
  at: number
}

export interface ActivityInput {
  channelId: string
  marketplace: Marketplace
  connection: MarketplaceConnection
  listings: readonly Listing[]
  orders: readonly ActivityOrder[]
  fulfilments: readonly FulfilmentUpdate[]
  returns: readonly MarketplaceReturn[]
  cancellations: readonly MarketplaceCancellation[]
  /** When a listing was sent again without what it was rejected for, by catalogue index (src/marketplace/listings.ts). */
  refusedAt?: Readonly<Record<number, string>>
  /** What the merchant did here: Sync now, Retry. */
  extra?: readonly ActivityEntry[]
}

const MINUTE = 60_000
/** The feed goes back this far; the Activity tab shows all of it. */
export const ACTIVITY_WINDOW_MS = 3 * 86_400_000

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`

export function activityFor(input: ActivityInput, now: number): ActivityEntry[] {
  const { channelId, marketplace, connection, listings } = input
  const since = now - ACTIVITY_WINDOW_MS
  const connectedAt = Date.parse(connection.connectedAt)
  const lastSync = Date.parse(connection.lastSyncAt)
  const entries: ActivityEntry[] = []
  const add = (at: number, kind: ActivityKind, text: string, key: string) => {
    if (at >= since && at <= now) entries.push({ id: `${kind}:${key}`, at: new Date(at).toISOString(), kind, text })
  }

  add(connectedAt, 'connected', `Connected to ${marketplace.label} through Marketplace Maximizer`, 'connected')
  add(connectedAt + MINUTE, 'products', `Sent your products to ${marketplace.label}`, 'first-send')

  // Stock goes out every hour from the connection on, to the last sync.
  for (let at = lastSync; at > Math.max(since, connectedAt + 60 * MINUTE); at -= 60 * MINUTE) {
    const updated = 1 + (hashOf(`${channelId}:stock:${Math.round(at / MINUTE)}`) % 9)
    add(at, 'inventory', `Stock updated for ${plural(updated, 'product', 'products')}`, String(at))
  }

  for (const listing of listings) {
    if (listing.status === 'failed') {
      const again = input.refusedAt?.[listing.productIndex]
      const at = again ? Date.parse(again) + RETRY_SETTLE_MS : lastSync - (hashOf(`${channelId}:failed:${listing.productIndex}`) % 120) * MINUTE
      add(at, 'failure', `${marketplace.brandLabel} rejected ${listing.name}${again ? ' again' : ''}: ${listing.reason}`, `${listing.productIndex}${again ? `:${again}` : ''}`)
    }
  }

  for (const order of input.orders) add(order.at, 'order', `Imported order ${order.orderNumber} from ${marketplace.brandLabel}`, String(order.id))
  for (const update of input.fulfilments) {
    const at = Date.parse(update.sentAt)
    if (update.status === 'resending') add(at, 'failure', `Tracking for order ${update.orderNumber} was not accepted: ${update.reason}`, `tracking-${update.orderId}`)
    else add(at, 'fulfilment', `Sent ${update.carrier} tracking for order ${update.orderNumber}`, String(update.orderId))
  }
  for (const item of input.returns) add(Date.parse(item.requestedAt), 'return', `Return requested for order ${item.orderNumber}: ${item.reason.toLowerCase()}`, String(item.orderId))
  for (const item of input.cancellations) add(Date.parse(item.cancelledAt), 'cancellation', `Order ${item.orderNumber} cancelled ${item.by === 'merchant' ? 'in Maropost' : `by ${item.by === 'buyer' ? 'the buyer' : marketplace.brandLabel}`}`, String(item.orderId))

  for (const entry of input.extra ?? []) {
    const at = Date.parse(entry.at)
    if (at >= since && at <= now) entries.push(entry)
  }

  return entries.sort((a, b) => Date.parse(b.at) - Date.parse(a.at) || a.id.localeCompare(b.id))
}

/** When a channel last synced: `since`, or the newest sync the merchant asked for after that. */
export function latestSync(since: string, events: readonly ActivityEntry[] | undefined): string {
  return (events ?? []).reduce((latest, event) => (event.kind === 'sync' && Date.parse(event.at) > Date.parse(latest) ? event.at : latest), since)
}
