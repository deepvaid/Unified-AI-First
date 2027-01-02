import { computed } from 'vue'
import type { TradeBuyer } from '@/b2b/accounts'
import { localMinuteKey, priceListFor, priceListsFor } from '@/b2b/pricing'
import type { PriceListMatch, PriceShopper } from '@/b2b/pricing'
import { visibleTo } from '@/b2b/productAccess'
import { companyKeys } from '@/b2b/whoFor'
import { pricesShownTo } from '@/b2b/settings'
import { exTax, listsWithoutTax, showsWithoutTax, taxAdded, taxLine, taxStanding } from '@/b2b/tax'
import type { StoreTax } from '@/b2b/tax'
import { add } from '@/maropay/money'
import type { ProductRow } from '@/storefront/productPage'
import type { SubscriptionPlan } from '@/subscriptions/plans'
import { keptTerms } from '@/subscriptions/settings'
import { customersByNameIn } from '@/composables/useCommercePlan'
import { useProductExtrasStore } from '@/stores/useProductExtras'
import type { PricingConfiguration } from '@/stores/useProductExtras'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { useStorefrontCartStore } from '@/stores/useStorefrontCart'
import { useStorefrontShopperStore } from '@/stores/useStorefrontShopper'
import { useSubscriptionsStore } from '@/stores/useSubscriptions'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import { useTradeTeamStore } from '@/stores/useTradeTeam'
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

/** Every company the login on this tab buys for on a store; empty for everyone who is not a business buyer. */
export const companiesHere = (channelId: string): TradeBuyer[] => useTradeAccountsStore().companiesOfBuyer(channelId, useStorefrontShopperStore().emailFor(channelId))

/** Buys for another of them: its prices, terms, tax and orders, and the cart it was left with. */
export function buyFor(channelId: string, companyId: string): void {
  const now = tradeBuyerOn(channelId)
  if (!companiesHere(channelId).some((buyer) => buyer.companyId === companyId)) return
  if (now) useStorefrontCartStore().changeCompany(channelId, now.companyId, companyId)
  useStorefrontShopperStore().chooseCompany(channelId, companyId)
}

/**
 * The tax that is taken out of the prices this shopper sees; undefined for everyone who sees them as the
 * store writes them. A business buyer of a store whose prices have the tax in them (src/b2b/tax.ts).
 */
export function taxLeftOut(channelId: string): StoreTax | undefined {
  const tax = useSalesChannelsStore().channels.find((c) => c.id === channelId)?.webStore?.tax
  const buyer = tax?.included && tradeBuyerOn(channelId)
  const trade = useTradeAccountsStore()
  return tax && buyer && showsWithoutTax(tax, trade.settingsFor(channelId), trade.taxDecisionFor(buyer.company)) ? tax : undefined
}

/** Whoever is signed in, as price lists and product access are matched: by email, customer group and the company they buy for. */
function buyingAs(channelId: string, email: string | null): PriceShopper {
  const buyer = email ? tradeBuyerOn(channelId) : undefined
  return { email, group: buyer?.customerGroup ?? null, companies: companyKeys(buyer?.company) }
}

/** Who is shopping, and where, as a price list is matched (src/b2b/pricing.ts). */
function shopping(channelId: string) {
  const channel = useSalesChannelsStore().channels.find((c) => c.id === channelId)
  const lists = useProductExtrasStore().pricingConfigurations
  if (!channel || !lists.length) return null
  const email = useStorefrontShopperStore().emailFor(channelId)
  return [lists, { id: channel.id, name: channel.name }, buyingAs(channelId, email), localMinuteKey(Date.now()), customersByNameIn(channel.accountId)] as const
}

/**
 * The price lists the store sells by to whoever is here now: those for everyone and, once signed in,
 * those for their customer group and, where the account's plan has that, those that name them.
 */
export function priceListsOn(channelId: string): PriceListMatch<PricingConfiguration>[] {
  const args = shopping(channelId)
  if (!args) return []
  const left = taxLeftOut(channelId)
  const matches = priceListsFor(...args)
  return left ? listsWithoutTax(matches, left.ratePct, useSalesChannelsStore().channels.find((c) => c.id === channelId)?.webStore?.currency ?? 'USD') : matches
}

/** Of a store's products, those whoever is here now may see (src/b2b/productAccess.ts). */
export function productsSeenOn<T extends { id: number; collections: string[] }>(channelId: string, products: T[]): T[] {
  const rules = useTradeAccountsStore().accessFor(channelId)
  if (!rules.some(({ status }) => status === 'Active')) return products
  const email = useStorefrontShopperStore().emailFor(channelId)
  const account = useSalesChannelsStore().channels.find((c) => c.id === channelId)?.accountId
  return visibleTo(products, rules, buyingAs(channelId, email), !!account && customersByNameIn(account))
}

/** The percentage a shopper's own price list takes off a store's prices; 0 without one, and for a guest. */
export function tradeDiscountOn(channelId: string): number {
  const args = shopping(channelId)
  return args?.[2].email ? priceListFor(...args)?.pct ?? 0 : 0
}

/** What the cart's prices hang on: the percentage alone where a list says no more and no tax is left out, else all of it. */
function pricedBy(channelId: string): number | string {
  const matches = priceListsOn(channelId)
  const left = taxLeftOut(channelId)
  if (!left && !matches.some(({ list, everyone }) => list.items?.length || everyone)) return tradeDiscountOn(channelId)
  return JSON.stringify([...(left ? [left.ratePct] : []), ...matches.map(({ list, pct, forCustomer }) => [list.id, pct, forCustomer, list.items ?? []])])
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
  const tax = computed(() => useSalesChannelsStore().channels.find((c) => c.id === channelId())?.webStore?.tax)
  const left = computed(() => taxLeftOut(channelId()))
  const decision = computed(() => buyer.value && useTradeAccountsStore().taxDecisionFor(buyer.value.company))
  return {
    settings,
    buyer,
    discount: computed(() => tradeDiscountOn(channelId())),
    pricedBy: computed(() => pricedBy(channelId())),
    bankTransfer: computed(() => !!buyer.value && settings.value.bankTransfer),
    taxOn: (goods) => taxLine(goods, tax.value, decision.value, !!left.value),
    exTax: computed(() => (left.value ? exTax(left.value) : '')),
    exTaxNote: (price, format) => {
      if (!left.value) return ''
      const added = taxAdded(taxLine(price, left.value, decision.value, true), price.currency)
      return [exTax(left.value), ...(added.amount ? [`${format(add(price, added))} with ${left.value.label}`] : [])].join(' · ')
    },
    can: (right) => !!buyer.value && useTradeTeamStore().can(buyer.value, right),
    asks: (total, format) => {
      const asked = buyer.value && useTradeTeamStore().asksFor(buyer.value, total)
      if (!asked) return ''
      if (asked.why === 'always') return 'Your orders are approved at your company first.'
      return asked.why === 'order' ? `It comes to more than the ${format(asked.limit)} you can order at once.` : `With it you go over the ${format(asked.limit)} you can order in a month.`
    },
    taxChecking: computed(() => !!tax.value && !!buyer.value && taxStanding(useTradeAccountsStore().certificatesOf(buyer.value.company), decision.value) === 'check'),
    pricesShown: computed(() => pricesShownOn(channelId())),
  }
}
