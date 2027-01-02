import { stockLedger } from './stockLedger'
import { stockStatus } from '@/commerce/stocktake'
export type { InventoryItem } from '@/commerce/stocktake'
import { defineStore } from 'pinia'
import { computed, ref, toRaw, watch } from 'vue'
import { useOnboardingStore } from '@/stores/useOnboarding'
import { useMaropayStore } from '@/stores/useMaropay'
import { useStorefrontCartStore } from '@/stores/useStorefrontCart'
import { useSalesChannelsStore } from '@/stores/useSalesChannels'
import { useDemoStores } from '@/stores/useDemoStores'
import { useUserProfile } from '@/stores/useUserProfile'
import { useTradeAccountsStore } from '@/stores/useTradeAccounts'
import { useAccountsStore } from '@/stores/useAccounts'
import { usePlgStore } from '@/stores/usePlg'
import { useContactsStore } from '@/stores/useContacts'
import { useRbacStore } from '@/stores/useRbac'
import { browserStorage, keepInBrowser, keepPerChannel } from '@/stores/demoKeep'
import { keepOwnRows } from '@/stores/ownRows'
import { applyProductChange, isSampleProducts, standingOf, type ProductChange, type SampleProducts } from '@/commerce/productChange'
import { FULFILLMENT_STATUSES, canFulfill, canSend, defaultParcel, deliver, isProgressMap, isSampleShipments, orderView, pack, pickCarrier, ship, shipNow, shipsFrom, shownFulfillment, startProgress } from '@/commerce/fulfillment'
import type { FulfillmentEvent, FulfillmentProgress, FulfillmentStatus, KeptProgress, Parcel, SampleShipments, Shipment, ShownFulfillment } from '@/commerce/fulfillment'
import { afterRefund, amountRefunded, cancelState, fulfillState, leftToRefund, orderStatusOf, refundedByHand, refundState, stillToSend } from '@/commerce/orderRules'
import type { ActionState } from '@/commerce/orderRules'
import { isOrderEditsMap, withEdit, withEntries } from '@/commerce/orderEdits'
import type { OrderEdits, OrderEntry } from '@/commerce/orderEdits'
import { applyChange, changeOf, isRegisterBooks, nextReceipt, refundGoes, taxIn } from '@/commerce/registerSales'
import type { RegisterBook, RegisterBooks, RegisterTotals } from '@/commerce/registerSales'
import { pointsBack, unitsLeft } from '@/commerce/registerRefunds'
import type { OrderRefund } from '@/commerce/refunds'
import { HOME_WAREHOUSE, locations } from '@/commerce/stockLocations'
import { currencyOf } from '@/views/Retail/pos/saleModel'
import { isUnpaid } from '@/b2b/invoices'
import type { LinePriceList } from '@/b2b/pricing'
import type { PayBy, PriceSet } from '@/b2b/staffOrder'
import type { TaxLine } from '@/b2b/tax'
import type { OwnValue } from '@/b2b/ownFields'
import { slotAt } from '@/storefront/demoStorage'
import type { CheckoutCustomer, MaropayProvider, OrderPaymentStatusLabel } from '@/maropay/model'
import { joinList } from '@/maropay/readiness'
import { DEMO_STORES, canApplyTheme, homeBlueprintOf } from '@/storefront/demoStores'
import { historyFor, currentBlueprintId, nextMerchantProductId, snapshotFor, isStoreBlockId } from '@/storefront/demoStores/install'
import type { InstallChannel } from '@/storefront/demoStores/install'
import { TRADE_ORDER_TAG } from '@/b2b/settings'
import { packedLine } from '@/subscriptions/orders'
import { deliveryText } from '@/subscriptions/contracts'
import { nextChargeDate } from '@/subscriptions/plans'
import type { LinePlan, PurchaseOptionSetting } from '@/subscriptions/plans'
import type { Fitment, FitmentRow } from '@/storefront/fitment'
import type { FaqEntry, ProductBenefit, ProductRating, ProductReview, ProductStory, SupplementFacts } from '@/storefront/productContent'
import { fillSkus, numberVariants } from '@/storefront/variants'
import { VITAHEAL_CHANNEL_ID, vitahealSubscriptionOrders } from '@/storefront/vitahealDemo'
import { calendarDay } from '@/utils/displayDate'
import { formatMoneyParts } from '@/utils/formatMoneyParts'
import { localDateKey } from '@/utils/localDate'
import { CATALOGUE, GEAR_INDEXES } from '@/business/catalogue'
import { REFUNDED_AFTER_DAYS, webOrderFacts } from '@/business/orders'
import type { OrderLineFact } from '@/business/orders'
import { storeRefundSaid, webRefundSaid } from '@/business/refunds'
import { LISTABLE_INDEXES } from '@/marketplace/catalog'
import { FIRST_SHOPPERS, contactFact } from '@/business/contacts'
import { BUSINESS } from '@/business/profile'
import { STORE_PRODUCTS, STORE_TAX, storeSaleFacts } from '@/business/storeSales'
import { ORDER_SOURCE_CHANNELS } from '@/marketplace/seeds'

/**
 * Ticket customers (useTickets seed) who are also shoppers. Indexes into the 60
 * generated web orders, picked for the states their tickets talk about:
 * order id 1 still cancellable, 19 refunded, 27 shipped with tracking,
 * 22 completed with a return requested. Sofia, Liam and Emma are already
 * shoppers here, so their tickets match by email without an entry.
 */
const SERVICE_DESK_CUSTOMERS: { index: number; name: string; email: string }[] = [
  { index: 0, name: 'Rohan Bhatia', email: 'rohan.bhatia@example.com' },
  { index: 18, name: 'Rohan Bhatia', email: 'rohan.bhatia@example.com' },
  { index: 26, name: 'Rohan Bhatia', email: 'rohan.bhatia@example.com' },
  { index: 21, name: 'Laura Anderson', email: 'laura.anderson@example.com' },
]

const cities = ['San Francisco, CA', 'New York, NY', 'Austin, TX', 'Chicago, IL', 'Seattle, WA', 'Miami, FL', 'Boston, MA', 'Denver, CO', 'Los Angeles, CA', 'Phoenix, AZ']
const paymentMethods = ['Visa •••• 4242', 'Mastercard •••• 8888', 'Amex •••• 1234', 'PayPal', 'Shop Pay', 'Apple Pay']

/** In-store order ids start here: yearly web order IDs stay below this range. (Checkout's own start at 900,000.) */
const POS_ORDER_ID_BASE = 100_000
/** Sales rung up here start higher: they are kept, so a sample sale must never take one of their ids. */
const REGISTER_SALE_ID_BASE = 200_000
/** The newest sample sale's receipt number: the first sale rung up here is the next one. */
const NEWEST_SAMPLE_RECEIPT = 12048

/** The SKU of the catalogue product at `index` (its product id is 1000 + index). */
export const skuAt = (index: number): string => `SKU-${String(10000 + index).padStart(5, '0')}`

export type ProductType = 'product' | 'kit'
export type PublishStatus = 'Draft' | 'Published'

export interface ProductOption {
  name: string
  values: string[]
  /** How the storefront offers the values. Absent: the store's default picker. */
  display?: 'buttons' | 'swatches'
  /** Swatch colour (hex) per value, for `display: 'swatches'`. */
  swatches?: Record<string, string>
}

export interface ProductVariant {
  id: number
  title: string
  /** The variant's value for each option, in the order of `detail.options`. Absent: read from `title` ("M / Sand"). */
  optionValues?: string[]
  sku: string
  manageInventory: boolean
  allowBackorder: boolean
  costPrice: string
  price: string
  /** The crossed-out "was" price, when this variant is on offer. */
  compareAtPrice?: string
  /** Shipping weight in kg. */
  weight?: string
  /** Per-location on-hand counts, keyed by location name. */
  stock: Record<string, number>
}

/** The vehicles a part fits: every vehicle when `universal`, else the rows (src/storefront/fitment.ts). */
export type ProductFitment = Fitment
export type { FitmentRow }

export interface KitComponent {
  productId: number
  name: string
  sku: string
  qty: number
  price: string
  inStock: number
}

/** Full wizard payload persisted so the editor can repopulate every field. */
export interface ProductDetail {
  subtitle: string
  url: string
  description: string
  hasVariants: boolean
  options: ProductOption[]
  variantsList: ProductVariant[]
  // Organise
  taxCategory: string
  material: string
  brand: string
  tag: string
  collection: string
  categories: string[]
  width: string
  length: string
  height: string
  weight: string
  midCode: string
  hsCode: string
  countryOfOrigin: string
  discountable: boolean
  salesChannels: string[]
  /** Search-listing metadata, edited on the single-page product editor. */
  seo?: {
    title: string
    metaDescription: string
    urlHandle: string
    ogTitle: string
    ogDescription: string
  }
  /** The store's size chart this product shows in its size guide (SizeChart.id). */
  sizeChartId?: string
  /** The vehicles this part fits (auto-parts stores). */
  fitment?: ProductFitment
  /**
   * Photos per value of the product's Color option ("Sand" → its photos, in gallery
   * order), for a product photographed in every colour. `imageUrls` keeps them all, in
   * the default order; a colour without photos of its own shows `imageUrls`.
   */
  imagesByColor?: Record<string, string[]>
  /** How it fits, for the product page, its size guide and the chat: "Relaxed fit. Model is 6'1" and wears M." */
  fitNote?: string
  /** How to wash and look after it; the product page shows it under "Fabric and care", after `material`. */
  care?: string
  /**
   * The part's own facts, for the product page's Specifications table, in order:
   * { label: 'Friction material', value: 'Ceramic' }. Never a vehicle-specific value:
   * what fits which vehicle is `fitment`.
   */
  specs?: { label: string; value: string }[]
  /** What the maker covers, for the product page's Warranty row: "Limited lifetime warranty". */
  warranty?: string
  // A supplement (src/storefront/productContent.ts): the product page shows each in a row of its own, after the description.
  /** The supplement facts panel: serving size, servings per container and the amount of each ingredient per serving. */
  supplementFacts?: SupplementFacts
  /** Everything else in it, as the label's "Other ingredients" line: "Natural raspberry flavor, citric acid, stevia leaf extract." */
  ingredients?: string
  /** How to take or use it: "Stir one scoop into a cup of warm water about an hour before bed." */
  directions?: string
  /** What the label warns: the daily serving not to exceed, who should ask a doctor first, keeping it from children. */
  warnings?: string
  /** A few questions shoppers ask about it, answered. */
  faq?: FaqEntry[]
  /** The store's claim badges that apply to it, by id (`StorefrontChrome.claimBadges`), in the store's order. */
  claimBadges?: string[]
  /** Its story, for the product page's "explained" section (`product-story`). */
  story?: ProductStory
  /** Three reasons to choose it, for the product page's benefit pillars (`benefit-pillars`). */
  benefits?: ProductBenefit[]
}

export interface Product {
  id: number
  name: string
  /** Its address in a store, `/products/<handle>`, when the merchant gave it one (src/storefront/handles.ts). Absent: `<name>-<id>`. */
  handle?: string
  /** The handles it had before, so links to them still open it. */
  earlierHandles?: string[]
  sku: string
  price: string
  compareAtPrice: string
  inventory: number
  category: string
  status: string
  vendor: string
  images: number
  variants: number
  type: ProductType
  publishStatus: PublishStatus
  /** Collections this product belongs to (Products list "Collections" cell). */
  collections: string[]
  /** Storefront channels the product is published to. */
  salesChannelNames: string[]
  /**
   * Sales channel ids this product is assigned to. A store with assigned products
   * sells only those; a product without assignments is in the shared catalogue
   * (src/storefront/catalog.ts).
   */
  channelIds?: string[]
  /** The account it was made in, when someone signed up for that account (useAccountRecords). */
  accountId?: string
  /** Product pictures, first one leading. Without any, the storefront and lists draw a placeholder. */
  imageUrls?: string[]
  /** Merchandising type used by the Products filter drawer. */
  productType: string
  detail?: ProductDetail
  components?: KitComponent[]
  /** Sold once or on a plan ('both', the default when absent), or only on a plan (a starter kit). */
  purchaseOption?: PurchaseOptionSetting
  /** Never listed or shown on the storefront (src/storefront/catalog.ts): a refill that only renewals send. */
  hiddenFromStorefront?: boolean
  /** Its star rating, for its card and page. Absent: the product shows none. */
  rating?: ProductRating
  /** Up to three reviews its page shows, newest first. Seeded and display-only. */
  reviews?: ProductReview[]
}

/** Product types offered in the Products filter drawer. */
export const PRODUCT_TYPES = ['Physical', 'Digital', 'Service', 'Bundle']

/** A named filter combination saved from the Products filter drawer. */
export interface ProductView {
  id: number
  name: string
  filters: {
    publishStatus: string[]
    collections: string[]
    productTypes: string[]
    vendors: string[]
    salesChannels: string[]
    minPrice: string
    maxPrice: string
    kitted: 'any' | 'yes' | 'no'
  }
}

/** Input accepted by createProduct / updateProductDraft (the full-page wizards). */
export interface ProductDraftInput {
  name: string
  sku: string
  category: string
  vendor: string
  price: string
  inventory: number
  variants: number
  type: ProductType
  publishStatus: PublishStatus
  detail?: ProductDetail
  components?: KitComponent[]
  /** Every collection the product is in, the first one leading. Absent: unchanged (on create, `detail.collection` alone). */
  collections?: string[]
  /** The stores with their own catalogue that sell it (src/storefront/catalog.ts). Empty: the shared catalogue. Absent: unchanged. */
  channelIds?: string[]
  /** Product pictures, the first one leading. Absent: unchanged. */
  imageUrls?: string[]
  /** The crossed-out "was" price a store shows ('' for none). Absent: a list price 20% above `price`, as the shared catalogue has. */
  compareAtPrice?: string
  /** Sold once or on a plan, or only on a plan. Absent: unchanged. */
  purchaseOption?: PurchaseOptionSetting
  /** Kept off the storefront (a refill only renewals send). Absent: unchanged. */
  hiddenFromStorefront?: boolean
  /** Its handle; '' for none of its own. Absent: unchanged. */
  handle?: string
}

/**
 * Channel-aware pricing. One row per SKU with a price per sales channel, so
 * an online price and a counter price are the same record seen two ways.
 */
export interface PriceListEntry {
  sku: string
  productName: string
  cost: number
  /** Keyed by SalesChannel id. */
  prices: Record<string, number>
}

/** A per-store exception to the channel price (flagship or regional pricing). */
export interface LocationPriceOverride {
  id: string
  sku: string
  productName: string
  locationId: string
  overridePrice: number
  reason: string
}

/** A CSV/bulk stock update, shown in Inventory > Imports. */
export interface InventoryImport {
  id: string
  fileName: string
  rowsChanged: number
  reason: string
  user: string
  at: string
  status: 'completed' | 'partial' | 'failed'
  /** The account someone signed up for that made it. Absent: the demo company's. */
  accountId?: string
}

// ── Promotions (coupons & automatic discounts) ─────────────────────────
export type PromotionMethod = 'Order' | 'Product'
export type PromotionMechanism = 'Code' | 'Automatic'
export type PromotionDiscountType = 'Percentage' | 'Fixed'
export type PromotionStatus = 'Active' | 'Inactive'

export interface Promotion {
  id: number
  title: string
  description?: string
  method: PromotionMethod
  mechanism: PromotionMechanism
  code?: string
  discountType: PromotionDiscountType
  value: number
  salesChannels: string[]
  startDate: string
  endDate?: string
  status: PromotionStatus
  usage: number
  limit: number | null
}

const isPromotions = (value: unknown): value is Promotion[] =>
  Array.isArray(value) && value.every((entry) => !!entry && typeof entry.id === 'number' && typeof entry.title === 'string' && typeof entry.value === 'number' && Array.isArray(entry.salesChannels))

/** Input accepted by createPromotion / updatePromotion (the full-page composer). */
export interface PromotionInput {
  title: string
  description?: string
  method: PromotionMethod
  mechanism: PromotionMechanism
  code?: string
  discountType: PromotionDiscountType
  value: number
  salesChannels: string[]
  startDate: string
  endDate?: string
  status: PromotionStatus
  limit?: number | null
}

// ── Custom (merchant-issued) gift cards ────────────────────────────────
export type GiftCardStatus = 'Active' | 'Redeemed' | 'Expired' | 'Disabled'

export interface CustomGiftCard {
  id: number
  code: string
  /** Existing CRM contact this card is linked to, or '—' for a guest recipient. */
  contact: string
  recipient: { name: string; email: string }
  initialValue: number
  balance: number
  message?: string
  expiration: 'none' | 'date'
  status: GiftCardStatus
  issued: string
  expiry: string | null
  lastUsed: string | null
  image?: string
}

/** Input accepted by issueGiftCard / updateGiftCard (the issue drawer). */
export interface GiftCardInput {
  initialValue: number
  email: string
  contact?: string
  message?: string
  expiration: 'none' | 'date'
  expiry?: string | null
  status: 'Active' | 'Disabled'
  image?: string
}

// ── Purchasable gift card products ─────────────────────────────────────
export type PurchasableGiftCardStatus = 'Active' | 'Draft' | 'Archived'

export interface PurchasableGiftCard {
  id: number
  name: string
  slug: string
  kind: 'Digital' | 'Physical'
  message?: string
  denominations: number[]
  sold: number
  revenue: number
  status: PurchasableGiftCardStatus
  created: string
  taxCategory?: string
  brand?: string
  tags: string[]
  collections: string[]
}

/** Input accepted by createPurchasableGiftCard / updatePurchasableGiftCard. */
export interface PurchasableGiftCardInput {
  name: string
  slug: string
  kind: 'Digital' | 'Physical'
  message?: string
  denominations: number[]
  status: PurchasableGiftCardStatus
  taxCategory?: string
  brand?: string
  tags: string[]
  collections: string[]
}

// ── Orders / Draft Orders / Fulfillments (Commerce > Orders domain) ────
export const SALES_CHANNELS = ['Online Store', 'POS', 'Amazon', 'eBay', 'Instagram Shop']

/**
 * Channels the generated web seed rotates through. POS is excluded on purpose:
 * in-store orders come from the POS seed below, which carries real register,
 * location and staff context.
 */
const WEB_SEED_CHANNELS = SALES_CHANNELS.filter((c) => c !== 'POS')

/**
 * Channel per web order, weighted so the mix reads like a real storefront
 * (~55% own store, the rest split across marketplaces) instead of the even
 * split a plain `i % channels.length` produces.
 */
const WEB_CHANNEL_MIX = [
  'Online Store', 'Amazon', 'Online Store', 'Online Store', 'eBay',
  'Online Store', 'Instagram Shop', 'Online Store', 'Amazon', 'Online Store',
  'eBay', 'Online Store', 'Online Store', 'Amazon', 'Online Store',
  'Instagram Shop', 'Online Store', 'eBay', 'Online Store', 'Amazon',
]
/** Amazon and eBay sell only what they list: an order with a service or a gift card in it is the online store's. */
function webChannelFor(index: number, lines: readonly OrderLineFact[]): string {
  const channel = WEB_CHANNEL_MIX[index % WEB_CHANNEL_MIX.length]!
  return ORDER_SOURCE_CHANNELS[channel] && !lines.every((line) => LISTABLE_INDEXES.includes(line.product)) ? 'Online Store' : channel
}

/** Map the human channel label onto the structured channel identity. */
function channelIdentity(label: string): { channelType: OrderChannelType; channelId: string | null } {
  if (label === 'Online Store') return { channelType: 'web_store', channelId: 'retest-sales-notification' }
  if (label === 'POS') return { channelType: 'offline_store', channelId: 'pos-store' }
  // Amazon and eBay are the shop's marketplace channels (src/marketplace/seeds.ts); Instagram Shop is not a channel.
  return { channelType: 'marketplace', channelId: ORDER_SOURCE_CHANNELS[label] ?? null }
}
/** The channels a product form offers. What Amazon and eBay list is chosen in Marketplace Maximizer and read from there (useMarketplaces). */
export const PRODUCT_CHANNELS = SALES_CHANNELS.filter((name) => !ORDER_SOURCE_CHANNELS[name])
export const SHIPPING_RATES: Record<string, number> = { Standard: 9.99, Express: 24.99, Overnight: 49.99, Free: 0 }
const ORDER_TAG_POOL = ['VIP', 'Wholesale', 'Repeat Customer', 'Gift', 'Rush', 'Local Pickup']
const STREET_NAMES = ['Market St', 'Main St', 'Broadway', 'Oak Ave', 'Elm St', '5th Ave', 'Sunset Blvd', 'Congress Ave']
/** Order-detail fulfillment step indicators (legacy: Picked → Pack → Carrier → Shipped). */
export const FULFILLMENT_STAGES = ['Picked', 'Pack', 'Carrier', 'Shipped'] as const
export type FulfillmentStage = typeof FULFILLMENT_STAGES[number]
/** Fulfillment-queue statuses, in the order a fulfillment moves through them (src/commerce/fulfillment.ts). */
export const FULFILLMENT_QUEUE_STATUSES = FULFILLMENT_STATUSES
export type FulfillmentQueueStatus = FulfillmentStatus
/** The account's warehouses, by name: where stock is kept and orders ship from. */
export const WAREHOUSE_LOCATIONS = ['Oxford Warehouse', 'Main Warehouse - FL', 'Retail Hub - TX']

export interface OrderAddress {
  name: string
  line1: string
  city: string
  region: string
  postalCode: string
  country: string
}

export interface OrderLineItem {
  product: string
  sku: string
  qty: number
  price: string
  status: string
  coupon: string | null
  discountPct: number
  /** Units brought back to a store. */
  returned?: number
  /** The subscription plan the line was bought on; `price` is then the price of one delivery. */
  plan?: LinePlan
  /** The product bought, for a store's own product (a SKU can repeat across stores). */
  productId?: number
  /** The variant bought (ProductVariant.id). */
  variantId?: number
  /** The variant's title as it was at checkout ("M / Sand"). */
  variantTitle?: string
  /** The shopper's vehicle as it was at checkout ("2019 Ford F-150"). */
  vehicle?: string
  /** The price list that gave `price`, as it was when the order was placed. Absent: the usual price. */
  priceList?: LinePriceList
  /** Staff set `price` by hand: who, and what the company's own price was. */
  priceSet?: PriceSet
}

/** What a checkout line may carry beyond product, SKU, quantity and price. */
type CheckoutLineRefs = Pick<OrderLineItem, 'productId' | 'variantId' | 'variantTitle' | 'vehicle' | 'priceList' | 'priceSet'>

export interface OrderTimelineEvent {
  id: number
  kind: 'note' | 'event'
  text: string
  date: string
  /** When it was added (ISO date and time), for a line added after the order was placed. */
  at?: string
}

/** How the sale reached us. POS sales carry `pos` metadata; web sales do not. */
export type OrderChannelType = 'web_store' | 'offline_store' | 'marketplace'

export type TenderType = 'card' | 'cash' | 'tap_to_pay' | 'gift_card' | 'split'
export const TENDER_LABELS: Record<TenderType, string> = {
  card: 'Card',
  cash: 'Cash',
  tap_to_pay: 'Tap to Pay',
  gift_card: 'Gift card',
  split: 'Split',
}

/** How a sale was paid, by name: "Card", or "Cash + Card" for a split one. */
const paidWith = (tenders: OrderTender[]): string => [...new Set(tenders.map((tender) => TENDER_LABELS[tender.type]))].join(' + ')

/** BORIS = bought online, returned in store. */
export type OrderOrigin = 'in_store' | 'boris'

export interface OrderTender {
  type: TenderType
  /** What it paid. */
  amount: number
  /** Cash: what was handed over, when that was more. */
  tendered?: number
  /** What it paid on top as a tip. */
  tip?: number
}

/** Present only on orders taken at a register. */
export interface OrderPosMeta {
  /** Register time for the receipt and history. The order date stays a local calendar key. */
  rungAt?: string
  locationId: string
  registerId: string
  staffId: string
  origin: OrderOrigin
  hasReceipt: boolean
  /** What it came to, as its receipt says it. Every screen that shows a register sale reads this. */
  totals: RegisterTotals
  /** The loyalty member on the sale (Contact.id), for a sale rung up here. */
  customerId?: number
  /** As they were called when it was rung up here. */
  locationName?: string
  registerName?: string
}

export interface Order {
  id: number
  orderNumber: string
  customer: { name: string; email: string; avatar: string }
  city: string
  itemCount: number
  subtotal: string
  shipping: string
  total: string
  status: string
  fulfillmentStatus: string
  paymentStatus: string
  /** What has been given back so far, in the order's currency. Read it with `amountRefunded` (src/commerce/orderRules.ts). */
  refunded?: string
  /** Each refund on its own, oldest first. Read them with `refundsOf` (src/commerce/refundReport.ts), which accounts for all of `refunded`. */
  refunds?: OrderRefund[]
  /** When the merchant cancelled it here. Absent on an order that came in cancelled. */
  cancelledAt?: string
  /** When the merchant shipped it here. Absent on an order that shipped before. */
  shippedAt?: string
  paymentMethod: string
  paymentReference: string
  paymentCapturedAt: string | null
  /** Who processed the payment, when Maropay tracks it. Undefined = untracked (legacy seed data). */
  paymentProvider?: MaropayProvider
  /** Its money arrived outside the store and no provider tracks it: a sample invoice, a draft marked as paid. Read it with `refundedByHand` (src/commerce/orderRules.ts). */
  paidOutside?: true
  /** Maropay payment id; Maropay owns the payment record and this order carries its summary. */
  paymentId?: string
  trackingNumber: string | null
  courier: string | null
  date: string
  /** The moment it was placed, for an order made in this browser. A sample order has its day alone. */
  placedAt?: string
  lineItems: OrderLineItem[]
  notes: string | null
  tags: string[]
  salesChannel: string
  currency: string
  region: string
  country: string
  phone: string
  shippingAddress: OrderAddress
  billingAddress: OrderAddress
  fulfillmentStage: FulfillmentStage
  fulfilledFromLocation: string
  timeline: OrderTimelineEvent[]
  channelType: OrderChannelType
  /** SalesChannel id, or null for a marketplace that is not a sales channel (Instagram Shop). */
  channelId: string | null
  /** The account it was made in, when someone signed up for that account (useAccountRecords). */
  accountId?: string
  /** Set iff channelType === 'offline_store'. */
  pos?: OrderPosMeta
  tenders?: OrderTender[]
  /** The buyer's own purchase order number: an approved trade buyer's (the order is tagged Wholesale), or any shopper's where the store's checkout asks for one. */
  poNumber?: string
  companyId?: string
  /** Staff took it for a company, by phone or email: who. */
  placedBy?: string
  /** Tax added at the store's checkout, as it was then; or that the company bought without it. */
  tax?: TaxLine
  /** The store's own fields, as they were filled in. */
  own?: OwnValue[]
  /** How much it goes over the company's credit: it is on hold until somebody lets it go, or cancels it. */
  overCredit?: string
  /** Who let it go. */
  released?: { by: string; at: string }
}

/** The payment summary Maropay writes onto an order after every payment change. */
export interface OrderPaymentSummary {
  provider: MaropayProvider
  paymentId: string
  paymentStatus: OrderPaymentStatusLabel
  /** What has been given back so far, in the order's currency; omitted when nothing has. */
  refunded?: string
  /** The refunds `refunded` adds up, oldest first; omitted when the order knows more about them. */
  refunds?: OrderRefund[]
  paymentMethod?: string
  paymentCapturedAt?: string | null
  /** Appended to the order timeline; omitted when Maropay re-projects state after a reload. */
  timelineText?: string
  /** The refunds the payment has had, each with its time: they are on the timeline after a reload too. */
  refundLines?: OrderEntry[]
}

/** An order placed through Maropay checkout. Maropay keeps the snapshot and rebuilds it after reloads. */
export interface CheckoutOrderInput {
  /** The shopper is placing it now, so it takes its units from stock. Absent: it is rebuilt after a reload. */
  placing?: true
  id: number
  orderNumber: string
  date: string
  /** The moment it was placed. */
  placedAt?: string
  channelId: string
  /** The store's own name, for a store with products of its own. Absent: "Online Store", the shared catalogue's channel. */
  salesChannel?: string
  /** Where it ships from, once known. Absent: where its first line's product is stocked now. */
  shipsFrom?: string
  /** A renewal: the subscription's number. The order is tagged Renewal and starts no subscription. */
  renewalOf?: string
  /** An approved trade buyer placed it: the order is tagged Wholesale. */
  trade?: true
  companyId?: string
  /** The buyer's own purchase order number. */
  poNumber?: string
  /** What the shopper asked of the delivery at checkout (signature, instructions): the order's notes. */
  notes?: string
  /** Staff took it for a company: who. */
  placedBy?: string
  /** Tax inside `total`, or that the company bought without it. */
  tax?: TaxLine
  /** The store's own fields, as they were filled in. */
  own?: OwnValue[]
  overCredit?: string
  customer: CheckoutCustomer
  lineItems: Array<{ product: string; sku: string; qty: number; price: string; plan?: LinePlan; coupon?: string; discountPct?: number } & CheckoutLineRefs>
  shipping: string
  total: string
  currency: string
  payment: OrderPaymentSummary
  /** `at`: when it happened, for a line that came after the order was placed. */
  timeline: Array<{ text: string; date: string; at?: string }>
}

export interface DraftLineItem {
  id: number
  name: string
  sku: string
  price: number
  qty: number
  custom: boolean
  /** On a company's draft: what the line buys, so that it is priced again when the draft is opened. */
  productId?: number
  variantId?: number
  /** `price` was set by hand. */
  priceSet?: true
}

export interface DraftOrder {
  id: number
  draftNumber: string
  customer: string
  email: string
  phone: string
  salesChannel: string
  items: number
  lineItems: DraftLineItem[]
  total: string
  status: string
  createdAt: string
  shippingAddress: OrderAddress | null
  billingAddress: OrderAddress | null
  shippingMethod: string
  discount: { type: string; value: number }
  notes: string
  /** As on an order: the account it was made in, when someone signed up for that account. */
  accountId?: string
  /** One made in the demo company: the day it was made, which is how long it is kept. */
  madeOn?: string
  /** When exactly it was made: its number is given out again once it has become an order. */
  madeAt?: string
  /** The business it is for: a shop of a bigger business has no buyer of its own, so the email does not tell. */
  companyId?: string
  /** The company's purchase order number. */
  poNumber?: string
  /** How the company pays, as chosen on its draft. */
  payBy?: PayBy
  /** The store's own fields on it (src/b2b/ownFields.ts), by field. */
  own?: Record<string, string>
  /** The quote or the email it was made from, which is settled when it becomes an order. */
  from?: DraftSource
}
export interface DraftSource { kind: 'quote' | 'email'; id: string }

/** Input accepted by createDraftOrder / updateDraftOrder (the full-page composer). */
export interface DraftOrderInput {
  customer: string
  email: string
  phone: string
  salesChannel: string
  lineItems: DraftLineItem[]
  shippingAddress: OrderAddress | null
  billingAddress: OrderAddress | null
  shippingMethod: string
  discount: { type: string; value: number }
  notes: string
  companyId?: string
  poNumber?: string
  payBy?: PayBy
  own?: Record<string, string>
  from?: DraftSource
}

export interface FulfillmentQueueItem {
  id: number
  orderId: number
  orderNumber: string
  customer: string
  location: string
  status: FulfillmentQueueStatus
  paymentStatus: string
  orderStatus: string
  salesChannel: string
  /** The web store or marketplace channel the order belongs to. */
  channelId: string | null
  productQty: number
  total: string
  /** The order's currency, for its total. */
  currency: string
  createdAt: string
  /** The carrier, service and tracking number, once a label exists. */
  parcel: Parcel | null
  shippedAt: string | null
  deliveredAt: string | null
  events: FulfillmentEvent[]
  /** For an order placed at a store's checkout: the key its progress is kept under in the browser. */
  savedAs?: string
}

function buildAddress(name: string, cityState: string, seed: number): OrderAddress {
  const [city, region] = (cityState ?? '—, —').split(', ')
  return {
    name,
    line1: `${100 + (seed * 7) % 900} ${STREET_NAMES[seed % STREET_NAMES.length]}`,
    city: city ?? '—',
    region: region ?? '',
    postalCode: String(10000 + (seed * 137) % 89999),
    country: 'United States',
  }
}

/** A sale in a store has no address to send to or to bill. */
const inStoreAddress = (name: string): OrderAddress => noAddress(name, 'Bought in store')
const noAddress = (name: string, why: string): OrderAddress => ({ name, line1: why, city: '', region: '', postalCode: '', country: '' })

const copyOf = (order: Order): Order => JSON.parse(JSON.stringify(order)) as Order
/** Rung up here, not a sample sale. */
const isKeptSale = (order: Pick<Order, 'id' | 'pos'>): boolean => !!order.pos && order.id >= REGISTER_SALE_ID_BASE

/** A store's name and currency. */
function storeFacts(locationId: string): { name: string; currency: string } {
  const store = locations.find((location) => location.id === locationId)
  return { name: store?.name ?? locationId, currency: store ? currencyOf(store.country) : 'USD' }
}

const cents = (amount: number): number => Math.round(amount * 100) / 100

function pickOrderTags(i: number): string[] {
  const tags: string[] = []
  if (i % 3 === 0) tags.push(ORDER_TAG_POOL[i % ORDER_TAG_POOL.length]!)
  if (i % 7 === 0) tags.push(ORDER_TAG_POOL[(i + 2) % ORDER_TAG_POOL.length]!)
  return tags
}

/** Compute the draft total from line items, discount, and shipping method. */
export function draftOrderTotal(input: Pick<DraftOrderInput, 'lineItems' | 'discount' | 'shippingMethod'>): number {
  const subtotal = input.lineItems.reduce((sum, li) => sum + li.price * li.qty, 0)
  const discount = input.discount.type === 'Percentage'
    ? subtotal * (input.discount.value / 100)
    : input.discount.type === 'Fixed' ? input.discount.value : 0
  const shipping = input.lineItems.length ? (SHIPPING_RATES[input.shippingMethod] ?? 0) : 0
  return Math.max(0, subtotal - discount) + shipping
}

/**
 * In-store orders, ported from the retail store's transaction seed.
 *
 * POS sales are Orders like any other — they simply carry register, location
 * and staff context. Their ids start at POS_ORDER_ID_BASE, clear of the web orders.
 */
function buildPosOrders(): Order[] {
  const L = (sku: string, name: string, qty: number, price: number) => ({ sku, name, qty, price })
  const TEE_B = (q = 1) => L('TEE-001-BLK-M', 'Classic crew tee — Black', q, 39)
  const TEE_W = (q = 1) => L('TEE-001-WHT-M', 'Classic crew tee — White', q, 39)
  const JEAN = (q = 1) => L('JEAN-512-DRK-32', 'Slim denim — Dark, 32', q, 129)
  const SNEAK = (q = 1) => L('SNEAK-A1-WHT-10', 'Court sneaker — White, 10', q, 159)
  const CAP = (q = 1) => L('CAP-001-NVY', 'Cap — Navy', q, 35)
  const BAG = (q = 1) => L('BAG-LTH-BLK', 'Leather tote — Black', q, 249)
  const HOOD = (q = 1) => L('HOOD-101-GRY-L', 'Pullover hoodie — Grey, L', q, 89)
  const JACK = (q = 1) => L('JACK-220-OLI-M', 'Field jacket — Olive, M', q, 219)

  type PosSeedStatus = 'completed' | 'refunded' | 'partial_refund' | 'voided' | 'suspended'
  interface PosSeed {
    locationId: string
    registerId: string
    staffId: string
    customerName?: string
    tender: TenderType
    status: PosSeedStatus
    origin: OrderOrigin
    hasReceipt: boolean
    daysAgo: number
    lines: Array<{ sku: string; name: string; qty: number; price: number }>
    /** A markdown at the till on the whole sale, in percent. */
    discountPct?: number
    /** Minutes after midnight it was rung up (a generated sale; the 22 original ones are timed from now). */
    minute?: number
  }

  const seed: PosSeed[] = [
    { locationId: 'loc-bondi',     registerId: 'reg-bondi-1', staffId: 'assoc-1', customerName: 'Hannah Cole',    tender: 'tap_to_pay', status: 'completed',      origin: 'in_store', hasReceipt: true,  daysAgo: 0, lines: [TEE_B(2), CAP()] },
    { locationId: 'loc-bondi',     registerId: 'reg-bondi-2', staffId: 'assoc-3', customerName: undefined,        tender: 'cash',       status: 'completed',      origin: 'in_store', hasReceipt: true,  daysAgo: 2, lines: [CAP()] },
    { locationId: 'loc-bondi',     registerId: 'reg-bondi-1', staffId: 'assoc-1', customerName: "Liam O'Connor",  tender: 'card',       status: 'completed',      origin: 'in_store', hasReceipt: true,  daysAgo: 5, lines: [JEAN(), TEE_W(2), CAP(), TEE_B()] },
    { locationId: 'loc-bondi',     registerId: 'reg-bondi-3', staffId: 'assoc-2', customerName: 'Mia Tan',        tender: 'split',      status: 'completed',      origin: 'in_store', hasReceipt: true,  daysAgo: 7, lines: [HOOD(), CAP()] },
    { locationId: 'loc-bondi',     registerId: 'reg-bondi-1', staffId: 'assoc-1', customerName: 'Noah Williams',  tender: 'card',       status: 'refunded',       origin: 'boris',    hasReceipt: true,  daysAgo: 9, lines: [HOOD()] },
    { locationId: 'loc-bondi',     registerId: 'reg-bondi-2', staffId: 'assoc-3', customerName: 'Zoe Patel',      tender: 'tap_to_pay', status: 'completed',      origin: 'in_store', hasReceipt: true,  daysAgo: 12, lines: [TEE_B(), HOOD()] },
    { locationId: 'loc-chadstone', registerId: 'reg-chad-1',  staffId: 'assoc-4', customerName: 'Aria Singh',     tender: 'card',       status: 'completed',      origin: 'in_store', hasReceipt: true,  daysAgo: 14, lines: [TEE_B(2), JEAN()] },
    { locationId: 'loc-chadstone', registerId: 'reg-chad-1',  staffId: 'assoc-4', customerName: undefined,        tender: 'cash',       status: 'completed',      origin: 'in_store', hasReceipt: true,  daysAgo: 16, lines: [CAP()] },
    { locationId: 'loc-chadstone', registerId: 'reg-chad-2',  staffId: 'assoc-2', customerName: 'Lucas Chen',     tender: 'card',       status: 'partial_refund', origin: 'in_store', hasReceipt: true,  daysAgo: 19, lines: [JACK(), HOOD(), TEE_W(2)] },
    { locationId: 'loc-chadstone', registerId: 'reg-chad-1',  staffId: 'assoc-4', customerName: 'Ivy Nguyen',     tender: 'gift_card',  status: 'completed',      origin: 'in_store', hasReceipt: true,  daysAgo: 21, lines: [CAP(), TEE_B()] },
    { locationId: 'loc-chadstone', registerId: 'reg-chad-1',  staffId: 'assoc-4', customerName: undefined,        tender: 'cash',       status: 'voided',         origin: 'in_store', hasReceipt: false, daysAgo: 23, lines: [CAP()] },
    { locationId: 'loc-auckland',  registerId: 'reg-auck-1',  staffId: 'assoc-6', customerName: 'Olivia Walker',  tender: 'tap_to_pay', status: 'completed',      origin: 'in_store', hasReceipt: true,  daysAgo: 26, lines: [TEE_W(), CAP()] },
    { locationId: 'loc-auckland',  registerId: 'reg-auck-2',  staffId: 'assoc-6', customerName: 'Jack Pierce',    tender: 'card',       status: 'completed',      origin: 'in_store', hasReceipt: true,  daysAgo: 28, lines: [SNEAK(), CAP(2), TEE_B()] },
    { locationId: 'loc-auckland',  registerId: 'reg-auck-1',  staffId: 'assoc-6', customerName: 'Ruby Anand',     tender: 'cash',       status: 'suspended',      origin: 'in_store', hasReceipt: false, daysAgo: 31, lines: [TEE_B()] },
    { locationId: 'loc-soho',      registerId: 'reg-soho-1',  staffId: 'assoc-7', customerName: 'Henry Adler',    tender: 'card',       status: 'completed',      origin: 'in_store', hasReceipt: true,  daysAgo: 33, lines: [BAG(), CAP(), TEE_B()] },
    { locationId: 'loc-soho',      registerId: 'reg-soho-1',  staffId: 'assoc-7', customerName: 'Maya Diaz',      tender: 'tap_to_pay', status: 'completed',      origin: 'in_store', hasReceipt: true,  daysAgo: 36, lines: [BAG(), TEE_B(2)] },
    { locationId: 'loc-soho',      registerId: 'reg-soho-2',  staffId: 'assoc-8', customerName: undefined,        tender: 'cash',       status: 'completed',      origin: 'in_store', hasReceipt: true,  daysAgo: 39, lines: [CAP()] },
    { locationId: 'loc-soho',      registerId: 'reg-soho-3',  staffId: 'assoc-8', customerName: 'Sophia Renner',  tender: 'tap_to_pay', status: 'completed',      origin: 'in_store', hasReceipt: true,  daysAgo: 42, lines: [JEAN(), HOOD(), TEE_W(2)] },
    { locationId: 'loc-soho',      registerId: 'reg-soho-1',  staffId: 'assoc-7', customerName: 'Owen Castillo',  tender: 'card',       status: 'refunded',       origin: 'boris',    hasReceipt: true,  daysAgo: 46, lines: [SNEAK()] },
    { locationId: 'loc-soho',      registerId: 'reg-soho-2',  staffId: 'assoc-8', customerName: 'Lily Brooks',    tender: 'card',       status: 'completed',      origin: 'in_store', hasReceipt: true,  daysAgo: 50, lines: [TEE_B(), CAP()] },
    { locationId: 'loc-soho',      registerId: 'reg-soho-1',  staffId: 'assoc-7', customerName: 'Caleb Foster',   tender: 'card',       status: 'completed',      origin: 'in_store', hasReceipt: true,  daysAgo: 54, lines: [HOOD(), TEE_W(), CAP()] },
    { locationId: 'loc-soho',      registerId: 'reg-soho-3',  staffId: 'assoc-8', customerName: 'Ella Ross',      tender: 'tap_to_pay', status: 'completed',      origin: 'in_store', hasReceipt: true,  daysAgo: 58, lines: [CAP()] },
  ]

  // Counter sales are fulfilled on the spot, so they never enter the fulfillment queue.
  const STATUS_MAP: Record<PosSeedStatus, { status: string; paymentStatus: string; fulfillmentStatus: string; stage: FulfillmentStage }> = {
    completed:      { status: 'Completed', paymentStatus: 'Paid',                fulfillmentStatus: 'Shipped',   stage: 'Shipped' },
    refunded:       { status: 'Refunded',  paymentStatus: 'Refunded',            fulfillmentStatus: 'Shipped',   stage: 'Shipped' },
    partial_refund: { status: 'Completed', paymentStatus: 'Partially Refunded',  fulfillmentStatus: 'Shipped',   stage: 'Shipped' },
    voided:         { status: 'Cancelled', paymentStatus: 'Voided',              fulfillmentStatus: 'Cancelled', stage: 'Pack' },
    suspended:      { status: 'On Hold',   paymentStatus: 'Pending',             fulfillmentStatus: 'Not Ready', stage: 'Pack' },
  }

  // The 22 sales the app has always had, then what the five stores rang up over the last year
  // (src/business/storeSales.ts): about nineteen sales a day between them. There used to be only the 22,
  // so "Sales today" had one sale in it.
  const generated: PosSeed[] = storeSaleFacts().map((sale) => ({
    locationId: sale.locationId,
    registerId: sale.registerId,
    staffId: sale.staffId,
    customerName: sale.customerName,
    tender: sale.tender,
    status: sale.status,
    // One refund in three is for something bought online and brought back to a store.
    origin: sale.status === 'refunded' && sale.minute % 3 === 0 ? 'boris' : 'in_store',
    hasReceipt: sale.status !== 'voided' && sale.status !== 'suspended',
    daysAgo: sale.daysAgo,
    minute: sale.minute,
    discountPct: sale.discountPct,
    lines: sale.lines.map((line) => {
      const product = STORE_PRODUCTS[line.product]!
      return L(product.sku, product.name, line.qty, product.price)
    }),
  }))
  const all = [...seed, ...generated]
  // Receipt numbers count up in the order the sales were rung up, the ones still to come today included,
  // so a sale keeps its number all day.
  const rungUp = all
    .map((sale, index) => ({ index, at: sale.daysAgo * 1440 - (sale.minute ?? 13 * 60) }))
    .sort((a, b) => b.at - a.at || a.index - b.index)
  const receiptNumber = new Map(rungUp.map((entry, rank) => [entry.index, NEWEST_SAMPLE_RECEIPT - (all.length - 1) + rank]))

  const now = Date.now()
  const orders = all.map((t, i): Order => {
    const subtotalNum = Math.round(t.lines.reduce((sum, l) => sum + l.price * l.qty, 0) * (1 - (t.discountPct ?? 0) / 100) * 100) / 100
    const gross = Math.round(subtotalNum * (1 + STORE_TAX) * 100) / 100
    const totalNum = t.status === 'voided' ? 0 : t.status === 'refunded' ? -gross : gross
    const map = STATUS_MAP[t.status]
    // A partial refund is for the last thing in the basket. Where there is nothing else in it: for one
    // unit of several, or half the price of the only one, which the customer kept.
    const back = t.lines[t.lines.length - 1]!
    const cameBack = t.lines.length > 1 ? back.qty : back.qty > 1 ? 1 : 0
    const refunded = Math.min(gross, Math.round(back.price * (cameBack || 0.5) * (1 - (t.discountPct ?? 0) / 100) * (1 + STORE_TAX) * 100) / 100).toFixed(2)
    const at = new Date(now)
    at.setDate(at.getDate() - t.daysAgo)
    if (t.minute === undefined) at.setMinutes(at.getMinutes() - (i * 7 + 25))
    else at.setHours(0, t.minute, 0, 0)
    const date = localDateKey(at)
    const name = t.customerName ?? 'Walk-in customer'
    const initials = name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()
    const store = storeFacts(t.locationId)
    const money = (amount: number): string => formatMoneyParts(amount, store.currency).formatted
    const shelf = cents(t.lines.reduce((sum, l) => sum + l.price * l.qty, 0))
    const markdown = cents(subtotalNum - shelf)
    // A split sale took about half in cash, in whole fives, and the rest by card.
    const inCash = Math.round(gross / 10) * 5
    const tenders: OrderTender[] = t.tender === 'split'
      ? [{ type: 'cash', amount: inCash }, { type: 'card', amount: cents(gross - inCash) }]
      : [{ type: t.tender, amount: gross }]

    const timeline: OrderTimelineEvent[] = [
      { id: 1, kind: 'event', text: `Sold in store — ${store.name}`, date },
    ]
    if (map.paymentStatus === 'Paid') {
      timeline.push({ id: 2, kind: 'event', text: `Payment of ${money(gross)} taken (${paidWith(tenders)})`, date })
    }
    // Half the price given back on something the customer kept brings no item back.
    const wentBack = t.status === 'refunded' ? { amount: gross.toFixed(2), units: t.lines.map((l) => l.qty) }
      : t.status === 'partial_refund' ? { amount: refunded, units: cameBack ? t.lines.map((l) => (l === back ? cameBack : 0)) : undefined }
        : null
    const said = wentBack && storeRefundSaid(POS_ORDER_ID_BASE + i, t.locationId, t.staffId)
    if (wentBack && said) timeline.push({ id: 3, kind: 'event', text: `Refund of ${money(Number(wentBack.amount))} issued — ${said.reason}`, date })
    if (t.status === 'voided') timeline.push({ id: 4, kind: 'event', text: 'Sale voided at the register', date })
    if (t.status === 'suspended') timeline.push({ id: 5, kind: 'event', text: 'Sale suspended — parked at the register', date })

    return {
      id: POS_ORDER_ID_BASE + i,
      orderNumber: `POS-${receiptNumber.get(i)}`,
      customer: { name, email: t.customerName ? `${t.customerName.split(' ')[0]!.toLowerCase()}@email.com` : '—', avatar: initials },
      city: '—',
      itemCount: t.lines.reduce((sum, l) => sum + l.qty, 0),
      subtotal: subtotalNum.toFixed(2),
      shipping: '0.00',
      total: totalNum.toFixed(2),
      status: map.status,
      fulfillmentStatus: map.fulfillmentStatus,
      paymentStatus: map.paymentStatus,
      ...(t.status === 'partial_refund' ? { refunded } : {}),
      ...(wentBack && said ? { refunds: [{ at: at.toISOString(), amount: wentBack.amount, reason: said.reason, by: said.by, ...(wentBack.units ? { units: wentBack.units, restocked: said.restocked } : {}) }] } : {}),
      paymentMethod: paidWith(tenders),
      paymentReference: `pos_${String(910000 + i * 731)}`,
      paymentCapturedAt: map.paymentStatus === 'Pending' ? null : date,
      trackingNumber: null,
      courier: null,
      date,
      lineItems: t.lines.map((l): OrderLineItem => ({
        product: l.name,
        sku: l.sku,
        qty: l.qty,
        price: l.price.toFixed(2),
        status: t.status === 'voided' ? 'Cancelled' : 'Shipped',
        coupon: null,
        discountPct: t.discountPct ?? 0,
        ...(t.status === 'partial_refund' && l === back && cameBack ? { returned: cameBack } : {}),
      })),
      notes: null,
      tags: [],
      salesChannel: 'POS',
      currency: store.currency,
      region: '—',
      country: '—',
      phone: '—',
      shippingAddress: inStoreAddress(name),
      billingAddress: inStoreAddress(name),
      fulfillmentStage: map.stage,
      fulfilledFromLocation: store.name,
      timeline,
      channelType: 'offline_store' as const,
      channelId: 'pos-store',
      pos: {
        rungAt: at.toISOString(),
        locationId: t.locationId,
        registerId: t.registerId,
        staffId: t.staffId,
        origin: t.origin,
        hasReceipt: t.hasReceipt,
        totals: {
          subtotal: shelf,
          discounts: markdown ? [{ key: 'order', label: `Sale discount ${t.discountPct}%`, amount: markdown }] : [],
          discountTotal: markdown,
          taxMode: 'exclusive',
          taxes: [{ label: 'Tax', rate: STORE_TAX, amount: cents(gross - subtotalNum) }],
          total: gross,
          rounding: 0,
        },
      },
      tenders,
    }
  })
  // One timed later than now has not happened yet.
  const sofar = new Date(now).toISOString()
  return orders.filter((order) => order.pos!.rungAt! <= sofar)
}

const newestFirst = (a: Order, b: Order): number => (b.pos?.rungAt ?? '').localeCompare(a.pos?.rungAt ?? '')

/** Saved demo products are only read back when they still look like products. */
function isProductList(value: unknown): value is Product[] {
  return Array.isArray(value) && value.every((p: Partial<Product> | null) =>
    !!p && typeof p.id === 'number' && typeof p.name === 'string' && typeof p.price === 'string'
    && Array.isArray(p.collections) && Array.isArray(p.channelIds))
}

/** What a SKU's product costs the shop, where that is known, its category, and whether it is sent at all. */
export interface SkuFact {
  sku: string
  cost?: number
  category: string
  sent: boolean
}

/** A product's own SKUs. Its cost prices are on its variants. */
export function skuFactsOf({ sku, category, productType, detail }: Product): SkuFact[] {
  const variants = detail?.variantsList ?? []
  const factOf = (of: string, costPrice?: string): SkuFact => ({ sku: of, cost: Number(costPrice) || undefined, category, sent: productType !== 'Digital' && productType !== 'Service' })
  return [factOf(sku, variants[0]?.costPrice), ...variants.filter((variant) => variant.sku).map((variant) => factOf(variant.sku, variant.costPrice))]
}

/** An order a signed-up account made from a draft. */
const isManual = (order: Order): boolean => !!order.accountId && !!order.paidOutside

/** Saved drafts and orders are only read back when each still names the account it was made in. */
function isMade<T extends { accountId?: string }>(value: unknown): value is T[] {
  return Array.isArray(value) && value.every((row: { id?: unknown; accountId?: unknown; lineItems?: unknown } | null) =>
    !!row && typeof row.id === 'number' && typeof row.accountId === 'string' && Array.isArray(row.lineItems))
}

const inChannel = (channelId: string) => (product: Product): boolean => !!product.channelIds?.includes(channelId)

/** `product` taken out of one store (`channelId`, named `storeName`), staying in the others it is in. */
function leavingStore(product: Product, channelId: string, storeName: string | undefined): Product {
  const without = (names: string[]): string[] => names.filter((name) => name !== storeName)
  return {
    ...product,
    channelIds: product.channelIds!.filter((id) => id !== channelId),
    salesChannelNames: without(product.salesChannelNames),
    ...(product.detail ? { detail: { ...product.detail, salesChannels: without(product.detail.salesChannels) } } : {}),
  }
}

/**
 * The product list with one demo store's products in place of the ones it had:
 * the ones a sales person added lead it, as they did when they were created, and
 * its seeded ones (`seeded`) go back where they were (the first time, after
 * everything else), so nothing else shifts, another demo store's products included.
 * A product the store had that is also in another store stays, in the others only;
 * `storeName` is asked for only then.
 */
function withChannelProducts(all: Product[], channelId: string, list: Product[], seeded: ReadonlySet<number>, storeName: () => string | undefined): Product[] {
  const incoming = new Set(list.map((p) => p.id))
  const rest: Product[] = []
  /** Where in `rest` the store's seeded products were. */
  let at = -1
  for (const p of all) {
    if (at < 0 && seeded.has(p.id)) at = rest.length
    if (incoming.has(p.id)) continue
    if (!p.channelIds?.includes(channelId)) rest.push(p)
    else if (p.channelIds.length > 1) rest.push(leavingStore(p, channelId, storeName()))
  }
  const place = at < 0 ? rest.length : at
  return [...list.filter((p) => !seeded.has(p.id)), ...rest.slice(0, place), ...list.filter((p) => seeded.has(p.id)), ...rest.slice(place)]
}

/** The day a demo store's seed is built for: today, in local time. */
const today = (): string => localDateKey(new Date())

export const useCommerceStore = defineStore('commerce', () => {
  // What the shop sells is stated once, in src/business/catalogue.ts: names, categories, brands, prices.
  const products = ref<Product[]>(CATALOGUE.map((item, i) => {
    // Deterministic, like the price: stock was drawn with Math.random(), so Inventory's cards, the
    // products list and Da Vinci's low-stock answer changed on every refresh.
    const inv = i < 3 ? 0 : 5 + ((i * 7919) % 500)
    const price = item.price.toFixed(2)
    return {
      id: 1000 + i,
      name: item.name,
      sku: skuAt(i),
      price,
      compareAtPrice: (item.price * 1.2).toFixed(2),
      inventory: inv,
      category: item.category,
      status: stockStatus(inv),
      vendor: item.vendor,
      images: 1,
      variants: 1,
      type: 'product',
      publishStatus: i === 0 ? 'Draft' : 'Published',
      collections: [item.category],
      salesChannelNames: i % 4 === 0 ? [] : ['Online Store'],
      productType: /Gift Card/.test(item.name) ? 'Digital' : /Tune-Up|Repair/.test(item.name) ? 'Service' : 'Physical',
    }
  }))

  // ── The demo stores' products: kept per store, followed across tabs, reseeded ──
  // What a demo store sells is kept in this browser, so a sales person's changes
  // survive a reload and reach the storefront tab (src/storefront/demoStorage.ts).
  // Vitaheal's stay under mp.vitaheal-demo.products.v4.

  /** Per store, the ids of the products its seed gave it (they follow the shared catalogue). */
  const seededIds = new Map<string, ReadonlySet<number>>()

  /** What a store sells as the theme it runs now seeds it; nothing for a store that started blank. */
  function seededProducts(channel: InstallChannel): Product[] {
    const blueprintId = currentBlueprintId(channel, browserStorage())
    const list = blueprintId
      ? snapshotFor(channel, blueprintId, today()).products.map((p): Product => ({ ...p, status: stockStatus(p.inventory) }))
      : []
    seededIds.set(channel.id, new Set(list.map((p) => p.id)))
    return list
  }

  /** A demo store's name: a seeded one's from its blueprint, so setting this store up reads no other. */
  const storeName = (channelId: string): string | undefined =>
    homeBlueprintOf(channelId)?.homeChannel.name ?? useSalesChannelsStore().channels.find((channel) => channel.id === channelId)?.name

  function setChannelProducts(channelId: string, list: Product[]): void {
    // What Da Vinci added to a store it made keeps its place among the store's own, as saved.
    const own = new Set([...(seededIds.get(channelId) ?? []), ...list.map((p) => p.id).filter(isStoreBlockId)])
    products.value = withChannelProducts(products.value, channelId, list, own, () => storeName(channelId))
  }

  /**
   * A store a theme can be applied to: its live record, or the one its blueprint
   * seeds while the live one cannot take a theme yet. Undefined for any other store.
   */
  function demoChannel(channelId: string): InstallChannel | undefined {
    const live = useSalesChannelsStore().channels.find((channel) => channel.id === channelId)
    return canApplyTheme(live) ? live : homeBlueprintOf(channelId)?.homeChannel
  }

  // v2: Vitaheal sells in US dollars (2026-11-26), so products saved in kronor are not read again. A store
  // that took Vitaheal as its theme saved them under its own key, so every store's slot moves.
  // v3: Vitaheal's products carry supplement facts, directions, warnings, questions, claim badges and
  // reviews (2026-12-07), so products saved without them are not read again; every store's slot moves.
  // v4: Vitaheal gains the Unwind starter kit and two hidden refills, which its plans and subscribers name
  // (subscriptions for BKM, 2026-12-07), so products saved without them are not read again; every store's slot moves.
  const keptProducts = keepPerChannel('products', 4, isProductList, {
    read: (channelId) => products.value.filter(inChannel(channelId)),
    take: (channelId, saved) => {
      if (saved) {
        setChannelProducts(channelId, saved)
        return
      }
      // Nothing saved any more: another tab restored the store or applied a theme. Its cart goes too.
      const channel = demoChannel(channelId)
      if (!channel) return
      setChannelProducts(channelId, seededProducts(channel))
      useStorefrontCartStore().storeChanged(channelId)
    },
  })
  /** The stores whose products are seeded and kept (attachStore): each only once. */
  const attached = new Set<string>()

  /** Seeds a store's products as the theme it runs now has them, then keeps them: what this browser saved is read, never cleared. */
  function attachStore(channel: InstallChannel): void {
    if (attached.has(channel.id)) return
    attached.add(channel.id)
    setChannelProducts(channel.id, seededProducts(channel))
    keptProducts.attach(channel.id)
  }
  // The seeded demo stores (pure: no other store is read while this one sets up).
  for (const channel of DEMO_STORES.map((blueprint) => blueprint.homeChannel)) attachStore(channel)

  /**
   * Brings a store that can take a theme in with what this browser saved for it,
   * as the app starts (a store made from a theme; src/stores/useDemoStores.ts).
   * Nothing saved is cleared. Does nothing a second time, or for a store that
   * cannot take a theme.
   */
  function attachDemo(channelId: string): void {
    const channel = demoChannel(channelId)
    if (!channel) return
    attachStore(channel)
    adoptIds()
  }

  /**
   * Puts a store's products back as the theme it runs now seeds them, on restore
   * and when a theme is applied (src/stores/useDemoStores.ts). Other stores'
   * products and every order stay. Does nothing for a store that cannot take a theme.
   */
  function reseedDemo(channelId: string): void {
    const channel = demoChannel(channelId)
    if (!channel) return
    rememberSkus(products.value.filter(inChannel(channelId)))
    keptProducts.clear(channelId)
    setChannelProducts(channelId, seededProducts(channel))
    // The stock is as seeded too, so cancelling an order from before puts nothing on top of it.
    webOrderStock.settle(channelId)
    keptProducts.attach(channelId)
    keptProducts.adopt(channelId)
    attached.add(channelId)
  }

  /** Puts a demo store back as it started (src/stores/useDemoStores.ts). Orders already placed stay. */
  function restoreDemoStore(channelId: string = VITAHEAL_CHANNEL_ID): void {
    useDemoStores().restore(channelId)
  }

  // ── Product CRUD (mock-persistent) ───────────────────────────────
  /** A product a merchant creates gets an id past every one so far, never inside a demo store's block. */
  function nextProductId(): number {
    return nextMerchantProductId(products.value.map((p) => p.id))
  }

  /** Create a product or kit from a full-page wizard payload. */
  /** What says a record is an account's own. The accounts that came with the prototype share one company, so theirs carry nothing. */
  function madeHere(): { accountId?: string } {
    const accountId = useAccountsStore().activeId
    return usePlgStore().signedUp(accountId) ? { accountId } : {}
  }

  /** Where an order leaves from when its products do not say. */
  const usualWarehouse = (orderId: number): string => (madeHere().accountId ? HOME_WAREHOUSE : WAREHOUSE_LOCATIONS[orderId % WAREHOUSE_LOCATIONS.length]!)

  /** Everything an account made, once it is gone. Its stores' own products go with the stores (useDemoStores.remove). */
  function forgetAccount(accountId: string): void {
    const others = <T extends { accountId?: string }>(list: T[]) => (list.some((row) => row.accountId === accountId) ? list.filter((row) => row.accountId !== accountId) : list)
    products.value = others(products.value)
    orders.value = others(orders.value)
    manualOrders.value = others(manualOrders.value)
    draftOrders.value = others(draftOrders.value)
    forgetCheckoutFulfillments(accountId)
  }

  /** The SKUs of the products an account someone signed up for changed or took away, as they last were: the profit of its past orders goes by them. */
  const pastSkus = ref<SkuFact[]>([])
  function rememberSkus(list: Product[]): void {
    if (!madeHere().accountId) return
    pastSkus.value = [...new Map([...pastSkus.value, ...list.flatMap(skuFactsOf)].map((fact) => [fact.sku, fact])).values()]
  }

  function createProduct(input: ProductDraftInput): Product {
    const id = nextProductId()
    const price = input.price || '0.00'
    const product: Product = {
      id,
      name: input.name,
      sku: input.sku || `SKU-${String(10000 + (id % 90000)).padStart(5, '0')}`,
      price,
      // The shared catalogue's products are all on sale. A store's own is only when the merchant says so.
      compareAtPrice: input.compareAtPrice ?? (input.channelIds?.length ? '' : (parseFloat(price) * 1.2).toFixed(2)),
      inventory: input.inventory,
      category: input.category,
      status: stockStatus(input.inventory),
      vendor: input.vendor || '—',
      images: input.imageUrls?.length || 1,
      variants: input.variants,
      type: input.type,
      publishStatus: input.publishStatus,
      collections: input.collections ?? (input.detail?.collection ? [input.detail.collection] : []),
      salesChannelNames: input.detail?.salesChannels ?? [],
      productType: PRODUCT_TYPES[0]!,
      detail: input.detail,
      components: input.components,
      ...(input.channelIds?.length ? { channelIds: input.channelIds } : {}),
      ...(input.imageUrls?.length ? { imageUrls: input.imageUrls } : {}),
      ...(input.handle ? { handle: input.handle } : {}),
      ...madeHere(),
    }
    // A product that is not kept over a reload leaves its id, and its stock, to the next one.
    forgetStock(product)
    products.value.unshift(product)
    useOnboardingStore().complete('first-product')
    return product
  }

  /** Overwrite an existing product/kit with a full wizard payload. */
  function updateProductDraft(id: number, input: ProductDraftInput): void {
    const product = products.value.find((p) => p.id === id)
    if (!product) return
    rememberSkus([product])
    product.name = input.name
    product.sku = input.sku || product.sku
    product.category = input.category
    product.vendor = input.vendor || '—'
    product.price = input.price || '0.00'
    product.compareAtPrice = input.compareAtPrice ?? (parseFloat(input.price || '0') * 1.2).toFixed(2)
    product.inventory = input.inventory
    product.status = stockStatus(input.inventory)
    product.variants = input.variants
    product.type = input.type
    product.publishStatus = input.publishStatus
    if (input.detail) product.salesChannelNames = input.detail.salesChannels
    if (input.collections) product.collections = input.collections
    if (input.channelIds) product.channelIds = input.channelIds.length ? input.channelIds : undefined
    if (input.imageUrls) {
      product.imageUrls = input.imageUrls.length ? input.imageUrls : undefined
      product.images = input.imageUrls.length || 1
    }
    product.detail = input.detail && { ...input.detail, variantsList: fillSkus(input.detail.variantsList, product.sku) }
    product.components = input.components
    // The defaults (sold both ways, shown) are kept as no key at all, as the seeds have them.
    if (input.purchaseOption === 'subscription') product.purchaseOption = 'subscription'
    else if (input.purchaseOption) delete product.purchaseOption
    if (input.hiddenFromStorefront) product.hiddenFromStorefront = true
    else if (input.hiddenFromStorefront === false) delete product.hiddenFromStorefront
    if (input.handle !== undefined && input.handle !== (product.handle ?? '')) {
      if (product.handle) product.earlierHandles = [...(product.earlierHandles ?? []), product.handle]
      if (input.handle) product.handle = input.handle
      else delete product.handle
    }
  }

  /** A product's price, or whether shoppers see it, changed on its own (Da Vinci's jobs): the rest of its form stays as it is. */
  function changeProduct(id: number, change: ProductChange): void {
    const product = products.value.find((p) => p.id === id)
    if (product) applyProductChange(product, change)
  }

  // ── What was changed of the demo company's products today ────────
  // Its catalogue is made again on every load, so a new price was gone after a refresh. A store's own products are kept with the store.
  const isSampleProduct = (p: Product) => !p.accountId && !p.channelIds?.length
  /** Without the sizes and colors, which a product of the catalogue has only while its form is open in this tab. */
  const looksOf = (p: Product): ProductChange => ({ ...standingOf(p), variantPrices: undefined })
  const sampleLooks = new Map(products.value.filter(isSampleProduct).map((p) => [p.id, looksOf(p)]))
  const sampleProductsSlot = slotAt('mp.commerce.sample-products.v1', browserStorage(), isSampleProducts)
  let keptLooks: SampleProducts = {}
  function showSampleProducts(saved: SampleProducts | null): void {
    keptLooks = saved ?? {}
    for (const [id, look] of sampleLooks) {
      const { day, ...kept } = keptLooks[id] ?? {}
      // One that was given to a store since is kept with that store.
      if (products.value.some((p) => p.id === id && isSampleProduct(p))) changeProduct(id, day === localDateKey(new Date()) ? kept : look)
    }
  }
  showSampleProducts(sampleProductsSlot.load())
  keepInBrowser(sampleProductsSlot, (): SampleProducts => {
    keptLooks = Object.fromEntries(products.value.flatMap((p) => {
      const look = isSampleProduct(p) && sampleLooks.get(p.id)
      if (!look || JSON.stringify(looksOf(p)) === JSON.stringify(look)) return []
      // Changed yesterday in a tab that stayed open: still yesterday's.
      const { day, ...before } = keptLooks[p.id] ?? {}
      return [[p.id, { ...looksOf(p), day: day && JSON.stringify(before) === JSON.stringify(looksOf(p)) ? day : localDateKey(new Date()) }]]
    }))
    return keptLooks
  }, showSampleProducts)

  /** Bulk edits driven from the Products list selection bar. */
  function setProductsPublishStatus(ids: number[], publishStatus: PublishStatus): void {
    products.value.forEach((p) => { if (ids.includes(p.id)) p.publishStatus = publishStatus })
  }

  function setProductsCategory(ids: number[], category: string): void {
    products.value.forEach((p) => { if (ids.includes(p.id)) p.category = category })
  }

  function setProductsCollection(ids: number[], collection: string): void {
    products.value.forEach((p) => {
      if (ids.includes(p.id) && !p.collections.includes(collection)) p.collections.push(collection)
    })
  }

  function removeProductsCollection(ids: number[], collection: string): void {
    products.value.forEach((p) => {
      if (ids.includes(p.id)) p.collections = p.collections.filter((name) => name !== collection)
    })
  }

  function addProductsSalesChannel(ids: number[], channel: string): void {
    products.value.forEach((p) => {
      if (ids.includes(p.id) && !p.salesChannelNames.includes(channel)) p.salesChannelNames.push(channel)
    })
  }

  // ── Saved product views (the Products list's custom filter tabs) ──
  const productViews = ref<ProductView[]>([])

  function addProductView(name: string, filters: ProductView['filters']): ProductView {
    const view: ProductView = {
      id: productViews.value.reduce((max, v) => Math.max(max, v.id), 0) + 1,
      name,
      filters: { ...filters },
    }
    productViews.value.push(view)
    return view
  }

  function removeProductView(id: number): void {
    productViews.value = productViews.value.filter((v) => v.id !== id)
  }

  function duplicateProduct(id: number): Product | undefined {
    const source = products.value.find((p) => p.id === id)
    if (!source) return undefined
    const newId = nextProductId()
    const clone: Product = { ...source, id: newId, name: `${source.name} (Copy)`, sku: `${source.sku}-COPY` }
    // Two products never share an address.
    delete clone.handle
    delete clone.earlierHandles
    // The copy's variants get ids in its own block (src/storefront/variants.ts), and SKUs of their own as it does.
    if (source.detail) clone.detail = { ...source.detail, variantsList: numberVariants(source.detail.variantsList.map((v) => ({ ...v, id: 0, sku: v.sku && `${v.sku}-COPY` })), newId) }
    const index = products.value.findIndex((p) => p.id === id)
    products.value.splice(index + 1, 0, clone)
    return clone
  }

  /** An existing product's own form, saved by `actor`: the stock typed there is in Movements, and open counts follow the product. */
  function saveProductForm(id: number, input: ProductDraftInput, actor: string): void {
    const product = products.value.find((p) => p.id === id)
    if (product) squareStock(product, () => updateProductDraft(id, input), actor)
  }

  /**
   * What a store sells, changed in one go (Da Vinci's Publish): `next` is the store's whole list, in
   * order. A changed product is saved as its form saves it, so its stock history says who did it.
   */
  function changeStoreProducts(channelId: string, next: readonly Omit<Product, 'status'>[], actor: string): void {
    const own = products.value.filter(inChannel(channelId))
    rememberSkus(own)
    const rows = next.map((row): Product => {
      const now: Product = { ...row, status: stockStatus(row.inventory) }
      const product = own.find((p) => p.id === row.id)
      if (!product) {
        forgetStock(now)
        return now
      }
      if (JSON.stringify(product) !== JSON.stringify(now)) squareStock(product, () => Object.assign(product, now), actor)
      return product
    })
    const at = products.value.findIndex(inChannel(channelId))
    const others = products.value.filter((p) => !own.includes(p))
    const start = at < 0 ? others.length : products.value.slice(0, at).filter((p) => !own.includes(p)).length
    products.value = [...others.slice(0, start), ...rows, ...others.slice(start)]
  }

  function deleteProduct(id: number): void {
    deleteProducts([id])
  }

  function deleteProducts(ids: number[]): void {
    const remove = new Set(ids)
    rememberSkus(products.value.filter((p) => remove.has(p.id)))
    products.value = products.value.filter((p) => !remove.has(p.id))
  }

  const priceLists = ref<PriceListEntry[]>([
    { sku: 'TEE-001-BLK-M',   productName: 'Classic crew tee — Black',  cost: 12.00, prices: { 'retest-sales-notification': 39.00,  'pos-store': 39.00 } },
    { sku: 'TEE-001-WHT-M',   productName: 'Classic crew tee — White',  cost: 12.00, prices: { 'retest-sales-notification': 39.00,  'pos-store': 39.00 } },
    { sku: 'JEAN-512-DRK-32', productName: 'Slim denim — Dark, 32',     cost: 42.00, prices: { 'retest-sales-notification': 129.00, 'pos-store': 129.00 } },
    { sku: 'SNEAK-A1-WHT-10', productName: 'Court sneaker — White, 10', cost: 58.00, prices: { 'retest-sales-notification': 159.00, 'pos-store': 159.00 } },
    { sku: 'CAP-001-NVY',     productName: 'Cap — Navy',                cost: 9.00,  prices: { 'retest-sales-notification': 35.00,  'pos-store': 35.00 } },
    { sku: 'BAG-LTH-BLK',     productName: 'Leather tote — Black',      cost: 92.00, prices: { 'retest-sales-notification': 249.00, 'pos-store': 249.00 } },
    { sku: 'HOOD-101-GRY-L',  productName: 'Pullover hoodie — Grey, L', cost: 28.00, prices: { 'retest-sales-notification': 89.00,  'pos-store': 89.00 } },
    { sku: 'JACK-220-OLI-M',  productName: 'Field jacket — Olive, M',   cost: 78.00, prices: { 'retest-sales-notification': 219.00, 'pos-store': 219.00 } },
  ])

  const priceOverrides = ref<LocationPriceOverride[]>([
    { id: 'po-1', sku: 'TEE-001-BLK-M', productName: 'Classic crew tee — Black', locationId: 'loc-soho',     overridePrice: 45.00,  reason: 'Flagship pricing' },
    { id: 'po-2', sku: 'CAP-001-NVY',   productName: 'Cap — Navy',               locationId: 'loc-auckland', overridePrice: 49.00,  reason: 'NZ regional pricing' },
    { id: 'po-3', sku: 'BAG-LTH-BLK',   productName: 'Leather tote — Black',     locationId: 'loc-soho',     overridePrice: 269.00, reason: 'Flagship pricing' },
  ])

  /** Price for a SKU on a channel, falling back to the first channel price. */
  function priceFor(sku: string, channelId: string): number | undefined {
    const entry = priceLists.value.find((e) => e.sku === sku)
    if (!entry) return undefined
    return entry.prices[channelId] ?? Object.values(entry.prices)[0]
  }

  function deletePriceOverride(id: string): void {
    priceOverrides.value = priceOverrides.value.filter((o) => o.id !== id)
  }

  const initialImports: InventoryImport[] = [
    { id: 'imp-1', fileName: 'restock-2026-05-22.csv',    rowsChanged: 312, reason: 'Weekly restock',   user: 'Ava Brennan',      at: '2026-05-22T08:14:00Z', status: 'completed' },
    { id: 'imp-2', fileName: 'stocktake-bondi-may.csv',   rowsChanged: 128, reason: 'Cycle count',      user: 'Sienna Mitchell',  at: '2026-05-19T17:02:00Z', status: 'completed' },
    { id: 'imp-3', fileName: 'chadstone-adjust.csv',      rowsChanged: 44,  reason: 'Damage write-off', user: 'Marcus Lee',       at: '2026-05-15T10:38:00Z', status: 'partial' },
    { id: 'imp-4', fileName: 'supplier-feed-0512.csv',    rowsChanged: 0,   reason: 'Supplier feed',    user: 'System',           at: '2026-05-12T02:00:00Z', status: 'failed' },
  ]

  const { webOrders: webOrderStock, soldBeyond, noteOversold, saveProductForm: squareStock, adoptIds, forgetStock, ...stock } = stockLedger(products, priceLists, madeHere)
  const inventoryImports = computed<InventoryImport[]>(() => [
    ...stock.stocktakes.value.flatMap(t => (t.imports ?? []).map((file, i) => ({
      ...file, id: t.id + '-' + i, reason: 'Count sheet · ' + t.id, status: 'completed' as const, ...(t.accountId ? { accountId: t.accountId } : {}),
    }))).sort((a, b) => b.at.localeCompare(a.at)),
    ...initialImports,
  ])

  // The web orders of the last year, about eighty a day (src/business/orders.ts says what each was
  // for, what it came to and where it has got to). The first order of each day is one of the 60 the
  // app has always had: tickets, the fulfilment queue and Maropay point at those by id, so their id,
  // day, total, state and customer are as they were. The rest are placed by the shop's contacts.
  const seedNow = new Date()
  const orderDates = Array.from({ length: BUSINESS.historyDays }, (_, daysAgo) =>
    localDateKey(new Date(seedNow.getFullYear(), seedNow.getMonth(), seedNow.getDate() - daysAgo)))
  // Newest first. Today counts as a full day at any hour: a chart that falls off a cliff at its last
  // point, and totals that tick up between two pages, read as faults in a demo.
  const webFacts = [...webOrderFacts()].sort((a, b) => a.daysAgo - b.daysAgo || b.minute - a.minute || b.id - a.id)
  /** One of these, made again under the same id on every load. An order made later has a higher id. */
  const lastSampleId = webFacts.reduce((max, { id }) => Math.max(max, id), 0)
  const isSampleOrder = (order: Order): boolean => order.id <= lastSampleId

  // The generated web orders, then the registers' sales, then the Vitaheal (demo) subscribers' first
  // orders and renewals that its seed keeps (vitahealSubscriptionOrders), so both subscription kinds show.
  const registerSlot = slotAt('mp.commerce.register.v1', browserStorage(), isRegisterBooks)
  const registerBooks = ref<RegisterBooks>(registerSlot.load() ?? {})
  const orders = ref<Order[]>(webFacts.map((fact): Order => {
    // An anchor's details cycle by its day, as they always have; a generated order's by its id.
    const i = fact.anchor ? fact.daysAgo : fact.id
    const buyer = fact.customer === null ? null : contactFact(fact.customer)
    // One of the 60 original orders is by one of the shop's first 30 contacts, in turn.
    const [shopperFirst, shopperLast] = FIRST_SHOPPERS[i % FIRST_SHOPPERS.length]!
    const fName = buyer?.firstName ?? shopperFirst
    const lName = buyer?.lastName ?? shopperLast
    const customerName = `${fName} ${lName}`
    const itemCount = fact.lines.reduce((sum, line) => sum + line.qty, 0)
    const shipping = fact.shipping.toFixed(2)
    const total = fact.total.toFixed(2)
    const subtotal = fact.subtotal.toFixed(2)
    const salesChannel = webChannelFor(i, fact.lines)
    const status: string = fact.status
    const fulfillmentStatus: string = fact.fulfilment
    const trackingNum = `1Z${String(900000000 + i * 7919)}`
    const city = buyer?.location ?? cities[i % cities.length]!
    const date = orderDates[fact.daysAgo]!
    const shipped = fulfillmentStatus === 'Shipped'
    const paymentStatus = status === 'Refunded' ? 'Refunded' : status === 'Cancelled' ? 'Voided' : 'Paid'
    // Map queue state onto the detail step indicator
    const fulfillmentStage: FulfillmentStage = shipped ? 'Shipped'
      : fulfillmentStatus === 'Ready For Fulfillment' ? 'Carrier'
      : fulfillmentStatus === 'Not Ready' ? 'Picked' : 'Pack'

    const timeline: OrderTimelineEvent[] = [
      { id: 1, kind: 'event', text: `Order placed via ${salesChannel}`, date },
    ]
    if (paymentStatus === 'Paid') timeline.push({ id: 2, kind: 'event', text: `Payment of ${formatMoneyParts(fact.total).formatted} captured (${paymentMethods[i % paymentMethods.length]})`, date })
    if (shipped) timeline.push({ id: 3, kind: 'event', text: `Shipped via ${['UPS', 'FedEx', 'USPS', 'DHL'][i % 4]} — tracking ${trackingNum}`, date })
    if (status === 'Cancelled') timeline.push({ id: 4, kind: 'event', text: 'Order cancelled', date })
    const identity = channelIdentity(salesChannel)
    const refundDay = orderDates[Math.max(0, fact.daysAgo - REFUNDED_AFTER_DAYS)]!
    const said = status === 'Refunded' ? webRefundSaid(fact.id, salesChannel, identity.channelType === 'marketplace', shipped || fulfillmentStatus === 'Return Requested') : null
    if (said) timeline.push({ id: 5, kind: 'event', text: `Refund of ${formatMoneyParts(fact.total).formatted} issued — ${said.reason}`, date: refundDay })

    return {
      id: fact.id,
      orderNumber: fact.number,
      customer: { name: customerName, email: buyer?.email ?? `${fName.toLowerCase()}.${lName.toLowerCase()}@email.com`, avatar: `${fName[0]}${lName[0]}` },
      city,
      itemCount,
      subtotal,
      shipping,
      total,
      status,
      fulfillmentStatus,
      paymentStatus,
      // One still marked Return Requested is on its way back, so nobody has put it anywhere yet.
      ...(said ? { refunds: [{ at: refundDay, amount: total, reason: said.reason, by: said.by, units: fact.lines.map((line) => line.qty), ...(fulfillmentStatus === 'Return Requested' ? {} : { restocked: said.restocked }) }] } : {}),
      paymentMethod: paymentMethods[i % paymentMethods.length]!,
      paymentReference: `pay_${String(910000 + i * 731)}`,
      paymentCapturedAt: paymentStatus === 'Paid' || paymentStatus === 'Refunded' ? date : null,
      trackingNumber: shipped ? trackingNum : null,
      courier: shipped ? ['UPS', 'FedEx', 'USPS', 'DHL'][i % 4]! : null,
      date,
      lineItems: fact.lines.map((line): OrderLineItem => ({
        product: CATALOGUE[line.product]!.name,
        sku: skuAt(line.product),
        qty: line.qty,
        price: line.price.toFixed(2),
        status: shipped ? 'Shipped' : status === 'Cancelled' ? 'Cancelled' : 'Processing',
        coupon: null,
        discountPct: 0,
      })),
      notes: i % (fact.anchor ? 7 : 23) === 0 ? 'Customer requested gift wrapping.' : null,
      tags: pickOrderTags(i),
      salesChannel,
      currency: 'USD',
      region: city.split(', ')[1] ?? '—',
      country: 'United States',
      phone: buyer?.phone ?? `+1 (${200 + (i * 13) % 700}) 555-${String(1000 + i * 41).slice(-4)}`,
      shippingAddress: buildAddress(customerName, city, i),
      billingAddress: buildAddress(customerName, city, i + 3),
      fulfillmentStage,
      fulfilledFromLocation: WAREHOUSE_LOCATIONS[i % WAREHOUSE_LOCATIONS.length]!,
      timeline,
      ...identity,
    }
  }).concat(registerOrders(), vitahealSubscriptionOrders(localDateKey(new Date(seedNow)))))

  const trade = useTradeAccountsStore()
  function seedTradeOrders(channelId: string): void {
    const samples = historyFor(channelId, localDateKey(new Date()))?.tradeOrders ?? []
    if (!samples.length) return
    const ids = new Set(samples.map(order => order.id))
    orders.value = orders.value.filter(order => !ids.has(order.id)).concat(samples)
  }
  for (const blueprint of DEMO_STORES) seedTradeOrders(blueprint.homeChannel.id)

  watch(() => trade.invoices, invoices => {
    for (const invoice of invoices) {
      const order = orders.value.find(o => o.id === invoice.orderId && o.channelId === invoice.channelId)
      // A refund since then says more than the invoice does.
      if (!order || order.paymentId || order.refunded) continue
      order.paymentStatus = invoice.receipt ? 'Paid' : 'Pending'
      order.paymentCapturedAt = invoice.receipt?.date ?? null
      order.date = invoice.issued
    }
  }, { immediate: true, deep: true })

  // Service desk customers (useTickets seed) own a few of the generated web
  // orders, so a ticket's Customer orders panel opens real orders. Only the
  // customer changes — totals, dates and statuses stay, so Sales and the
  // dashboards (which sum these orders) are untouched.
  for (const { index, name, email } of SERVICE_DESK_CUSTOMERS) {
    // The anchor of `index` days ago has id index + 1.
    const order = orders.value.find((o) => o.id === index + 1)
    if (!order) continue
    const [first = '', last = ''] = name.split(' ')
    order.customer = { name, email, avatar: `${first[0] ?? ''}${last[0] ?? ''}` }
    order.shippingAddress = { ...order.shippingAddress, name }
    order.billingAddress = { ...order.billingAddress, name }
  }

  /** A shopper's orders, newest first — what a support ticket's Orders panel lists. */
  function ordersForCustomer(email: string): Order[] {
    const key = email.trim().toLowerCase()
    if (!key) return []
    return orders.value
      .filter((o) => o.customer.email.toLowerCase() === key)
      .sort((a, b) => b.date.localeCompare(a.date) || (b.placedAt ?? '').localeCompare(a.placedAt ?? '') || b.id - a.id)
  }

  // ── Order actions (mock-persistent) ──────────────────────────────
  function getOrderById(id: number): Order | undefined {
    return orders.value.find((o) => o.id === id)
  }

  /** Orders taken at a register — the retail transactions log. The sample sales are not those of an account someone signed up for. */
  const posOrders = computed(() => {
    const own = !!madeHere().accountId
    return orders.value.filter((o) => o.channelType === 'offline_store' && (!own || isKeptSale(o)))
  })

  // ── The registers' book ──────────────────────────────────────────
  // What is done at the registers here is kept per account, as the stock ledger keeps the stock it
  // moves: the sales rung up, and what was done to a sample sale. The sample sales themselves are made
  // again on every start.

  function registerBook(): RegisterBook {
    return registerBooks.value[useAccountsStore().activeId] ?? { sales: [], changes: {} }
  }
  function setRegisterBook(book: RegisterBook): void {
    registerBooks.value = { ...registerBooks.value, [useAccountsStore().activeId]: book }
  }

  /** The account's register sales, newest first: the sample ones as they were left, and the ones rung up here. */
  function registerOrders(): Order[] {
    const book = registerBook()
    const samples = buildPosOrders()
    for (const order of samples) {
      const change = book.changes[order.id]
      if (change) applyChange(order, change)
    }
    return [...book.sales.map((sale) => copyOf(sale.order)), ...samples].sort(newestFirst)
  }

  /** Another account, or another tab's sale: the register sales in place of the ones on show. */
  function showRegister(): void {
    const at = orders.value.findIndex((order) => order.pos && !isKeptSale(order))
    const others = orders.value.filter((order) => !order.pos)
    const before = orders.value.slice(0, Math.max(0, at)).filter((order) => !order.pos).length
    orders.value = [...others.slice(0, before), ...registerOrders(), ...others.slice(before)]
  }
  watch(() => useAccountsStore().activeId, showRegister)
  keepInBrowser(registerSlot, () => registerBooks.value, (saved) => {
    registerBooks.value = saved ?? {}
    showRegister()
  })

  /** Keeps a register sale the way it is now. */
  function keepRegisterSale(order: Order): void {
    const book = registerBook()
    setRegisterBook(isKeptSale(order)
      ? { ...book, sales: book.sales.map((sale) => (sale.order.id === order.id ? { ...sale, order: copyOf(order) } : sale)) }
      : { ...book, changes: { ...book.changes, [order.id]: changeOf(order) } })
  }

  /** Record a sale rung up at a register: what it came to, how it was paid, and the stock it took. */
  function addPosOrder(payload: {
    locationId: string
    registerId: string
    registerName?: string
    staffId: string
    /** The loyalty member on the sale. */
    customer?: { id: number; name: string; email: string }
    /** What was paid. */
    total: number
    tender: TenderType
    itemCount: number
    /** `discountPct` is everything that came off the line, its part of a whole-sale discount included. */
    lines?: Array<{ sku: string; name: string; qty: number; price: number; discountPct?: number; coupon?: string }>
    totals?: RegisterTotals
    tenders?: OrderTender[]
  }): Order {
    const made = Object.values(registerBooks.value).flatMap((book) => book.sales)
    const nextId = made.reduce((max, sale) => Math.max(max, sale.order.id), REGISTER_SALE_ID_BASE - 1) + 1
    const receipt = nextReceipt(NEWEST_SAMPLE_RECEIPT, registerBooks.value, stock.stockHistory.value.map((entry) => entry.reference))
    const name = payload.customer?.name ?? 'Walk-in customer'
    const initials = name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase()
    const rungAt = new Date()
    const date = localDateKey(rungAt)
    const store = storeFacts(payload.locationId)
    const money = (amount: number): string => formatMoneyParts(amount, store.currency).formatted
    const totals: RegisterTotals = payload.totals
      ?? { subtotal: payload.total, discounts: [], discountTotal: 0, taxMode: 'inclusive', taxes: [], total: payload.total, rounding: 0 }
    const tenders = payload.tenders ?? [{ type: payload.tender, amount: payload.total }]

    const order: Order = {
      id: nextId,
      orderNumber: `POS-${receipt}`,
      customer: { name, email: payload.customer?.email || '—', avatar: initials },
      city: '—',
      itemCount: payload.itemCount,
      // The goods, with every discount off, any surcharge on and the tax out.
      subtotal: (totals.total + (totals.surcharge ?? 0) - taxIn(totals)).toFixed(2),
      shipping: '0.00',
      total: payload.total.toFixed(2),
      status: 'Completed',
      fulfillmentStatus: 'Shipped',
      paymentStatus: 'Paid',
      paymentMethod: paidWith(tenders),
      paymentReference: `pos_${Date.now()}`,
      paymentCapturedAt: date,
      trackingNumber: null,
      courier: null,
      date,
      lineItems: (payload.lines ?? []).map((l): OrderLineItem => ({
        product: l.name,
        sku: l.sku,
        qty: l.qty,
        price: l.price.toFixed(2),
        status: 'Shipped',
        coupon: l.coupon ?? null,
        discountPct: l.discountPct ?? 0,
      })),
      notes: null,
      tags: [],
      salesChannel: 'POS',
      currency: store.currency,
      region: '—',
      country: '—',
      phone: '—',
      shippingAddress: inStoreAddress(name),
      billingAddress: inStoreAddress(name),
      fulfillmentStage: 'Shipped',
      fulfilledFromLocation: store.name,
      timeline: [
        { id: 1, kind: 'event', text: `Sold in store — ${[store.name, payload.registerName].filter(Boolean).join(', ')}`, date },
        ...tenders.map((tender, i): OrderTimelineEvent => ({ id: i + 2, kind: 'event', text: `Payment of ${money(tender.amount + (tender.tip ?? 0))} taken (${TENDER_LABELS[tender.type]})${tender.tip ? `, ${money(tender.tip)} of it a tip` : ''}`, date })),
      ],
      channelType: 'offline_store',
      channelId: 'pos-store',
      ...madeHere(),
      pos: {
        rungAt: rungAt.toISOString(),
        locationId: payload.locationId,
        registerId: payload.registerId,
        staffId: payload.staffId,
        origin: 'in_store',
        hasReceipt: true,
        totals,
        locationName: store.name,
        ...(payload.registerName ? { registerName: payload.registerName } : {}),
        ...(payload.customer ? { customerId: payload.customer.id } : {}),
      },
      tenders,
    }
    // Only units actually taken from this store are put back by a void: oversold ones never left it.
    const taken: Record<string, number> = {}
    for (const line of order.lineItems) {
      const id = 'pos-' + line.sku
      const available = stock.inventoryById.value.get(id)?.stockByLocation[payload.locationId] ?? 0
      const units = Math.min(available, line.qty)
      if (units < line.qty) soldBeyond(id, payload.locationId)
      if (units > 0 && stock.adjustStock(id, available - units, payload.locationId, payload.staffId, 'Register sale', order.orderNumber)) {
        taken[id] = (taken[id] ?? 0) + units
      }
      if (units < line.qty) noteOversold(id, line.qty - units, payload.locationId, payload.staffId, order.orderNumber)
    }
    orders.value.unshift(order)
    const book = registerBook()
    setRegisterBook({ ...book, sales: [{ order: copyOf(order), taken }, ...book.sales] })
    return order
  }

  /**
   * Gives back part or all of a register sale, at the till or from its order page, so both leave it the
   * same: the money, the member's points, and the items that came back (`units` of each line, put into
   * stock at `restockAt`). Without an amount, all that is left. Any rest can be refunded later.
   */
  function refundPosOrder(id: number, refund: { amount?: number; units?: readonly number[]; locationId?: string; restockAt?: string; staffId?: string; staffName?: string; reason?: string; fromOrder?: boolean } = {}): { ok: true } | { ok: false; message: string } {
    const order = getOrderById(id)
    if (!order?.pos) return { ok: false, message: 'This sale is no longer here.' }
    const amount = refund.amount ?? leftToRefund(order)
    const next = afterRefund(order, amount)
    if (!next) return { ok: false, message: refundState(order).reason || 'That’s more than is left to refund on this sale.' }
    const money = (part: number): string => formatMoneyParts(part, order.currency).formatted
    const goes = refundGoes(order, amount, money)
    if (order.pos.customerId) useContactsStore().takeBackLoyalty(order.pos.customerId, amount, pointsBack(parseFloat(order.total), amountRefunded(order), amount))
    Object.assign(order, next)
    // A register sale with all its money given back is no longer a sale.
    if (next.paymentStatus === 'Refunded') {
      order.status = 'Refunded'
      order.total = (-Math.abs(parseFloat(order.total))).toFixed(2)
    }
    const came: string[] = []
    const units = order.lineItems.map((line, i) => Math.max(0, Math.min(refund.units?.[i] ?? 0, unitsLeft(line))))
    keepRefund(order, {
      amount,
      reason: refund.reason,
      by: refund.fromOrder ? useRbacStore().currentUser?.name : refund.staffId,
      locationId: refund.locationId,
      ...(units.some(Boolean) ? { units, restocked: !!refund.restockAt } : {}),
    })
    order.lineItems.forEach((line, i) => {
      const back = units[i]!
      if (!back) return
      line.returned = (line.returned ?? 0) + back
      came.push(`${back} × ${line.product}`)
      const held = refund.restockAt ? stock.inventoryById.value.get('pos-' + line.sku)?.stockByLocation[refund.restockAt] : undefined
      if (held !== undefined) stock.adjustStock('pos-' + line.sku, held + back, refund.restockAt!, refund.staffId ?? order.pos!.staffId, 'Register return', order.orderNumber)
    })
    logOrderEvent(order, [
      `Refund of ${money(amount)} issued${refund.fromOrder ? '' : ' at the register'}${refund.staffName ? ` by ${refund.staffName}` : ''}${goes ? `: ${goes}` : ''}${refund.reason ? ` — ${refund.reason}` : ''}`,
      came.length ? `. Brought back: ${came.join(', ')}${refund.restockAt ? `, into stock at ${storeFacts(refund.restockAt).name}` : ', not put back in stock'}` : '',
    ].join(''))
    keepRegisterSale(order)
    return { ok: true }
  }

  /** Adds a refund to its order's list, for the Refunds report. */
  function keepRefund(order: Order, { amount, ...refund }: Omit<OrderRefund, 'at' | 'amount'> & { amount: number }): void {
    const said = Object.fromEntries(Object.entries(refund).filter(([, value]) => value !== undefined && value !== ''))
    order.refunds = [...(order.refunds ?? []), { at: new Date().toISOString(), amount: amount.toFixed(2), ...said }]
  }

  function voidPosOrder(id: number): void {
    const order = getOrderById(id)
    if (!order?.pos || order.status === 'Cancelled' || order.status === 'Refunded' || order.paymentStatus === 'Refunded' || order.paymentStatus === 'Partially Refunded') return
    const { locationId, staffId, customerId } = order.pos
    const total = parseFloat(order.total)
    if (customerId) useContactsStore().takeBackLoyalty(customerId, total, pointsBack(total, 0, total))
    const taken = registerBook().sales.find((sale) => sale.order.id === id)?.taken ?? {}
    for (const [sku, qty] of Object.entries(taken)) {
      const current = stock.inventoryById.value.get(sku)?.stockByLocation[locationId] ?? 0
      stock.adjustStock(sku, current + qty, locationId, staffId, 'Register void', order.orderNumber)
    }
    order.status = 'Cancelled'
    order.paymentStatus = 'Voided'
    order.fulfillmentStatus = 'Cancelled'
    order.lineItems.forEach(line => { line.status = 'Cancelled' })
    order.total = '0.00'
    logOrderEvent(order, 'Sale voided at the register')
    keepRegisterSale(order)
  }

  function logOrderEvent(order: Order, text: string, kind: 'note' | 'event' = 'event'): OrderEntry {
    const nextId = order.timeline.reduce((max, e) => Math.max(max, e.id), 0) + 1
    const at = new Date().toISOString()
    order.timeline.push({ id: nextId, kind, text, date: localDateKey(new Date(at)), at })
    return { kind, text, at }
  }

  // ── What the merchant changed on a store order ───────────────────
  // A store order is rebuilt from its checkout on every start, so its cancellation, addresses, tags and
  // notes are kept in the browser, beside its fulfillment's progress and under the same key.
  const editsSlot = slotAt('mp.commerce.orders.v1', browserStorage(), isOrderEditsMap)
  const editsByOrder = ref<Record<string, OrderEdits>>(editsSlot.load() ?? {})

  /** Keeps a change to a store order or a register sale. Any other order is made again from its seed, and keeps nothing. */
  function keepEdit(order: Order, change: Omit<Partial<OrderEdits>, 'entries'>, entry?: OrderEntry): void {
    if (order.pos) {
      keepRegisterSale(order)
      return
    }
    const key = fulfillments.value.find((f) => f.orderId === order.id)?.savedAs
    if (key) editsByOrder.value = { ...editsByOrder.value, [key]: withEdit(editsByOrder.value[key], change, entry) }
  }

  /** Puts the kept changes of a store order back on it. */
  function showEdits(order: Order, edits: OrderEdits | undefined): void {
    if (!edits) return
    if (edits.shippingAddress) order.shippingAddress = { ...edits.shippingAddress }
    if (edits.billingAddress) order.billingAddress = { ...edits.billingAddress }
    if (edits.tags) order.tags = [...edits.tags]
    if (edits.released) {
      order.released = edits.released
      if (order.status === 'On Hold') order.status = 'Processing'
    }
    if (edits.cancelled) showCancelled(order)
    order.timeline = withEntries(order.timeline, edits.entries)
  }

  function showCancelled(order: Order): void {
    order.status = 'Cancelled'
    order.fulfillmentStatus = 'Cancelled'
    order.lineItems.forEach((li) => { li.status = 'Cancelled' })
  }

  /** Its row in the fulfillment queue says what the order says. */
  function syncQueue(order: Order): void {
    for (const item of fulfillments.value) {
      if (item.orderId === order.id) Object.assign(item, { orderStatus: orderStatusOf(order), paymentStatus: order.paymentStatus })
    }
  }

  keepInBrowser(editsSlot, () => editsByOrder.value, (saved) => {
    // Another tab changed a store order (the admin, beside an open storefront): follow it.
    editsByOrder.value = saved ?? {}
    for (const item of fulfillments.value) {
      const order = item.savedAs ? getOrderById(item.orderId) : undefined
      if (!order) continue
      showEdits(order, editsByOrder.value[item.savedAs!])
      syncQueue(order)
    }
  })

  /** Append an internal note to the order timeline. */
  function addOrderNote(id: number, text: string): void {
    const order = getOrderById(id)
    if (order && text.trim()) keepEdit(order, {}, logOrderEvent(order, text.trim(), 'note'))
  }

  function setOrderTags(id: number, tags: string[]): void {
    const order = getOrderById(id)
    if (!order) return
    order.tags = [...tags]
    keepEdit(order, { tags: [...tags] })
  }

  function updateOrderAddress(id: number, which: 'shipping' | 'billing', address: OrderAddress): void {
    const order = getOrderById(id)
    if (!order) return
    const change = which === 'shipping' ? { shippingAddress: { ...address } } : { billingAddress: { ...address } }
    Object.assign(order, change)
    keepEdit(order, change, logOrderEvent(order, `${which === 'shipping' ? 'Shipping' : 'Billing'} address updated`))
  }

  // ── Cancel, refund, fulfill ──────────────────────────────────────
  // What can still be done to an order is a rule in src/commerce/orderRules.ts. Each action returns
  // what it really did, so a message never counts an order it left alone.

  const fulfillmentByOrder = computed(() => new Map(fulfillments.value.map((f) => [f.orderId, f])))
  /** What an order shows of its fulfillment: the fulfillment's own status, where it has one. */
  const shownFulfillmentOf = (order: Order): ShownFulfillment => shownFulfillment(order, fulfillmentByOrder.value.get(order.id))
  const cancelStateOf = (order: Order): ActionState => cancelState({ ...order, fulfillmentStatus: shownFulfillmentOf(order).status })
  const fulfillStateOf = (order: Order): ActionState => fulfillState({ ...order, fulfillmentStatus: shownFulfillmentOf(order).status })
  // Asked of every order at once (38,000 of them), so it reads four fields rather than copying each order.
  const isToSend = (order: Order): boolean => stillToSend({ status: order.status, paymentStatus: order.paymentStatus, pos: order.pos, fulfillmentStatus: shownFulfillmentOf(order).status })

  /** Cancels an order that has not shipped: the units a store order took go back into stock. An unpaid invoice for it is voided, which frees the company's credit. False when it cannot be cancelled. */
  function cancelOrder(id: number): boolean {
    const order = getOrderById(id)
    if (!order || !cancelStateOf(order).allowed) return false
    if (order.pos) {
      voidPosOrder(id)
      return true
    }
    showCancelled(order)
    syncQueue(order)
    const entry = logOrderEvent(order, 'Order cancelled')
    order.cancelledAt = entry.at
    keepEdit(order, { cancelled: true }, entry)
    const savedAs = fulfillmentByOrder.value.get(id)?.savedAs
    if (savedAs) webOrderStock.putBack(savedAs, order.orderNumber, useRbacStore().currentUser?.name ?? 'Merchant')
    const invoice = trade.invoiceFor(order.channelId, id)
    if (invoice && isUnpaid(invoice)) {
      void useMaropayStore().voidInvoice(invoice).then((voided) => {
        const cancelled = getOrderById(id)
        if (voided && cancelled) keepEdit(cancelled, {}, logOrderEvent(cancelled, `Invoice ${invoice.number} voided`))
      })
    }
    return true
  }

  /** Lets an order over its company's credit go: it can be packed. */
  function releaseOrder(id: number): boolean {
    const order = getOrderById(id)
    if (!order?.overCredit || order.released || order.status !== 'On Hold') return false
    const by = useUserProfile().displayName
    order.status = 'Processing'
    const entry = logOrderEvent(order, `${by} let it go, over the company’s credit`)
    order.released = { by, at: entry.at }
    const item = fulfillmentByOrder.value.get(id)
    if (item) showOnOrder(order, progressOf(item))
    keepEdit(order, { released: order.released }, entry)
    syncQueue(order)
    return true
  }

  /** The ids of the orders it cancelled. */
  function cancelOrders(ids: number[]): number[] {
    return ids.filter(cancelOrder)
  }

  /** Gives back part or all of what an order was paid. What is left can be refunded later. */
  function refundOrder(id: number, amount: string, reason: string): { ok: true } | { ok: false; message: string } {
    const order = getOrderById(id)
    if (!order) return { ok: false, message: 'This order no longer exists.' }
    // Maropay owns tracked payments and routes the refund to the provider that took the payment.
    if (order.paymentId) {
      const result = useMaropayStore().refundLinkedOrder(order.id, amount, reason)
      if (!result.ok) return { ok: false, message: result.error.message }
      const { refund } = result.value
      return refund.status === 'failed' ? { ok: false, message: refund.failureReason ?? 'The refund didn’t go through.' } : { ok: true }
    }
    if (order.pos) return refundPosOrder(id, { amount: Number(amount), reason, fromOrder: true })
    const next = afterRefund(order, amount)
    if (!next) return { ok: false, message: refundState(order).reason || 'That’s more than is left to refund on this order.' }
    Object.assign(order, next)
    keepRefund(order, { amount: Number(amount), reason, by: useRbacStore().currentUser?.name })
    syncQueue(order)
    logOrderEvent(order, `Refund of ${formatMoneyParts(Number(amount), order.currency).formatted} ${refundedByHand(order) ? 'recorded, to be sent by hand' : 'issued'}${reason ? ` — ${reason}` : ''}`)
    return { ok: true }
  }

  // ── Maropay seam ─────────────────────────────────────────────────
  // Maropay owns payment records; an order only carries their summary. The
  // first time Maropay touches a seeded order its own payment fields are kept,
  // so a scenario reset hands the order back exactly as seeded.
  const paymentOriginals = new Map<number, Pick<Order, 'paymentStatus' | 'refunded' | 'refunds' | 'paymentMethod' | 'paymentCapturedAt'>>()
  const maropayTimelineIds = new Map<number, Set<number>>()
  const checkoutOrderIds = new Set<number>()

  function applyPaymentSummary(orderId: number, summary: OrderPaymentSummary): void {
    const order = getOrderById(orderId)
    if (!order) return
    if (!checkoutOrderIds.has(orderId) && !paymentOriginals.has(orderId)) {
      paymentOriginals.set(orderId, { paymentStatus: order.paymentStatus, refunded: order.refunded, refunds: order.refunds, paymentMethod: order.paymentMethod, paymentCapturedAt: order.paymentCapturedAt })
    }
    order.paymentProvider = summary.provider
    order.paymentId = summary.paymentId
    order.paymentStatus = summary.paymentStatus
    order.refunded = summary.refunded
    order.refunds = summary.refunds ?? (summary.refunded ? paymentOriginals.get(orderId)?.refunds : undefined)
    if (summary.paymentMethod !== undefined) order.paymentMethod = summary.paymentMethod
    if (summary.paymentCapturedAt !== undefined) order.paymentCapturedAt = summary.paymentCapturedAt
    syncQueue(order)
    if (summary.timelineText) {
      logOrderEvent(order, summary.timelineText)
      const ids = maropayTimelineIds.get(orderId) ?? new Set<number>()
      ids.add(order.timeline[order.timeline.length - 1]!.id)
      maropayTimelineIds.set(orderId, ids)
    }
    if (summary.refundLines?.length) {
      const before = new Set(order.timeline.map((e) => e.id))
      order.timeline = withEntries(order.timeline, summary.refundLines)
      const added = order.timeline.filter((e) => !before.has(e.id)).map((e) => e.id)
      maropayTimelineIds.set(orderId, new Set([...(maropayTimelineIds.get(orderId) ?? []), ...added]))
    }
  }

  /** Hands an order back from Maropay: seeded orders get their own payment fields back, checkout orders go away. */
  function clearPaymentSummary(orderId: number): void {
    if (checkoutOrderIds.has(orderId)) {
      orders.value = orders.value.filter((o) => o.id !== orderId)
      fulfillments.value = fulfillments.value.filter((f) => f.orderId !== orderId)
      fulfillmentTimelineIds.delete(orderId)
      checkoutOrderIds.delete(orderId)
      useContactsStore().forgetStoreOrder(orderId)
      return
    }
    const order = getOrderById(orderId)
    const original = paymentOriginals.get(orderId)
    if (!order || !original) return
    delete order.paymentProvider
    delete order.paymentId
    Object.assign(order, original)
    const added = maropayTimelineIds.get(orderId)
    if (added) order.timeline = order.timeline.filter((e) => !added.has(e.id))
    syncQueue(order)
    paymentOriginals.delete(orderId)
    maropayTimelineIds.delete(orderId)
  }

  /**
   * Where a store's own product is stocked, by one of its SKUs (within the line's
   * product when it names one, since a SKU can repeat across stores): an order for
   * it ships from there. Products of the shared catalogue have no answer: an order
   * placed now ships from where the stock ledger has them, and one from before that
   * keeps the location picked by order number.
   */
  function stockedAt(line: OrderLineItem | undefined): string | undefined {
    if (!line) return undefined
    const variant = products.value
      .filter((p) => p.channelIds?.length && (line.productId === undefined || p.id === line.productId))
      .flatMap((p) => p.detail?.variantsList ?? [])
      .find((v) => v.sku === line.sku)
    // The first location that has the whole line, else the first that has any of it.
    const stock = Object.entries(variant?.stock ?? {})
    return (stock.find(([, units]) => units >= packedLine(line).qty) ?? stock.find(([, units]) => units > 0) ?? stock[0])?.[0]
  }

  /**
   * Where an order's units, or one of its lines', were picked: every location stock was taken from
   * ("Main Warehouse and Oxford Warehouse"), or the one it leaves from when nothing was taken there.
   */
  function pickedFrom(order: Order, line?: OrderLineItem): string {
    const key = `${useAccountsStore().activeId}:${order.id}`
    const from = order.fulfilledFromLocation
    if (!webOrderStock.takenAt(key).includes(from)) return from
    return joinList(webOrderStock.takenAt(key, order.lineItems.length > 1 ? line : undefined)) || from
  }

  /** Idempotent by id, so Maropay can rebuild its checkout orders after a reload. */
  function createCheckoutOrder(input: CheckoutOrderInput): Order {
    const existing = getOrderById(input.id)
    if (existing) return existing
    // The address typed at checkout; an order without one (kept from an earlier version) gets a made-up one, as seeded orders do.
    const typed = input.customer.address
    const city = typed ? [typed.city, typed.region].filter(Boolean).join(', ') || '—' : cities[input.id % cities.length]!
    const address: OrderAddress = typed ? { name: input.customer.name, ...typed } : buildAddress(input.customer.name, city, input.id)
    const nameParts = input.customer.name.trim().split(/\s+/)
    const subscribed = input.lineItems.filter((li): li is typeof li & { plan: LinePlan } => !!li.plan)
    const discounted = input.lineItems.find((li) => li.coupon && li.discountPct)
    // A line bought with a campaign's code keeps the code and what it took off.
    const lineItems = input.lineItems.map((li): OrderLineItem => ({ ...li, status: 'Processing', coupon: li.coupon ?? null, discountPct: li.discountPct ?? 0 }))
    const order: Order = {
      id: input.id,
      orderNumber: input.orderNumber,
      customer: { name: input.customer.name, email: input.customer.email, avatar: `${nameParts[0]?.[0] ?? '?'}${nameParts[1]?.[0] ?? ''}` },
      city,
      itemCount: input.lineItems.reduce((n, li) => n + packedLine(li).qty, 0),
      subtotal: (parseFloat(input.total) - parseFloat(input.shipping) - (input.tax?.included ? 0 : parseFloat(input.tax?.amount ?? '0'))).toFixed(2),
      shipping: input.shipping,
      total: input.total,
      status: 'Processing',
      fulfillmentStatus: 'Not Ready',
      paymentStatus: input.payment.paymentStatus,
      ...(input.payment.refunded ? { refunded: input.payment.refunded } : {}),
      ...(input.payment.refunds ? { refunds: input.payment.refunds } : {}),
      paymentMethod: input.payment.paymentMethod ?? '—',
      paymentReference: input.payment.paymentId,
      paymentCapturedAt: input.payment.paymentCapturedAt ?? null,
      paymentProvider: input.payment.provider,
      paymentId: input.payment.paymentId,
      trackingNumber: null,
      courier: null,
      date: input.date,
      ...(input.placedAt ? { placedAt: input.placedAt } : {}),
      lineItems,
      notes: input.notes ?? null,
      // A line bought on a plan makes it a subscription order, findable by its tag; a renewal says so too.
      ...(input.trade && input.companyId ? { companyId: input.companyId } : {}),
      // An approved trade buyer's order is findable by its tag too.
      tags: [...(subscribed.length ? ['Subscription', ...(input.renewalOf ? ['Renewal'] : [])] : []), ...(input.trade ? [TRADE_ORDER_TAG] : [])],
      salesChannel: input.salesChannel ?? 'Online Store',
      currency: input.currency,
      region: address.region || '—',
      country: address.country,
      phone: '—',
      shippingAddress: address,
      // A trade buyer's invoice goes to their own billing address, not wherever this order ships.
      billingAddress: input.customer.billingAddress ? { name: input.customer.name, ...input.customer.billingAddress } : { ...address },
      fulfillmentStage: 'Picked',
      // A Swedish store's order leaves the account's Stockholm warehouse; the rest ship from where the product is stocked.
      // An order saved before the warehouse had one spelling takes the one it has now.
      fulfilledFromLocation: input.shipsFrom?.replace('Oxford warehouse', 'Oxford Warehouse') ?? shipsFrom(input.currency, stockedAt(lineItems[0]) ?? (input.placing && lineItems[0] ? webOrderStock.stockedIn(lineItems[0]) : undefined), usualWarehouse(input.id)),
      timeline: [
        ...input.timeline,
        ...(discounted ? [{ text: `Discount code ${discounted.coupon} applied: ${discounted.discountPct}% off`, date: input.date }] : []),
        // The first order records what was agreed. A renewal's own line is already in `input.timeline`.
        ...(input.renewalOf ? [] : subscribed).map((li) => ({
          text: `Subscription started: ${li.product}, ${li.plan.name} (${deliveryText(li)}). Payment method saved; next charge ${calendarDay(nextChargeDate(input.date, li.plan))}`,
          date: input.date,
        })),
      ].map((e, i): OrderTimelineEvent => ({ id: i + 1, kind: 'event', ...e })),
      channelType: 'web_store',
      channelId: input.channelId,
      ...madeHere(),
      ...(input.poNumber ? { poNumber: input.poNumber } : {}),
      ...(input.placedBy ? { placedBy: input.placedBy } : {}),
      ...(input.tax ? { tax: input.tax } : {}),
      ...(input.own ? { own: input.own } : {}),
      ...(input.overCredit ? { overCredit: input.overCredit } : {}),
    }
    const savedAs = `${useAccountsStore().activeId}:${order.id}`
    if (input.overCredit && !editsByOrder.value[savedAs]?.released) order.status = 'On Hold'
    orders.value.unshift(order)
    checkoutOrderIds.add(order.id)
    useContactsStore().recordStoreOrder(order, input.customer.newsletter === true)
    // The system creates the order's fulfillment. What the merchant has done to it since is kept in the browser.
    if (input.placing) webOrderStock.take(savedAs, order)
    const progress = progressByOrder.value[savedAs] ?? startProgress(pickedFrom(order), input.date)
    // It goes by the order's own number (order #20001 is fulfillment FF-20001), which no seeded fulfillment has.
    const queueId = Number(input.orderNumber.replace(/\D/g, '')) || order.id
    // The order takes the progress first, so the queue row is made from the order as it now stands (Completed, once delivered).
    const placed = getOrderById(order.id)!
    showOnOrder(placed, progress)
    showEdits(placed, editsByOrder.value[savedAs])
    // A payment that came later goes where it happened, among the steps.
    placed.timeline = withEntries(placed.timeline, [])
    // Store orders lead the queue, the newest first, in whatever order they are rebuilt after a reload.
    const before = fulfillments.value.findIndex((f) => !f.savedAs || f.id < queueId)
    fulfillments.value.splice(before < 0 ? fulfillments.value.length : before, 0, queueItem(queueId, placed, placed.fulfilledFromLocation, input.date, progress, savedAs))
    return order
  }

  /** How an order stood before it was marked shipped, so that it can be taken back that day. */
  interface BeforeShipping {
    progress?: FulfillmentProgress
    order: Pick<Order, 'fulfillmentStatus' | 'fulfillmentStage' | 'trackingNumber' | 'courier' | 'shippedAt'>
    lines: Order['lineItems'][number]['status'][]
    /** Its status, and what shipping made of it: put back only when nothing else has changed it since. */
    status: { was: Order['status']; became: Order['status'] }
    /** Its line on the timeline, for an order with no fulfillment of its own. */
    entry?: number
    /** What was kept of its fulfillment: nothing, for one that nobody had touched. */
    kept: KeptProgress | null
  }
  /** By where its fulfillment is kept, else by its id: each account numbers its store orders from #20001. */
  const beforeShipping = new Map<string, BeforeShipping>()
  const shippingKey = (order: Order) => fulfillmentByOrder.value.get(order.id)?.savedAs ?? String(order.id)
  function standing(order: Order): BeforeShipping {
    const item = fulfillmentByOrder.value.get(order.id)
    const { status: was, fulfillmentStatus, fulfillmentStage, trackingNumber, courier, shippedAt } = order
    return {
      ...(item ? { progress: progressOf(item) } : {}), order: { fulfillmentStatus, fulfillmentStage, trackingNumber, courier, shippedAt },
      lines: order.lineItems.map((li) => li.status), status: { was, became: was }, kept: todays().progress?.[order.id] ?? null,
    }
  }

  /**
   * Marks an order shipped with the parcel the merchant gave. Without one (several orders at once) it goes
   * with its country's usual carrier and a sample tracking number. `by` says who did it when it was not done
   * by hand ("Da Vinci for Deepak"). False when there is nothing to send.
   */
  function markOrderFulfilled(id: number, parcel?: Parcel, by?: string): boolean {
    const order = getOrderById(id)
    if (!order || !fulfillStateOf(order).allowed) return false
    const sent = parcel ?? defaultParcel(order.country, id)
    // One that has a label leaves with it.
    const goesWith = parcel || !order.trackingNumber ? sent : { ...sent, trackingNumber: order.trackingNumber, carrier: order.courier ?? sent.carrier }
    return showShipment(order, { parcel: goesWith, at: new Date().toISOString(), text: `Marked fulfilled${by ? ` by ${by}` : ''} — tracking ${goesWith.trackingNumber}` }, by)
  }

  /** Puts a shipment on its order, and keeps a sample order's for the day (a store order's fulfillment is kept anyway). */
  function showShipment(order: Order, shipment: Shipment, by?: string): boolean {
    const item = fulfillmentByOrder.value.get(order.id)
    const before = standing(order)
    if (item) {
      // An order with a fulfillment ships through it, so the two cannot disagree.
      const moved = moveFulfillment(item.id, (p) => {
        const next = shipNow(p, shipment.parcel, shipment.at)
        const last = next?.events[next.events.length - 1]
        return next && last && by ? { ...next, events: [...next.events.slice(0, -1), { ...last, text: `${last.text}, marked by ${by}` }] } : next
      }, before.progress)
      if (!moved) return false
    } else {
      order.fulfillmentStatus = 'Shipped'
      order.fulfillmentStage = 'Shipped'
      order.lineItems.forEach((li) => { li.status = 'Shipped' })
      order.trackingNumber = shipment.parcel.trackingNumber
      order.courier = shipment.parcel.carrier
      order.shippedAt = shipment.at
      before.entry = order.timeline.reduce((max, e) => Math.max(max, e.id), 0) + 1
      order.timeline.push({ id: before.entry, kind: 'event', text: shipment.text, date: localDateKey(new Date(shipment.at)), at: shipment.at })
      if (isSampleOrder(order)) keepToday({ orders: { [order.id]: shipment } })
    }
    before.status.became = order.status
    beforeShipping.set(shippingKey(order), before)
    return true
  }

  /** Takes back a shipment marked today: the order is to send again, as it was. False once something else has happened to it. */
  function takeBackShipment(id: number): boolean {
    const order = getOrderById(id)
    if (!order || !canSend(order) || shownFulfillmentOf(order).status !== 'Shipped') return false
    const key = shippingKey(order)
    const item = fulfillmentByOrder.value.get(id)
    const before = beforeShipping.get(key)
    // After a refresh a store order has where its fulfillment stood, which is all that shipping changed.
    const progress = before?.progress ?? (item?.savedAs ? todays().was?.[item.savedAs] : undefined)
    if (!before && !progress) return false
    beforeShipping.delete(key)
    const untouched = order.status === before?.status.became
    if (item && progress) {
      setProgress(item, progress)
      if (item.savedAs) {
        progressByOrder.value = { ...progressByOrder.value, [item.savedAs]: progress }
        keepToday({ was: { [item.savedAs]: null } })
      } else keepToday({ progress: { [id]: before?.kept ?? null } })
    } else if (before) {
      order.timeline = order.timeline.filter((e) => e.id !== before.entry)
      if (isSampleOrder(order)) keepToday({ orders: { [id]: null } })
    }
    if (before) {
      Object.assign(order, before.order)
      order.lineItems.forEach((li, i) => { li.status = before.lines[i] ?? li.status })
      if (untouched) order.status = before.status.was
    }
    if (item) item.orderStatus = orderStatusOf(order)
    return true
  }

  /** The ids of the orders it marked fulfilled. */
  function markOrdersFulfilled(ids: number[]): number[] {
    return ids.filter((id) => markOrderFulfilled(id))
  }

  const samplePromotions: Promotion[] = [
    { id: 1, title: 'Welcome offer', method: 'Order', mechanism: 'Code', code: 'WELCOME20', discountType: 'Percentage', value: 20, salesChannels: ['Online Store'], startDate: '2026-01-01', endDate: '2026-06-30', usage: 342, limit: 1000, status: 'Active' },
    { id: 2, title: 'Free shipping over $150', description: 'Waives shipping on qualifying orders.', method: 'Order', mechanism: 'Automatic', discountType: 'Fixed', value: 0, salesChannels: ['Online Store', 'POS'], startDate: '2026-01-01', usage: 1204, limit: null, status: 'Active' },
    { id: 3, title: 'Black Friday 50', method: 'Order', mechanism: 'Code', code: 'BLACKFRI50', discountType: 'Percentage', value: 50, salesChannels: ['Online Store'], startDate: '2025-11-01', endDate: '2025-11-30', usage: 8921, limit: 10000, status: 'Inactive' },
    { id: 4, title: 'Summer save 15', method: 'Product', mechanism: 'Automatic', discountType: 'Percentage', value: 15, salesChannels: ['Online Store', 'Instagram Shop'], startDate: '2026-06-01', endDate: '2026-08-31', usage: 567, limit: 500, status: 'Active' },
    { id: 5, title: 'VIP $30 off', method: 'Order', mechanism: 'Code', code: 'VIP30OFF', discountType: 'Fixed', value: 30, salesChannels: ['Online Store'], startDate: '2026-01-01', endDate: '2026-12-31', usage: 89, limit: 200, status: 'Active' },
    { id: 6, title: 'New user $10 off', method: 'Order', mechanism: 'Code', code: 'NEWUSER10', discountType: 'Fixed', value: 10, salesChannels: ['Online Store', 'Amazon'], startDate: '2026-01-01', endDate: '2026-03-31', usage: 2341, limit: null, status: 'Active' },
    { id: 7, title: 'Loyalty 25', method: 'Product', mechanism: 'Code', code: 'LOYALTY25', discountType: 'Percentage', value: 25, salesChannels: ['Online Store'], startDate: '2026-01-01', endDate: '2026-09-30', usage: 156, limit: 500, status: 'Active' },
    { id: 8, title: 'Flash $5 off', method: 'Order', mechanism: 'Code', code: 'FLASH5', discountType: 'Fixed', value: 5, salesChannels: ['Online Store'], startDate: '2025-01-01', endDate: '2025-12-31', usage: 4523, limit: 5000, status: 'Inactive' },
    { id: 9, title: 'Refer a friend', method: 'Order', mechanism: 'Code', code: 'REFER20', discountType: 'Percentage', value: 20, salesChannels: ['Online Store', 'POS'], startDate: '2026-01-01', usage: 234, limit: null, status: 'Active' },
    { id: 10, title: 'Holiday 40', method: 'Product', mechanism: 'Code', code: 'HOLIDAY40', discountType: 'Percentage', value: 40, salesChannels: ['Online Store'], startDate: '2026-11-01', endDate: '2026-12-25', usage: 12, limit: 300, status: 'Active' },
    { id: 11, title: 'Bundle save', method: 'Product', mechanism: 'Automatic', discountType: 'Fixed', value: 25, salesChannels: ['Online Store', 'eBay'], startDate: '2026-01-01', endDate: '2026-06-30', usage: 78, limit: 200, status: 'Active' },
    { id: 12, title: 'Spring 10', method: 'Order', mechanism: 'Code', code: 'SPRING10', discountType: 'Percentage', value: 10, salesChannels: ['Online Store'], startDate: '2026-03-01', endDate: '2026-05-31', usage: 892, limit: null, status: 'Active' },
    // Bounce-back coupon printed by the Promotion section on in-store receipts; redeemable at the register.
    { id: 13, title: 'Come back 15%', description: 'Printed on in-store receipts to bring shoppers back.', method: 'Order', mechanism: 'Code', code: 'BACK15', discountType: 'Percentage', value: 15, salesChannels: ['POS'], startDate: '2026-10-01', usage: 0, limit: null, status: 'Active' },
  ]
  // The list is kept once it is changed: a coupon made here, by hand or by Da Vinci, was gone after a refresh.
  const promotionsSlot = slotAt('mp.commerce.promotions.v1', browserStorage(), isPromotions)
  const demoPromotions = ref<Promotion[]>(promotionsSlot.load() ?? samplePromotions.map((promotion) => ({ ...promotion })))
  keepInBrowser(promotionsSlot, () => demoPromotions.value, (saved) => {
    demoPromotions.value = saved ?? samplePromotions.map((promotion) => ({ ...promotion }))
  })
  /** Those of the account someone signed up for that is on screen (keepOwnRows, below). */
  const ownPromotions = ref<Promotion[]>([])
  const promotionsHere = () => (madeHere().accountId ? ownPromotions : demoPromotions)
  const promotions = computed<Promotion[]>({ get: () => promotionsHere().value, set: (list) => { promotionsHere().value = list } })

  function nextPromotionId(): number {
    return promotions.value.reduce((max, p) => Math.max(max, p.id), 0) + 1
  }

  function createPromotion(input: PromotionInput): Promotion {
    const promotion: Promotion = {
      id: nextPromotionId(),
      title: input.title,
      description: input.description,
      method: input.method,
      mechanism: input.mechanism,
      code: input.mechanism === 'Code' ? input.code : undefined,
      discountType: input.discountType,
      value: input.value,
      salesChannels: [...input.salesChannels],
      startDate: input.startDate,
      endDate: input.endDate,
      status: input.status,
      usage: 0,
      limit: input.limit ?? null,
    }
    promotions.value.unshift(promotion)
    return promotion
  }

  function updatePromotion(id: number, input: PromotionInput): void {
    const promotion = promotions.value.find((p) => p.id === id)
    if (!promotion) return
    promotion.title = input.title
    promotion.description = input.description
    promotion.method = input.method
    promotion.mechanism = input.mechanism
    promotion.code = input.mechanism === 'Code' ? input.code : undefined
    promotion.discountType = input.discountType
    promotion.value = input.value
    promotion.salesChannels = [...input.salesChannels]
    promotion.startDate = input.startDate
    promotion.endDate = input.endDate
    promotion.status = input.status
    promotion.limit = input.limit ?? null
  }

  function duplicatePromotion(id: number): Promotion | undefined {
    const source = promotions.value.find((p) => p.id === id)
    if (!source) return undefined
    const index = promotions.value.findIndex((p) => p.id === id)
    const clone: Promotion = { ...source, id: nextPromotionId(), title: `${source.title} (Copy)`, code: source.code ? `${source.code}COPY` : undefined, usage: 0 }
    promotions.value.splice(index + 1, 0, clone)
    return clone
  }

  function setPromotionStatus(id: number, status: PromotionStatus): void {
    const promotion = promotions.value.find((p) => p.id === id)
    if (promotion) promotion.status = status
  }

  function deletePromotion(id: number): void {
    promotions.value = promotions.value.filter((p) => p.id !== id)
  }

  function deletePromotions(ids: number[]): void {
    const remove = new Set(ids)
    promotions.value = promotions.value.filter((p) => !remove.has(p.id))
  }

  // Fulfillment queue — one entry per order being fulfilled (orderId links to `orders`)
  function queueItem(id: number, order: Order, location: string, createdAt: string, progress: FulfillmentProgress, savedAs?: string): FulfillmentQueueItem {
    return {
      id,
      orderId: order.id,
      orderNumber: order.orderNumber,
      customer: order.customer.name,
      location,
      paymentStatus: order.paymentStatus,
      orderStatus: orderStatusOf(order),
      salesChannel: order.salesChannel,
      channelId: order.channelId,
      productQty: order.lineItems.reduce((sum, li) => sum + packedLine(li).qty, 0),
      total: order.total,
      currency: order.currency,
      createdAt,
      ...progress,
      ...(savedAs ? { savedAs } : {}),
    }
  }

  /** The seeded queue: nothing in it has been delivered yet. */
  const SEED_STATUSES = FULFILLMENT_QUEUE_STATUSES.slice(0, 4)
  const fulfillments = ref<FulfillmentQueueItem[]>(Array.from({ length: 18 }, (_, i) => {
    const orderId = (i % 30) + 1
    const source = orders.value.find((o) => o.id === orderId)!
    const location = WAREHOUSE_LOCATIONS[i % WAREHOUSE_LOCATIONS.length]!
    // An order that waits for approval has nothing packed yet, and has certainly not left.
    const status = source.fulfillmentStatus === 'Unapproved' ? 'Picked' : SEED_STATUSES[i % SEED_STATUSES.length]!
    const createdAt = localDateKey(new Date(Date.now() - (i * 43200000)))
    const labelled = status === 'Label Created' || status === 'Shipped'
    return queueItem(i + 1, source, location, createdAt, {
      ...startProgress(location, createdAt),
      status,
      parcel: labelled ? defaultParcel(source.country, orderId, source.trackingNumber ?? undefined) : null,
      shippedAt: status === 'Shipped' ? createdAt : null,
    })
  }))

  /** What the orders that have not shipped hold back from sale, for Products › Reservations. */
  const orderHolds = computed(() => fulfillments.value.flatMap((f) => {
    if (f.status === 'Shipped' || f.status === 'Delivered' || f.orderStatus === 'Cancelled' || f.orderStatus === 'Refunded') return []
    const order = getOrderById(f.orderId)
    return order ? webOrderStock.heldBy(order, f.location, f.savedAs).map((held) => ({ ...held, orderId: order.id, orderNumber: order.orderNumber, fulfillmentId: f.id })) : []
  }))

  // ── Fulfillment actions ──────────────────────────────────────────
  // The steps and what they mean for the order are rules in src/commerce/fulfillment.ts.

  /**
   * What the merchant has done to the fulfillments of store orders, by
   * `<account>:<order id>`. Kept in the browser, so it survives a reload and
   * reaches the storefront tab, where the shopper's order page follows it.
   */
  const progressSlot = slotAt('mp.commerce.fulfillments.v1', browserStorage(), isProgressMap)
  const progressByOrder = ref<Record<string, FulfillmentProgress>>(progressSlot.load() ?? {})
  /** The timeline entries a fulfillment added to its order, so they can be taken back. */
  const fulfillmentTimelineIds = new Map<number, number[]>()

  function fulfillmentById(id: number): FulfillmentQueueItem | undefined {
    return fulfillments.value.find((f) => f.id === id)
  }

  function progressOf(item: FulfillmentQueueItem): FulfillmentProgress {
    return { status: item.status, parcel: item.parcel, shippedAt: item.shippedAt, deliveredAt: item.deliveredAt, events: item.events }
  }

  /**
   * Puts a fulfillment's progress on its order: status, step, tracking and one
   * timeline entry per step taken. A cancelled or refunded order is left alone.
   */
  function showOnOrder(order: Order, progress: FulfillmentProgress): void {
    if (!canFulfill(order.status)) return
    const view = orderView(progress)
    order.fulfillmentStatus = view.fulfillmentStatus
    order.fulfillmentStage = view.fulfillmentStage
    order.trackingNumber = view.trackingNumber
    order.courier = view.courier
    order.shippedAt = progress.shippedAt ?? undefined
    order.lineItems.forEach((li) => { li.status = view.lineStatus })
    if (view.completed && order.status === 'Processing') order.status = 'Completed'
    else if (!view.completed && order.status === 'Completed') order.status = 'Processing'

    // The first event is the fulfillment's own creation; the steps after it belong on the order too.
    const steps = progress.events.slice(1)
    let logged = fulfillmentTimelineIds.get(order.id) ?? []
    if (steps.length < logged.length) {
      // Taken back: the last steps go, and the ones before them stay where they are among the notes.
      const same = steps.every((step, i) => order.timeline.find((e) => e.id === logged[i])?.text === step.text)
      const gone = new Set(same ? logged.slice(steps.length) : logged)
      order.timeline = order.timeline.filter((e) => !gone.has(e.id))
      logged = same ? logged.slice(0, steps.length) : []
    }
    for (const step of steps.slice(logged.length)) {
      const id = order.timeline.reduce((max, e) => Math.max(max, e.id), 0) + 1
      order.timeline.push({ id, kind: 'event', text: step.text, date: localDateKey(new Date(step.at)), at: step.at })
      logged = [...logged, id]
    }
    fulfillmentTimelineIds.set(order.id, logged)
  }

  function setProgress(item: FulfillmentQueueItem, progress: FulfillmentProgress): void {
    Object.assign(item, progress)
    const order = getOrderById(item.orderId)
    if (!order) return
    showOnOrder(order, progress)
    item.orderStatus = orderStatusOf(order)
  }

  /** Takes one step on a fulfillment. False when the step is not the next one, or the order is cancelled or refunded. */
  function moveFulfillment(id: number, step: (progress: FulfillmentProgress, at: string) => FulfillmentProgress | null, was?: FulfillmentProgress): boolean {
    const item = fulfillmentById(id)
    const order = item ? getOrderById(item.orderId) : undefined
    if (!item || (order && !canSend(order))) return false
    const next = step(progressOf(item), new Date().toISOString())
    if (!next) return false
    setProgress(item, next)
    if (item.savedAs) {
      progressByOrder.value = { ...progressByOrder.value, [item.savedAs]: next }
      if (was) keepToday({ was: { [item.savedAs]: was } })
    } else {
      const before = was ?? todays().progress?.[item.orderId]?.was
      keepToday({ progress: { [item.orderId]: { now: next, ...(before ? { was: before } : {}) } } })
    }
    return true
  }

  // ── What was sent of the sample orders today ─────────────────────
  // Without this an order marked shipped was to send again after a refresh, whatever had been said of it.
  const shipmentsSlot = slotAt('mp.commerce.sample-shipments.v1', browserStorage(), isSampleShipments)
  const sampleShipments = ref<SampleShipments>(shipmentsSlot.load() ?? { day: '', orders: {} })
  const todays = (): SampleShipments => (sampleShipments.value.day === localDateKey(new Date()) ? sampleShipments.value : { day: localDateKey(new Date()), orders: {} })
  /** Adds to what is kept of today. Null for what was taken back: another tab then knows that it was, and not that this one never heard of it. */
  function keepToday({ orders: sent = {}, progress = {}, was = {} }: Partial<SampleShipments>): void {
    const { day, orders, progress: known, was: stood } = todays()
    sampleShipments.value = { day, orders: { ...orders, ...sent }, progress: { ...known, ...progress }, was: { ...stood, ...was } }
  }
  function showKept(): void {
    const { orders: sent, progress = {} } = todays()
    for (const [id, shipment] of Object.entries(sent)) {
      const order = getOrderById(Number(id))
      if (!order || !isSampleOrder(order)) continue
      if (!shipment) takeBackShipment(order.id)
      else if (fulfillmentByOrder.value.has(order.id)) continue
      else if (fulfillStateOf(order).allowed) showShipment(order, shipment)
      else {
        // Sent here already: what another tab kept last is what goes.
        const entry = beforeShipping.get(shippingKey(order))?.entry
        const line = order.timeline.find((e) => e.id === entry)
        if (!line || order.trackingNumber === shipment.parcel.trackingNumber) continue
        Object.assign(order, { trackingNumber: shipment.parcel.trackingNumber, courier: shipment.parcel.carrier, shippedAt: shipment.at })
        Object.assign(line, { text: shipment.text, at: shipment.at })
      }
    }
    for (const [id, kept] of Object.entries(progress)) {
      const item = fulfillmentByOrder.value.get(Number(id))
      const order = getOrderById(Number(id))
      if (!item || !order || item.savedAs) continue
      const stands = (at: FulfillmentProgress) => JSON.stringify(progressOf(item)) === JSON.stringify(at)
      if (!kept) { if (!takeBackShipment(order.id) && !stands(sampleProgress.get(order.id)!)) setProgress(item, sampleProgress.get(order.id)!) }
      else if (!stands(kept.now)) {
        if (kept.was && !stands(kept.was)) setProgress(item, kept.was)
        const before = kept.was && { ...standing(order), kept: stands(sampleProgress.get(order.id)!) ? null : { now: kept.was } }
        setProgress(item, kept.now)
        if (before) beforeShipping.set(shippingKey(order), { ...before, status: { was: before.status.was, became: order.status } })
      }
    }
  }
  /** Each sample fulfillment as it is made on every load. */
  const sampleProgress = new Map(fulfillments.value.filter((item) => !item.savedAs).map((item) => [item.orderId, progressOf(item)]))
  showKept()
  keepInBrowser(shipmentsSlot, () => sampleShipments.value, (saved) => {
    // Another tab sent something, or took it back: follow it. What it has not heard of yet stays, and is kept again.
    const mine = todays()
    const theirs: SampleShipments = saved?.day === mine.day ? saved : { day: mine.day, orders: {} }
    const missed = Object.keys(mine.orders).some((id) => !(id in theirs.orders)) || Object.keys(mine.progress ?? {}).some((id) => !(id in (theirs.progress ?? {}))) || Object.keys(mine.was ?? {}).some((key) => !(key in (theirs.was ?? {})))
    sampleShipments.value = mine
    keepToday(theirs)
    showKept()
    if (missed && saved) shipmentsSlot.save(sampleShipments.value)
  })

  const packFulfillment = (id: number): boolean => moveFulfillment(id, pack)
  const pickFulfillmentCarrier = (id: number, parcel: Parcel): boolean => moveFulfillment(id, (p, at) => pickCarrier(p, parcel, at))
  const shipFulfillment = (id: number): boolean => moveFulfillment(id, ship)
  const deliverFulfillment = (id: number): boolean => moveFulfillment(id, deliver)

  /** Mark fulfillments shipped from wherever they stand (with an optional tracking number) and sync their orders. Returns the ids of those that shipped. */
  function markShipped(ids: number[], trackingNumber?: string): number[] {
    return ids.filter((id) => {
      const item = fulfillmentById(id)
      if (!item) return false
      const country = getOrderById(item.orderId)?.country ?? ''
      return moveFulfillment(id, (p, at) => shipNow(p, defaultParcel(country, item.orderId, trackingNumber), at))
    })
  }

  /** The store's orders of an account are gone (a payments reset): so is what was done to them and to their fulfillments. */
  function resetTradeOrders(channelId: string, accountId: string, ids: number[]): boolean {
    const removed = new Set([...ids, ...orders.value.filter(o => o.channelId === channelId && o.companyId).map(o => o.id)])
    const progress = progressSlot.load() ?? progressByOrder.value
    const kept = { ...progress }
    const edits = { ...(editsSlot.load() ?? editsByOrder.value) }
    const edited = Object.keys(edits).length
    for (const id of removed) {
      delete kept[accountId + ':' + id]
      delete edits[accountId + ':' + id]
    }
    if (Object.keys(kept).length !== Object.keys(progress).length && !progressSlot.save(kept)) return false
    if (Object.keys(edits).length !== edited && !editsSlot.save(edits)) return false
    progressByOrder.value = kept
    editsByOrder.value = edits
    webOrderStock.forget((key) => [...removed].some((id) => key === `${accountId}:${id}`))
    for (const id of removed) clearPaymentSummary(id)
    orders.value = orders.value.filter(o => !removed.has(o.id))
    manualOrders.value = manualOrders.value.filter(o => !removed.has(o.id))
    fulfillments.value = fulfillments.value.filter(f => !removed.has(f.orderId))
    seedTradeOrders(channelId)
    return true
  }

  function forgetCheckoutFulfillments(accountId: string): void {
    const others = <T>(kept: Record<string, T>): Record<string, T> => Object.fromEntries(Object.entries(kept).filter(([key]) => !key.startsWith(`${accountId}:`)))
    progressByOrder.value = others(progressByOrder.value)
    editsByOrder.value = others(editsByOrder.value)
    webOrderStock.forget((key) => key.startsWith(`${accountId}:`))
  }

  keepInBrowser(progressSlot, () => progressByOrder.value, (saved) => {
    // Another tab worked a fulfillment (the admin, beside an open storefront): follow it.
    progressByOrder.value = saved ?? {}
    for (const item of fulfillments.value) {
      const order = item.savedAs && getOrderById(item.orderId)
      if (order) setProgress(item, progressByOrder.value[item.savedAs!] ?? startProgress(pickedFrom(order), item.createdAt))
    }
  })

  const draftOrders = ref<DraftOrder[]>(Array.from({ length: 8 }, (_, i) => {
    const [fName, lName] = FIRST_SHOPPERS[(i + 15) % FIRST_SHOPPERS.length]!
    const customerName = `${fName} ${lName}`
    const lineItems: DraftLineItem[] = Array.from({ length: (i % 3) + 1 }, (_, j) => {
      // Gear only: a draft is a phone order for parts and accessories, at the catalogue's prices.
      const productIndex = GEAR_INDEXES[(i * 7 + j * 3) % GEAR_INDEXES.length]!
      return {
        id: j + 1,
        name: CATALOGUE[productIndex]!.name,
        sku: skuAt(productIndex),
        price: CATALOGUE[productIndex]!.price,
        qty: (j % 2) + 1,
        custom: false,
      }
    })
    const shippingMethod = ['Standard', 'Express', 'Free'][i % 3]!
    const discount = { type: 'None', value: 0 }
    return {
      id: i + 1,
      draftNumber: `D-${500 + i}`,
      customer: customerName,
      email: `${fName}.${lName}@email.com`.toLowerCase(),
      phone: `+1 (${300 + (i * 17) % 600}) 555-${String(2000 + i * 53).slice(-4)}`,
      salesChannel: WEB_SEED_CHANNELS[i % WEB_SEED_CHANNELS.length]!,
      items: lineItems.reduce((sum, li) => sum + li.qty, 0),
      lineItems,
      total: draftOrderTotal({ lineItems, discount, shippingMethod }).toFixed(2),
      status: ['Open', 'Invoice Sent', 'Invoice Sent'][i % 3]!,
      createdAt: localDateKey(new Date(Date.now() - (i * 86400000 * 2))),
      shippingAddress: buildAddress(customerName, cities[(i + 4) % cities.length]!, i + 20),
      billingAddress: null,
      shippingMethod,
      discount,
      notes: '',
    }
  }))

  /** The number after the highest one an account has used, or its first. */
  const nextNumber = (used: string[], first: number): number => used.reduce((max, number) => Math.max(max, Number(number.replace(/\D/g, '')) || 0), first - 1) + 1

  // ── Draft-order actions (mock-persistent) ────────────────────────
  function nextDraftId(): number {
    return draftOrders.value.reduce((max, d) => Math.max(max, d.id), 0) + 1
  }

  function createDraftOrder(input: DraftOrderInput): DraftOrder {
    const id = nextDraftId()
    const own = madeHere().accountId
    const draft: DraftOrder = {
      id,
      draftNumber: `D-${nextNumber(draftOrders.value.filter((d) => d.accountId === own).map((d) => d.draftNumber), own ? 1 : 500)}`,
      customer: input.customer,
      email: input.email,
      phone: input.phone,
      salesChannel: input.salesChannel,
      items: input.lineItems.reduce((sum, li) => sum + li.qty, 0),
      lineItems: input.lineItems.map((li) => ({ ...li })),
      total: draftOrderTotal(input).toFixed(2),
      status: 'Open',
      createdAt: localDateKey(new Date()),
      shippingAddress: input.shippingAddress ? { ...input.shippingAddress } : null,
      billingAddress: input.billingAddress ? { ...input.billingAddress } : null,
      shippingMethod: input.shippingMethod,
      discount: { ...input.discount },
      notes: input.notes,
      madeAt: new Date().toISOString(),
      ...(input.companyId ? { companyId: input.companyId } : {}),
      ...(input.poNumber ? { poNumber: input.poNumber } : {}),
      ...(input.payBy ? { payBy: input.payBy } : {}),
      ...(input.own ? { own: { ...input.own } } : {}),
      ...(input.from ? { from: input.from } : {}),
      ...(own ? { accountId: own } : { madeOn: localDateKey(new Date()) }),
    }
    draftOrders.value.unshift(draft)
    return draft
  }

  function updateDraftOrder(id: number, input: DraftOrderInput): void {
    const draft = draftOrders.value.find((d) => d.id === id)
    if (!draft) return
    // For somebody else now: no longer that business's.
    if (input.companyId) draft.companyId = input.companyId
    else if (input.email !== draft.email) delete draft.companyId
    draft.poNumber = input.poNumber
    draft.payBy = input.payBy
    draft.own = input.own && { ...input.own }
    draft.customer = input.customer
    draft.email = input.email
    draft.phone = input.phone
    draft.salesChannel = input.salesChannel
    draft.items = input.lineItems.reduce((sum, li) => sum + li.qty, 0)
    draft.lineItems = input.lineItems.map((li) => ({ ...li }))
    draft.total = draftOrderTotal(input).toFixed(2)
    draft.shippingAddress = input.shippingAddress ? { ...input.shippingAddress } : null
    draft.billingAddress = input.billingAddress ? { ...input.billingAddress } : null
    draft.shippingMethod = input.shippingMethod
    draft.discount = { ...input.discount }
    draft.notes = input.notes
  }

  function setDraftOrderStatus(id: number, status: string): void {
    const draft = draftOrders.value.find((d) => d.id === id)
    if (draft) draft.status = status
  }

  function deleteDraftOrders(ids: number[]): void {
    const remove = new Set(ids)
    draftOrders.value = draftOrders.value.filter((d) => !remove.has(d.id))
  }

  // A signed-up account's drafts, and the orders it made from them, are kept: nothing makes them again after a
  // reload, as Maropay does a shopper's order. `manualOrders` has every account's; `orders` has the same
  // records, but only those of the account on screen, so no other account's figures count them.
  const draftsSlot = slotAt('mp.commerce.drafts.v1', browserStorage(), isMade<DraftOrder>)
  const keptDrafts = () => draftOrders.value.filter((draft) => draft.accountId)
  const showDrafts = (saved: DraftOrder[] | null) => { draftOrders.value = [...(saved ?? []), ...draftOrders.value.filter((draft) => !draft.accountId)] }
  showDrafts(draftsSlot.load())
  keepInBrowser(draftsSlot, keptDrafts, showDrafts)
  // One made in the demo company stays for the day, as what was sent of its orders does.
  const isToday = (draft: DraftOrder) => draft.madeOn === localDateKey(new Date())
  const isMadeToday = (value: unknown): value is DraftOrder[] => Array.isArray(value) && value.every((draft: DraftOrder | null) => typeof draft?.id === 'number' && typeof draft.madeOn === 'string' && Array.isArray(draft.lineItems))
  const sampleDraftsSlot = slotAt('mp.commerce.sample-drafts.v1', browserStorage(), isMadeToday)
  const showSampleDrafts = (saved: DraftOrder[] | null) => { draftOrders.value = [...(saved ?? []).filter(isToday), ...draftOrders.value.filter((draft) => !draft.madeOn)] }
  showSampleDrafts(sampleDraftsSlot.load())
  keepInBrowser(sampleDraftsSlot, () => draftOrders.value.filter((draft) => draft.madeOn), showSampleDrafts)

  const manualSlot = slotAt('mp.commerce.manual-orders.v1', browserStorage(), isMade<Order>)
  const manualOrders = ref<Order[]>([])
  function showManual(): void {
    const mine = manualOrders.value.filter((order) => order.accountId === useAccountsStore().activeId)
    const list = toRaw(orders.value)
    if (mine.length || list.some(isManual)) orders.value = [...mine, ...list.filter((order) => !isManual(order))]
  }
  const takeManual = (saved: Order[] | null) => { manualOrders.value = saved ?? []; showManual() }
  takeManual(manualSlot.load())
  keepInBrowser(manualSlot, () => manualOrders.value, takeManual)
  // Sync, as Maropay swaps the checkout orders.
  watch(() => useAccountsStore().activeId, showManual, { flush: 'sync' })

  /** Convert a draft to a real sales order (Mark as Paid); removes the draft. */
  function convertDraftToOrder(id: number): Order | undefined {
    const draft = draftOrders.value.find((d) => d.id === id)
    if (!draft) return undefined
    // The next web order: the id after the highest web id, the number after the highest web number.
    const webOrders = orders.value.filter((o) => o.id < POS_ORDER_ID_BASE)
    const orderId = [...webOrders, ...manualOrders.value].reduce((max, o) => Math.max(max, o.id), 0) + 1
    const own = madeHere().accountId
    // A signed-up account's count from #1001. The checkout numbers its own orders, from #20001.
    const orderNumber = own
      ? nextNumber(manualOrders.value.filter((o) => o.accountId === own).map((o) => o.orderNumber), 1001)
      : webOrders.reduce((max, o) => Math.max(max, Number(o.orderNumber.slice(1)) || 0), 0) + 1
    const nameParts = draft.customer.trim().split(/\s+/)
    const avatar = `${nameParts[0]?.[0] ?? '?'}${nameParts[1]?.[0] ?? ''}`
    const subtotal = draft.lineItems.reduce((sum, li) => sum + li.price * li.qty, 0)
    const shipping = draft.lineItems.length ? (SHIPPING_RATES[draft.shippingMethod] ?? 0) : 0
    const now = new Date()
    const placedAt = now.toISOString()
    const today = localDateKey(now)
    // The demo company's get a made-up address, as its seeded orders do.
    const address = draft.shippingAddress ?? (own ? noAddress(draft.customer, 'No address given') : buildAddress(draft.customer, cities[orderId % cities.length]!, orderId))
    // A draft raised on a demo store (its sales channel is the store's name) becomes that store's
    // order, tagged Wholesale when it is for one of the store's approved trade buyers.
    const store = useSalesChannelsStore().channels.find((channel) => canApplyTheme(channel) && channel.name === draft.salesChannel)
    const buyer = store && trade.buyerFor(store.id, draft.email, draft.companyId)
    const order: Order = {
      id: orderId,
      orderNumber: `#${orderNumber}`,
      customer: { name: draft.customer, email: draft.email, avatar },
      city: [address.city, address.region].filter(Boolean).join(', ') || '—',
      itemCount: draft.lineItems.reduce((sum, li) => sum + li.qty, 0),
      subtotal: subtotal.toFixed(2),
      shipping: shipping.toFixed(2),
      total: draft.total,
      status: 'Processing',
      fulfillmentStatus: 'Not Ready',
      paymentStatus: 'Paid',
      paymentMethod: 'Manual — Marked as Paid',
      paidOutside: true,
      paymentReference: `pay_${String(910000 + orderId * 731)}`,
      paymentCapturedAt: today,
      trackingNumber: null,
      courier: null,
      date: today,
      placedAt,
      lineItems: draft.lineItems.map((li): OrderLineItem => ({
        product: li.name,
        sku: li.sku || '—',
        qty: li.qty,
        price: li.price.toFixed(2),
        status: 'Processing',
        coupon: null,
        discountPct: 0,
      })),
      notes: draft.notes || null,
      ...(buyer ? { companyId: draft.companyId ?? buyer.companyId } : {}),
      tags: buyer ? [TRADE_ORDER_TAG] : [],
      salesChannel: draft.salesChannel,
      currency: 'USD',
      region: address.region || '—',
      country: address.country,
      phone: draft.phone,
      shippingAddress: { ...address },
      billingAddress: draft.billingAddress ? { ...draft.billingAddress } : { ...address },
      fulfillmentStage: 'Picked',
      fulfilledFromLocation: usualWarehouse(orderId),
      timeline: [
        { id: 1, kind: 'event', text: `Order placed via Draft Order ${draft.draftNumber}`, date: today },
        { id: 2, kind: 'event', text: `Payment of ${formatMoneyParts(Number(draft.total)).formatted} captured (marked as paid)`, date: today },
      ],
      ...(store ? { channelType: 'web_store' as const, channelId: store.id } : channelIdentity(draft.salesChannel)),
      ...madeHere(),
    }
    if (order.accountId) manualOrders.value.unshift(order)
    orders.value.unshift(order)
    draftOrders.value = draftOrders.value.filter((d) => d.id !== id)
    return order
  }

  // Custom gift cards — merchant-issued cards with a redeemable balance
  const customGiftCards = ref<CustomGiftCard[]>([
    { id: 1, code: 'GC-4KQ9-7XZ2-1MPL', contact: 'Emma Thompson', recipient: { name: 'Emma Thompson', email: 'emma.thompson@email.com' }, initialValue: 100, balance: 62.50, expiration: 'date', status: 'Active', issued: '2026-05-12', expiry: '2027-05-12', lastUsed: '2026-06-28' },
    { id: 2, code: 'GC-8HTP-3RN6-9WQZ', contact: 'Liam Martinez', recipient: { name: 'Liam Martinez', email: 'liam.martinez@email.com' }, initialValue: 50, balance: 50, expiration: 'date', status: 'Active', issued: '2026-06-01', expiry: '2027-06-01', lastUsed: null },
    { id: 3, code: 'GC-2LMD-5FKC-7VBX', contact: 'Olivia Johnson', recipient: { name: 'Olivia Johnson', email: 'olivia.johnson@email.com' }, initialValue: 250, balance: 0, expiration: 'date', status: 'Redeemed', issued: '2026-02-18', expiry: '2027-02-18', lastUsed: '2026-05-03' },
    { id: 4, code: 'GC-9QWE-1TYU-4OPA', contact: '—', recipient: { name: 'Noah Williams', email: 'noah.williams@email.com' }, initialValue: 75, balance: 25.00, expiration: 'date', status: 'Active', issued: '2026-04-22', expiry: '2027-04-22', lastUsed: '2026-06-15' },
    { id: 5, code: 'GC-6ZXC-8VBN-2MKL', contact: 'Ava Brown', recipient: { name: 'Ava Brown', email: 'ava.brown@email.com' }, initialValue: 200, balance: 0, expiration: 'date', status: 'Redeemed', issued: '2025-12-10', expiry: '2026-12-10', lastUsed: '2026-03-19' },
    { id: 6, code: 'GC-3RTY-7UIO-5PAS', contact: 'Ethan Davis', recipient: { name: 'Ethan Davis', email: 'ethan.davis@email.com' }, initialValue: 500, balance: 340.00, expiration: 'none', status: 'Active', issued: '2026-05-30', expiry: null, lastUsed: '2026-06-27' },
    { id: 7, code: 'GC-1QAZ-2WSX-3EDC', contact: '—', recipient: { name: 'Mia Miller', email: 'mia.miller@email.com' }, initialValue: 100, balance: 100, expiration: 'none', status: 'Active', issued: '2026-06-25', expiry: null, lastUsed: null },
    { id: 8, code: 'GC-4RFV-5TGB-6YHN', contact: 'Lucas Wilson', recipient: { name: 'Lucas Wilson', email: 'lucas.wilson@email.com' }, initialValue: 25, balance: 25, expiration: 'date', status: 'Expired', issued: '2024-01-15', expiry: '2025-01-15', lastUsed: null },
    { id: 9, code: 'GC-7UJM-8IK9-0OL1', contact: 'Charlotte Moore', recipient: { name: 'Charlotte Moore', email: 'charlotte.moore@email.com' }, initialValue: 150, balance: 88.75, expiration: 'date', status: 'Active', issued: '2026-03-08', expiry: '2027-03-08', lastUsed: '2026-06-20' },
    { id: 10, code: 'GC-2EDC-3RFV-4TGB', contact: '—', recipient: { name: 'Aiden Taylor', email: 'aiden.taylor@email.com' }, initialValue: 50, balance: 0, expiration: 'date', status: 'Disabled', issued: '2026-01-30', expiry: '2027-01-30', lastUsed: null },
    { id: 11, code: 'GC-5TGB-6YHN-7UJM', contact: 'Amelia Jackson', recipient: { name: 'Amelia Jackson', email: 'amelia.jackson@email.com' }, initialValue: 300, balance: 210.00, expiration: 'none', status: 'Active', issued: '2026-04-11', expiry: null, lastUsed: '2026-06-12' },
    { id: 12, code: 'GC-8IKL-9OP0-1QAZ', contact: 'Jackson White', recipient: { name: 'Jackson White', email: 'jackson.white@email.com' }, initialValue: 40, balance: 12.30, expiration: 'date', status: 'Active', issued: '2026-05-19', expiry: '2027-05-19', lastUsed: '2026-06-29' },
  ])

  function generateGiftCardCode(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
    const group = () => Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join('')
    return `GC-${group()}-${group()}-${group()}`
  }

  function nextGiftCardId(): number {
    return customGiftCards.value.reduce((max, c) => Math.max(max, c.id), 0) + 1
  }

  function issueGiftCard(input: GiftCardInput): CustomGiftCard {
    const today = localDateKey(new Date())
    const card: CustomGiftCard = {
      id: nextGiftCardId(),
      code: generateGiftCardCode(),
      contact: input.contact?.trim() || '—',
      recipient: { name: input.contact?.trim() || '—', email: input.email },
      initialValue: input.initialValue,
      balance: input.initialValue,
      message: input.message,
      expiration: input.expiration,
      status: input.status,
      issued: today,
      expiry: input.expiration === 'date' ? (input.expiry ?? null) : null,
      lastUsed: null,
      image: input.image,
    }
    customGiftCards.value.unshift(card)
    return card
  }

  function updateGiftCard(id: number, input: GiftCardInput): void {
    const card = customGiftCards.value.find((c) => c.id === id)
    if (!card) return
    card.contact = input.contact?.trim() || '—'
    card.recipient = { name: input.contact?.trim() || card.recipient.name, email: input.email }
    card.initialValue = input.initialValue
    card.message = input.message
    card.expiration = input.expiration
    card.status = input.status
    card.expiry = input.expiration === 'date' ? (input.expiry ?? null) : null
    card.image = input.image
  }

  function disableGiftCard(id: number): void {
    const card = customGiftCards.value.find((c) => c.id === id)
    if (card) card.status = 'Disabled'
  }

  function deleteGiftCards(ids: number[]): void {
    const remove = new Set(ids)
    customGiftCards.value = customGiftCards.value.filter((c) => !remove.has(c.id))
  }

  // Purchasable gift cards — gift-card products sold on the storefront
  const purchasableGiftCards = ref<PurchasableGiftCard[]>([
    { id: 1, name: 'Digital Gift Card', slug: 'digital-gift-card', kind: 'Digital', denominations: [25, 50, 100, 200], sold: 1240, revenue: 86420, status: 'Active', created: '2025-11-02', taxCategory: 'Standard', brand: 'Scooter Village', tags: ['Featured'], collections: [] },
    { id: 2, name: 'Birthday eGift Card', slug: 'birthday-egift-card', kind: 'Digital', denominations: [25, 50, 100], sold: 512, revenue: 28900, status: 'Active', created: '2026-01-15', taxCategory: 'Standard', brand: 'Scooter Village', tags: ['Seasonal'], collections: [] },
    { id: 3, name: 'Holiday Gift Card', slug: 'holiday-gift-card', kind: 'Digital', denominations: [50, 100, 150, 250], sold: 2103, revenue: 174300, status: 'Active', created: '2025-10-20', taxCategory: 'Standard', brand: 'Scooter Village', tags: ['Seasonal', 'Sale'], collections: [] },
    { id: 4, name: 'Physical Gift Card', slug: 'physical-gift-card', kind: 'Physical', denominations: [25, 50, 100], sold: 348, revenue: 21750, status: 'Active', created: '2025-09-08', taxCategory: 'Standard', brand: 'Scooter Village', tags: [], collections: [] },
    { id: 5, name: 'Thank You Gift Card', slug: 'thank-you-gift-card', kind: 'Digital', denominations: [20, 40, 60], sold: 87, revenue: 3480, status: 'Draft', created: '2026-06-30', taxCategory: 'Standard', brand: 'Scooter Village', tags: [], collections: [] },
    { id: 6, name: 'Corporate Bulk Gift Card', slug: 'corporate-bulk-gift-card', kind: 'Digital', denominations: [100, 250, 500, 1000], sold: 64, revenue: 41200, status: 'Archived', created: '2025-06-14', taxCategory: 'Standard', brand: 'Scooter Village', tags: ['Clearance'], collections: [] },
  ])

  function nextPurchasableGiftCardId(): number {
    return purchasableGiftCards.value.reduce((max, p) => Math.max(max, p.id), 0) + 1
  }

  function createPurchasableGiftCard(input: PurchasableGiftCardInput): PurchasableGiftCard {
    const today = localDateKey(new Date())
    const product: PurchasableGiftCard = {
      id: nextPurchasableGiftCardId(),
      name: input.name,
      slug: input.slug,
      kind: input.kind,
      message: input.message,
      denominations: [...input.denominations],
      sold: 0,
      revenue: 0,
      status: input.status,
      created: today,
      taxCategory: input.taxCategory,
      brand: input.brand,
      tags: [...input.tags],
      collections: [...input.collections],
    }
    purchasableGiftCards.value.unshift(product)
    return product
  }

  function updatePurchasableGiftCard(id: number, input: PurchasableGiftCardInput): void {
    const product = purchasableGiftCards.value.find((p) => p.id === id)
    if (!product) return
    product.name = input.name
    product.slug = input.slug
    product.kind = input.kind
    product.message = input.message
    product.denominations = [...input.denominations]
    product.status = input.status
    product.taxCategory = input.taxCategory
    product.brand = input.brand
    product.tags = [...input.tags]
    product.collections = [...input.collections]
  }

  function duplicatePurchasableGiftCard(id: number): PurchasableGiftCard | undefined {
    const source = purchasableGiftCards.value.find((p) => p.id === id)
    if (!source) return undefined
    const index = purchasableGiftCards.value.findIndex((p) => p.id === id)
    const clone: PurchasableGiftCard = { ...source, id: nextPurchasableGiftCardId(), name: `${source.name} (Copy)`, slug: `${source.slug}-copy`, sold: 0, revenue: 0, status: 'Draft' }
    purchasableGiftCards.value.splice(index + 1, 0, clone)
    return clone
  }

  function setPurchasableGiftCardStatus(id: number, status: PurchasableGiftCardStatus): void {
    const product = purchasableGiftCards.value.find((p) => p.id === id)
    if (product) product.status = status
  }

  function deletePurchasableGiftCards(ids: number[]): void {
    const remove = new Set(ids)
    purchasableGiftCards.value = purchasableGiftCards.value.filter((p) => !remove.has(p.id))
  }

  // What an account someone signed up for has of its own. Its products, orders and drafts carry its number (madeHere).
  keepOwnRows('commerce', { promotions: ownPromotions, customGiftCards, purchasableGiftCards, priceLists, priceOverrides, productViews, pastSkus })

  return {
    products, orders, promotions, fulfillments, draftOrders, customGiftCards, purchasableGiftCards,
    ...stock,
    forgetAccount,
    nextProductId, createProduct, updateProductDraft, saveProductForm, duplicateProduct, changeStoreProducts, deleteProduct, deleteProducts, restoreDemoStore, attachDemo, reseedDemo,
    changeProduct, setProductsPublishStatus, setProductsCategory, setProductsCollection, removeProductsCollection, addProductsSalesChannel, pastSkus,
    productViews, addProductView, removeProductView,
    inventoryImports,
    priceLists, priceOverrides, priceFor, deletePriceOverride,
    getOrderById, ordersForCustomer, addOrderNote, setOrderTags, updateOrderAddress, shownFulfillmentOf, cancelStateOf, fulfillStateOf, isToSend, cancelOrder, releaseOrder, cancelOrders, refundOrder, markOrderFulfilled, takeBackShipment, markOrdersFulfilled,
    applyPaymentSummary, clearPaymentSummary, resetTradeOrders, createCheckoutOrder,
    posOrders, addPosOrder, refundPosOrder, voidPosOrder,
    fulfillmentById, pickedFrom, orderHolds, packFulfillment, pickFulfillmentCarrier, shipFulfillment, deliverFulfillment, markShipped, forgetCheckoutFulfillments,
    createDraftOrder, updateDraftOrder, setDraftOrderStatus, deleteDraftOrders, convertDraftToOrder,
    createPromotion, updatePromotion, duplicatePromotion, setPromotionStatus, deletePromotion, deletePromotions,
    issueGiftCard, updateGiftCard, disableGiftCard, deleteGiftCards,
    createPurchasableGiftCard, updatePurchasableGiftCard, duplicatePurchasableGiftCard, setPurchasableGiftCardStatus, deletePurchasableGiftCards,
  }
})
