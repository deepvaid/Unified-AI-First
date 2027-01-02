import { inject } from 'vue'
import type { BuyerRight } from '@/b2b/buyerRules'
import type { ComputedRef, InjectionKey } from 'vue'
import { formatMoney } from '@/maropay/money'
import type { Money } from '@/maropay/money'
import type { TradeBuyer } from '@/b2b/accounts'
import type { TradeSettings } from '@/b2b/settings'
import type { TaxLine } from '@/b2b/tax'
import type { CheckoutProfile } from '@/storefront/checkoutProfile'
import type { FitState, FitmentProduct, Vehicle } from '@/storefront/fitment'
import type { SizeChart, SizedProduct } from '@/storefront/sizeCharts'
import type { StorefrontOffer } from '@/maropay/storefront'
import type { ThemeStyles } from '@/storefront/themeSections'
import type { StoreTheme } from '@/stores/themeBuilderData'
import type { Product } from '@/stores/useCommerce'
import type { SalesChannel } from '@/stores/useSalesChannels'
import type { StorefrontChrome } from '@/stores/useStorefront'

/**
 * Business accounts on a store, as its pages read them (./storefrontTrade.ts). Who is a
 * trade buyer is decided from the email signed in on this tab and nothing else, and
 * follows the admin's tab: an approval or a price list change made there shows here.
 */
export interface StorefrontTrade {
  /** The store's business account settings; off for a store that has none. */
  settings: ComputedRef<TradeSettings>
  /** The signed-in shopper's approved application, while their trade access stands; undefined for everyone else. */
  buyer: ComputedRef<TradeBuyer | undefined>
  /** The percentage the buyer gets off the store's prices today (their customer group's price list); 0 for everyone else. */
  discount: ComputedRef<number>
  /** What the prices shown hang on: it changes whenever a price list changes what this shopper, or a guest, pays. */
  pricedBy: ComputedRef<number | string>
  /** The buyer may pay by bank transfer: the store's setting is on. False for everyone else. */
  bankTransfer: ComputedRef<boolean>
  /** The store's tax on what this shopper buys: what it adds, or that their company buys without it. Undefined where the store charges none. */
  taxOn: (goods: Money) => TaxLine | undefined
  /** "ex GST" while this shopper's prices are shown without the store's tax; '' while they are as the store writes them. Every price says it. */
  exTax: ComputedRef<string>
  /** The same for one price, with what it comes to: "ex GST · $48.74 with GST". */
  exTaxNote: (price: Money, format: (amount: Money) => string) => string
  /** Their company sent a tax certificate that the store has not checked: until then it adds tax. */
  taxChecking: ComputedRef<boolean>
  /** Whether the buyer may do this at their company (src/b2b/buyerRules.ts); false for everyone who is no business buyer. */
  can: (right: BuyerRight) => boolean
  /** Why an order of this much has to be approved at their company first; '' when they can place it. */
  asks: (total: Money, format: (amount: Money) => string) => string
  /**
   * The shopper sees prices and can order (./storefrontTrade.ts pricesShownOn): true unless the
   * store shows them to approved trade buyers only and this shopper is not one. While false, no
   * page shows a price, an add to cart, a price filter or sort, an express button or a payment
   * mark; StorefrontPricesHidden asks the shopper to sign in or apply instead.
   */
  pricesShown: ComputedRef<boolean>
}

/** What StorefrontLayout shares with the storefront pages it frames. */
export interface StorefrontContext {
  channel: ComputedRef<SalesChannel>
  /** The store's current (published) theme. */
  theme: ComputedRef<StoreTheme | undefined>
  chrome: ComputedRef<StorefrontChrome>
  /** A storefront href ("/page/about-us", "example.com/contact_us") → the prototype path that serves it. */
  link: (href: string) => string
  /** The store's own currency when it has one, else the account's Maropay settlement currency. */
  currency: ComputedRef<string>
  /** A price as this store's shoppers read it: "$94.19", or "399 kr" for a store with a locale. */
  formatMoney: (amount: Money) => string
  /** An amount to the last cent, written the store's way: "585,90 kr" where `formatMoney` shows "586 kr". For what is charged. */
  formatExact: (amount: Money) => string
  /** The store writes amounts its own way ("399 kr"), so the currency code beside a total would say it twice. */
  ownMoneyFormat: ComputedRef<boolean>
  /** Where the store delivers and who its checkout is filled in with. */
  checkout: ComputedRef<CheckoutProfile>
  /** A store shown to prospects: its shopper pages say "demo" in plain words where a prototype note would be. */
  demo: ComputedRef<boolean>
  /** The store has a search of its own: it is connected to Merchandise Cloud and sells its own products. */
  searchable: ComputedRef<boolean>
  /** The message of the store's running campaign, for its announcement bar; empty when none runs. */
  campaignMessage: ComputedRef<string>
  /** How the store takes payment for an amount: the merchant's methods, express buttons and instalments. */
  offerFor: (amount: Money) => StorefrontOffer
  /**
   * The theme asks for the richer drawing (`styles.drawing === 'sections'`: Northfold and
   * Torqline): header and footer settings, page templates, filters, quick add, the
   * variant picker. False for every other theme, which keeps the classic drawing.
   */
  sectionsDrawing: ComputedRef<boolean>
  /** The store's size charts (Products › Size charts). */
  sizeCharts: ComputedRef<SizeChart[]>
  /** The chart a product's size guide shows, while it links one that exists. */
  sizeChartFor: (product: SizedProduct) => SizeChart | undefined
  /** Says something to screen readers politely: a result count, "Added to your cart" (./storefrontAnnouncer.ts). */
  announce: (text: string) => void
  /** The store sells parts with vehicle fitment (Torqline): its pages offer the vehicle selector and fit badges. */
  sellsParts: ComputedRef<boolean>
  /** The shopper's vehicle on this store (one, no garage; kept for the browser tab), or null. */
  vehicle: ComputedRef<Vehicle | null>
  /** Chooses the shopper's vehicle; null forgets it. */
  setVehicle: (vehicle: Vehicle | null) => void
  /** How a part stands against the shopper's vehicle (src/storefront/fitment.ts). */
  fitOf: (product: FitmentProduct) => FitState
  /** Opens the vehicle selector (the drawer StorefrontLayout mounts), from the header chip, a list's "Change" or the chat. */
  chooseVehicle: () => void
  /**
   * The store has a wishlist (Lumos): the sections drawing, and the header's tools include
   * `'wishlist'`. Hearts on Boxed cards and the product page, a heart with a count in the
   * header, and the /wishlist page. False for every other store (the classic drawing keeps
   * its own header heart, which leads to /wishlist-page).
   */
  wishlist: ComputedRef<boolean>
  /** The store's business accounts and whether the signed-in shopper is an approved trade buyer. */
  trade: StorefrontTrade
}

export const STOREFRONT: InjectionKey<StorefrontContext> = Symbol('storefront')

/**
 * The product a product page is drawn for, shared with the template's sections
 * (StorefrontProductPage), so a section can read the product's own story, benefits,
 * facts and reviews. Absent on every other page: a section there takes its own blocks.
 */
export const STOREFRONT_PRODUCT: InjectionKey<ComputedRef<Product>> = Symbol('storefront-product')

/** The product of the page a section is drawn on, or null off a product page. */
export function useSectionProduct(): ComputedRef<Product> | null {
  return inject(STOREFRONT_PRODUCT, null)
}

/**
 * An amount as it is charged, for the parts the checkout shares with the admin's
 * "What shoppers see" preview: the store's own writing inside a storefront,
 * Maropay's "$94.19" outside one.
 */
export function useExactMoney(): (amount: Money) => string {
  return inject(STOREFRONT, null)?.formatExact ?? formatMoney
}

/** Whether these parts are drawn inside a store shown to prospects. */
export function useDemoStore(): boolean {
  return inject(STOREFRONT, null)?.demo.value ?? false
}

/** A URL with a scheme (https:, mailto:) — it leaves the storefront. */
export function isExternalHref(href: string): boolean {
  return /^[a-z][a-z0-9+.-]*:/i.test(href)
}

/**
 * The storefront's form controls in a theme that styles its own controls (on the
 * sections drawing, with a control border colour: Lumos). They follow its design:
 * fields and buttons 44px tall with 16px text, a border in the control border colour
 * (3:1 on the page, so every field can be found; hairlines and cards keep the divider
 * colour) that turns the accent on focus (the focus ring stays too), and 20px checkboxes
 * and radios in the accent. The variables are read with fallbacks
 * (storefront-controls.css), so every other theme gets none of them and keeps the
 * controls it had.
 */
export function storefrontControlVars(styles?: Partial<ThemeStyles> | null): Record<string, string> {
  if (styles?.drawing !== 'sections' || !styles.controlBorderColor) return {}
  const vars: Record<string, string> = {
    '--sf-control-height': '44px',
    '--sf-control-text': '16px',
    '--sf-check-size': '20px',
    '--sf-input-border': styles.controlBorderColor,
  }
  if (styles.accentColor) {
    vars['--sf-field-focus'] = styles.accentColor
    vars['--sf-check'] = styles.accentColor
  }
  return vars
}
