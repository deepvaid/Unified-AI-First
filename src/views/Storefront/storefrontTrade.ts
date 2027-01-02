import { computed } from 'vue'
import type { TradeBuyer } from '@/b2b/accounts'
import { localMinuteKey, priceListFor } from '@/b2b/pricing'
import type { PriceListMatch } from '@/b2b/pricing'
import { pricesShownTo } from '@/b2b/settings'
import type { ProductRow } from '@/storefront/productPage'
import type { SubscriptionPlan } from '@/subscriptions/plans'
import { keptTerms } from '@/subscriptions/settings'
import { customersByNameIn } from '@/composables/useCommercePlan'
import { useProductExtrasStore } from '@/stores/useProductExtras'
import type { PricingConfiguration } from '@/stores/useProductExtras'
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
 * The price list whoever is signed in buys by now: the lowest price of those for their customer
 * group and, where the account's plan has that, those that name them (priceListFor). Null for a guest.
 */
export function priceListOn(channelId: string): PriceListMatch<PricingConfiguration> | null {
  const email = useStorefrontShopperStore().emailFor(channelId)
  const channel = email ? useSalesChannelsStore().channels.find((c) => c.id === channelId) : undefined
  if (!channel) return null
  return priceListFor(useProductExtrasStore().pricingConfigurations, { id: channel.id, name: channel.name }, { email, group: tradeBuyerOn(channelId)?.customerGroup }, localMinuteKey(Date.now()), customersByNameIn(channel.accountId))
}

/** The percentage it takes off a store's prices; 0 without one. */
export const tradeDiscountOn = (channelId: string): number => priceListOn(channelId)?.pct ?? 0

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
