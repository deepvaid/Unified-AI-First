// One order of payment methods, whichever page sets it. The store's own order is its
// provider lineup (Payments) with Maropay's method order inside it; the checkout builder
// can publish a finer one, method by method, which then leads (`payment.order` in
// checkoutSettings.ts; empty while the builder says nothing). So the Payments pages read
// their lists through that order, and a move made there is written into it.
// Pure: `npm run test:storefront` runs it.

import type { MaropayAccountState } from '../maropay/model.ts'
import { lineupFor, storeProvidersFor } from '../maropay/providers.ts'
import type { ProviderKind } from '../maropay/providers.ts'
import { resolveShopperMethods } from '../maropay/storefront.ts'
import { inOrder, moved } from './checkoutSettings.ts'

const ownOrder = (state: MaropayAccountState, channelId: string): string[] => resolveShopperMethods(state, channelId).map((m) => m.id)

const ownLineup = (state: MaropayAccountState, channelId: string): ProviderKind[] =>
  lineupFor(storeProvidersFor(state, channelId), { maropay: state.bindings.find((b) => b.channelId === channelId)?.activation === 'live' })

/** The methods in the builder's order, each with its provider: those shoppers get, and those of a provider switched off that the order still has a place for. */
function placed(state: MaropayAccountState, channelId: string, order: readonly string[]): Array<{ id: string; provider: ProviderKind }> {
  const providers = new Map<string, ProviderKind>(resolveShopperMethods(state, channelId).map((m) => [m.id, m.providerId]))
  for (const connection of storeProvidersFor(state, channelId).connections) {
    for (const { methodId } of connection.methods) if (order.includes(methodId) && !providers.has(methodId)) providers.set(methodId, connection.kind)
  }
  return inOrder([...providers.keys()], order).map((id) => ({ id, provider: providers.get(id)! }))
}

/** `order` as the builder keeps it: none when shoppers get the store's own order anyway. */
function settled(own: readonly string[], order: string[]): string[] {
  return inOrder(own, order).join() === own.join() ? [] : order
}

/** The providers in the order shoppers meet them; one with nothing at checkout keeps its place in the lineup. */
export function checkoutLineup(state: MaropayAccountState, channelId: string, order: readonly string[]): ProviderKind[] {
  const lineup = ownLineup(state, channelId)
  if (!order.length) return lineup
  const met = [...new Set(placed(state, channelId, order).map((m) => m.provider))].filter((kind) => lineup.includes(kind))
  let next = 0
  return lineup.map((kind) => (met.includes(kind) ? met[next++]! : kind))
}

/** The builder's order after the lineup was rearranged: the providers as the lineup now has them, each one's methods as they were. */
export function orderFromLineup(state: MaropayAccountState, channelId: string, order: readonly string[]): string[] {
  if (!order.length) return []
  const methods = placed(state, channelId, order)
  return settled(ownOrder(state, channelId), ownLineup(state, channelId).flatMap((kind) => methods.filter((m) => m.provider === kind).map((m) => m.id)))
}

/** The builder's order after `methods` were rearranged among themselves (Maropay's order at checkout): every other method stays where it is. */
export function orderFromMethods(state: MaropayAccountState, channelId: string, order: readonly string[], methods: readonly string[]): string[] {
  if (!order.length) return []
  const all = inOrder([...new Set([...placed(state, channelId, order).map((m) => m.id), ...methods])], order)
  let next = 0
  return settled(ownOrder(state, channelId), all.map((id) => (methods.includes(id) ? methods[next++]! : id)))
}

/** The builder's order after it moved `id` one place up (-1) or down (1). `own` is the store's own order. */
export function orderFromMove(own: readonly string[], order: readonly string[], id: string, by: -1 | 1): string[] {
  return settled(own, moved(own, order, id, by))
}
