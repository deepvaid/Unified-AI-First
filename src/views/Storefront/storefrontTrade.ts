import { computed } from 'vue'
import type { TradeBuyer } from '@/b2b/accounts'
import { localMinuteKey, tradeDiscountFor } from '@/b2b/pricing'
import { pricesShownTo } from '@/b2b/settings'
import type { ProductRow } from '@/storefront/productPage'
import type { SubscriptionPlan } from '@/subscriptions/plans'
import { keptTerms } from '@/subscriptions/settings'
import { useProductExtrasStore } from '@/stores/useProductExtras'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { useStorefrontShopperStore } from '@/stores/useStorefrontShopper'
import { useSubscriptionsStore } from '@/stores/useSubscriptions'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import type { StorefrontTrade } from './storefrontContext'

// Business accounts as a store's shopper pages read them. The rules are in src/b2b/;
// each store's settings and applications are kept by useTradeAccounts, and its price
// lists by useProductExtras, both in this browser, so a change made in the admin's
// tab reaches an open storefront. Who is a trade buyer is decided here, from the
// email signed in on this tab (useStorefrontShopper) and nothing else.

/** The approved trade buyer signed in on a store, while their access stands; undefined for everyone else. */
export function tradeBuyerOn(channelId: string): TradeBuyer | undefined {
  const email = useStorefrontShopperStore().emailFor(channelId)
  return email ? useTradeAccountsStore().buyerFor(channelId, email) : undefined
}

/**
 * The percentage the signed-in shopper gets off a store's prices now: that of the
 * price list for their customer group (tradeDiscountFor). 0 for everyone else.
 */
export function tradeDiscountOn(channelId: string): number {
  const buyer = tradeBuyerOn(channelId)
  const channel = buyer ? useSalesChannelsStore().channels.find((c) => c.id === channelId) : undefined
  if (!buyer || !channel) return 0
  return tradeDiscountFor(useProductExtrasStore().pricingConfigurations, { id: channel.id, name: channel.name }, buyer.customerGroup, localMinuteKey(Date.now()))
}

/**
 * The subscription plans a product is offered on to whoever is signed in. An approved
 * trade buyer buys once, at the trade price: they are offered no plan, so a plan's
 * discount never stacks on a trade price. The one place that rule lives.
 */
export function plansOfferedTo(channelId: string, productId: number): SubscriptionPlan[] {
  return tradeBuyerOn(channelId) ? [] : useSubscriptionsStore().offeredFor(channelId, productId)
}

/** A product's rows, "How subscriptions work" offering no skip or pause the store's self-service settings switched off. */
export function rowsAsOffered(channelId: string, productId: number, rows: ProductRow[]): ProductRow[] {
  const can = useSubscriptionsStore().selfServiceFor(channelId)
  return rows.map((row) => (row.plans ? { ...row, paragraphs: keptTerms(row.paragraphs, plansOfferedTo(channelId, productId), can) } : row))
}

/**
 * Whether whoever is signed in on this tab sees the store's prices and can order
 * (pricesShownTo): everyone can, unless the store shows them to approved trade buyers
 * only. Follows a sign-in, and an approval or revoke made in the admin's tab. Every
 * price, add to cart, express button and payment mark on the shopper's pages reads it.
 */
export function pricesShownOn(channelId: string): boolean {
  return pricesShownTo(useTradeAccountsStore().settingsFor(channelId), !!tradeBuyerOn(channelId))
}

/** A store's business accounts for its pages: what StorefrontLayout provides as `trade`. */
export function storefrontTrade(channelId: () => string): StorefrontTrade {
  const settings = computed(() => useTradeAccountsStore().settingsFor(channelId()))
  const buyer = computed(() => tradeBuyerOn(channelId()))
  return {
    settings,
    buyer,
    discount: computed(() => tradeDiscountOn(channelId())),
    bankTransfer: computed(() => !!buyer.value && settings.value.bankTransfer),
    pricesShown: computed(() => pricesShownOn(channelId())),
  }
}
