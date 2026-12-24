import type { Order } from '../stores/useCommerce'

/** What each sales channel sold from `from` (a day, yyyy-mm-dd) on, before refunds: Sales Summary's figure, by channel. */
export function salesByChannel(orders: readonly Pick<Order, 'channelId' | 'date' | 'total'>[], from: string): Map<string, number> {
  const sold = new Map<string, number>()
  for (const order of orders) {
    if (order.channelId && order.date >= from) sold.set(order.channelId, (sold.get(order.channelId) ?? 0) + parseFloat(order.total))
  }
  return sold
}

/**
 * What these stores' registers sold. Every register sale is on record under one channel, so an offline
 * channel is known by its locations, as its own page counts it.
 */
export function salesAtLocations(orders: readonly Pick<Order, 'pos' | 'date' | 'total'>[], from: string, locationIds: readonly string[]): number {
  return orders.reduce((sum, order) => (order.pos && order.date >= from && locationIds.includes(order.pos.locationId) ? sum + parseFloat(order.total) : sum), 0)
}
