// Why the shop's sample refunds were given, who gave them, and whether the items went back on the
// shelf. How many there are, and for how much, is in orders.ts (web) and storeSales.ts (in store); this
// only says more about each, worked out from its order's id, so no other figure moves.
//
// Pure, and imports by relative `.ts` path so node:test can load it.

import { DEFAULT_REFUND_REASONS } from '../commerce/refunds.ts'
import type { OrderRefund } from '../commerce/refunds.ts'
import { returnReasonOf } from '../marketplace/afterSale.ts'
import { hashOf } from '../marketplace/random.ts'
import { STORES } from './storeSales.ts'

/** The stores sell clothes, the web shop scooters and gear, so they come back for different reasons. */
const STORE_REASONS: readonly (readonly [string, number])[] = [['Wrong size or fit', 42], ['Changed mind', 26], ['Faulty or damaged', 18], ['Not as described', 6], ['Wrong item', 4], ['Other', 4]]
const WEB_REASONS: readonly (readonly [string, number])[] = [['Changed mind', 28], ['Faulty or damaged', 27], ['Not as described', 15], ['Late delivery', 14], ['Wrong item', 11], ['Other', 5]]

/** What a marketplace buyer said when asking to return it, in the shop's own words. */
const MARKETPLACE_REASONS: Record<string, string> = {
  'Arrived damaged': 'Faulty or damaged',
  'No longer needed': 'Changed mind',
  'Better price elsewhere': 'Changed mind',
  'Not as described': 'Not as described',
  'Wrong item sent': 'Wrong item',
}

/** Who looks after web orders (src/stores/rbacData.ts): the commerce admin and a service agent. */
const WEB_TEAM = ['James Okafor', 'Mike Zhang'] as const

function pick(options: readonly (readonly [string, number])[], at: number): string {
  let left = at % options.reduce((sum, [, weight]) => sum + weight, 0)
  for (const [option, weight] of options) {
    if (left < weight) return option
    left -= weight
  }
  return options[0]![0]
}

type Said = Required<Pick<OrderRefund, 'reason' | 'by' | 'restocked'>>

const said = (reason: string, by: string): Said => ({ reason, by, restocked: DEFAULT_REFUND_REASONS.find((r) => r.label === reason)?.restock ?? true })

/** A refund at a register: given by whoever made the sale, or by the store's manager. */
export function storeRefundSaid(orderId: number, locationId: string, sellerId: string): Said {
  const manager = STORES.find((store) => store.id === locationId)?.staff[0] ?? sellerId
  return said(pick(STORE_REASONS, hashOf(`refund-reason:${orderId}`)), hashOf(`refund-by:${orderId}`) % 2 ? sellerId : manager)
}

/** A refund on a web order, by whether it was `sent`. A marketplace gives its buyers their money back itself. */
export function webRefundSaid(orderId: number, salesChannel: string, isMarketplace: boolean, sent: boolean): Said {
  const by = isMarketplace ? salesChannel : WEB_TEAM[hashOf(`refund-by:${orderId}`) % WEB_TEAM.length]!
  // Nobody has had an order that never left in their hands, so nothing can be wrong with it.
  if (!sent) return said('Changed mind', by)
  return said(isMarketplace ? MARKETPLACE_REASONS[returnReasonOf(orderId)] ?? 'Other' : pick(WEB_REASONS, hashOf(`refund-reason:${orderId}`)), by)
}
